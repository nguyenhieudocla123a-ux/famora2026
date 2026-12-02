package com.famora.auth.reset;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.PrintWriter;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;

import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;


import com.famora.auth.reset.PasswordResetOtp.Channel;
import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;

/**
 * Delivers 6-digit password recovery OTPs over Gmail SMTP (TLS/STARTTLS) or an SMS HTTP webhook configured in
 * {@code .env}. The code proves the person owns the email or phone, so it must reach them and nobody else:
 * <ul>
 * <li>a configured channel that fails to send is an error (OTP_DELIVERY_FAILED), never a fallback;</li>
 * <li>only with {@code EXPOSE_DEV_OTP=true} (a developer machine) and no channel configured is the code logged
 * and returned as {@code devOtp}, so local testing needs no mail or SMS account;</li>
 * <li>otherwise (no channel, not a dev machine) recovery is unavailable: OTP_DELIVERY_FAILED.</li>
 * </ul>
 */
@Service
public class OtpDeliveryService {

    private static final Logger log = LoggerFactory.getLogger(OtpDeliveryService.class);

    public record DeliveryResult(String deliveryMode, String devOtp) {
        static DeliveryResult sent() {
            return new DeliveryResult("SENT", null);
        }

        static DeliveryResult simulated(String devOtp) {
            return new DeliveryResult("DEV_SIMULATED", devOtp);
        }
    }

    private final String smtpHost;
    private final int smtpPort;
    private final String smtpUsername;
    private final String smtpPassword;
    private final String smsWebhookUrl;
    private final String smsApiKey;
    private final boolean exposeDevOtp;
    private final HttpClient httpClient;

    public OtpDeliveryService(
            @Value("${famora.mail.host:smtp.gmail.com}") String smtpHost,
            @Value("${famora.mail.port:465}") int smtpPort,
            @Value("${famora.mail.username:}") String smtpUsername,
            @Value("${famora.mail.password:}") String smtpPassword,
            @Value("${famora.sms.webhook-url:}") String smsWebhookUrl,
            @Value("${famora.sms.api-key:}") String smsApiKey,
            @Value("${famora.auth.expose-dev-otp:false}") boolean exposeDevOtp) {
        this.smtpHost = smtpHost;
        this.smtpPort = smtpPort;
        this.smtpUsername = smtpUsername == null ? "" : smtpUsername.trim();
        this.smtpPassword = smtpPassword == null ? "" : smtpPassword.replace(" ", "").trim();
        this.smsWebhookUrl = smsWebhookUrl == null ? "" : smsWebhookUrl.trim();
        this.smsApiKey = smsApiKey == null ? "" : smsApiKey.trim();
        this.exposeDevOtp = exposeDevOtp;
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build();
    }

    public DeliveryResult deliver(Channel channel, String destination, String fullName, String otpCode) {
        if (channel == Channel.EMAIL) {
            if (!smtpUsername.isEmpty() && !smtpPassword.isEmpty()) {
                try {
                    sendSmtpEmail(destination, fullName, otpCode);
                    log.info("Sent password reset OTP email to {}", destination);
                    return DeliveryResult.sent();
                } catch (Exception ex) {
                    log.warn("SMTP delivery of a password reset code failed ({}): {}", smtpHost, ex.getMessage());
                    throw new BusinessException(ErrorCode.OTP_DELIVERY_FAILED);
                }
            }
            return simulate("EMAIL", fullName, destination, otpCode);
        }

        if (!smsWebhookUrl.isEmpty()) {
            try {
                sendSmsWebhook(destination, otpCode);
                log.info("Sent password reset OTP SMS to {}", destination);
                return DeliveryResult.sent();
            } catch (Exception ex) {
                log.warn("SMS delivery of a password reset code failed: {}", ex.getMessage());
                throw new BusinessException(ErrorCode.OTP_DELIVERY_FAILED);
            }
        }
        return simulate("SMS", fullName, destination, otpCode);
    }

    /** No channel configured: only a developer machine may see the code; anywhere else recovery is off. */
    private DeliveryResult simulate(String channel, String fullName, String destination, String otpCode) {
        if (!exposeDevOtp) {
            log.warn("Password reset requested but no {} channel is configured", channel);
            throw new BusinessException(ErrorCode.OTP_DELIVERY_FAILED);
        }
        log.info("[FAMORA OTP - {} - DEV] Ma khoi phuc cho {} ({}): {}", channel, fullName, destination, otpCode);
        return DeliveryResult.simulated(otpCode);
    }

    private void sendSmtpEmail(String recipient, String fullName, String otpCode) throws Exception {
        SSLSocketFactory sslFactory = (SSLSocketFactory) SSLSocketFactory.getDefault();
        Socket socket = null;
        try {
            if (smtpPort == 465) {
                Socket raw = new Socket();
                raw.connect(new InetSocketAddress(smtpHost, smtpPort), 7000);
                raw.setSoTimeout(8000);
                socket = sslFactory.createSocket(raw, smtpHost, smtpPort, true);
                ((SSLSocket) socket).startHandshake();
            } else {
                socket = new Socket();
                socket.connect(new InetSocketAddress(smtpHost, smtpPort), 7000);
                socket.setSoTimeout(8000);
            }

            BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
            PrintWriter writer = new PrintWriter(new OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8), false);

            expectSmtp(reader, 220);
            sendLine(writer, "EHLO famora.local");
            expectSmtp(reader, 250);

            if (smtpPort != 465) {
                sendLine(writer, "STARTTLS");
                expectSmtp(reader, 220);
                socket = sslFactory.createSocket(socket, smtpHost, smtpPort, true);
                ((SSLSocket) socket).startHandshake();
                reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
                writer = new PrintWriter(new OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8), false);
                sendLine(writer, "EHLO famora.local");
                expectSmtp(reader, 250);
            }

            sendLine(writer, "AUTH LOGIN");
            expectSmtp(reader, 334);
            sendLine(writer, Base64.getEncoder().encodeToString(smtpUsername.getBytes(StandardCharsets.UTF_8)));
            expectSmtp(reader, 334);
            sendLine(writer, Base64.getEncoder().encodeToString(smtpPassword.getBytes(StandardCharsets.UTF_8)));
            expectSmtp(reader, 235);

            sendLine(writer, "MAIL FROM:<" + smtpUsername + ">");
            expectSmtp(reader, 250);
            sendLine(writer, "RCPT TO:<" + recipient + ">");
            expectSmtp(reader, 250);
            sendLine(writer, "DATA");
            expectSmtp(reader, 354);

            String encodedSubject = "=?UTF-8?B?" + Base64.getEncoder()
                    .encodeToString(("Famora - Mã xác thực đặt lại mật khẩu: " + otpCode).getBytes(StandardCharsets.UTF_8))
                    + "?=";
            String body = "Xin chào " + fullName + ",\r\n\r\n"
                    + "Mã xác thực (OTP) để đặt lại mật khẩu tài khoản Famora của bạn là:\r\n\r\n"
                    + "    " + otpCode + "\r\n\r\n"
                    + "Mã có hiệu lực trong 10 phút. Tuyệt đối không chia sẻ mã này cho người khác.\r\n\r\n"
                    + "Thân mến,\r\nFamora - Lịch Gia Đình Việt";

            writer.print("From: Famora <" + smtpUsername + ">\r\n");
            writer.print("To: <" + recipient + ">\r\n");
            writer.print("Subject: " + encodedSubject + "\r\n");
            writer.print("MIME-Version: 1.0\r\n");
            writer.print("Content-Type: text/plain; charset=UTF-8\r\n");
            writer.print("Content-Transfer-Encoding: 8bit\r\n");
            writer.print("\r\n");
            writer.print(body + "\r\n.\r\n");
            writer.flush();
            expectSmtp(reader, 250);

            sendLine(writer, "QUIT");
        } finally {
            if (socket != null) {
                try {
                    socket.close();
                } catch (Exception ignored) {
                }
            }
        }
    }

    private static void sendLine(PrintWriter writer, String cmd) {
        writer.print(cmd + "\r\n");
        writer.flush();
    }

    private static void expectSmtp(BufferedReader reader, int expectedPrefix) throws Exception {
        String line;
        int code = -1;
        StringBuilder full = new StringBuilder();
        while ((line = reader.readLine()) != null) {
            full.append(line).append(' ');
            if (line.length() >= 3) {
                code = Integer.parseInt(line.substring(0, 3));
            }
            if (line.length() < 4 || line.charAt(3) != '-') {
                break;
            }
        }
        if (code != expectedPrefix) {
            throw new IllegalStateException("SMTP unexpected status " + code + ": " + full);
        }
    }

    private void sendSmsWebhook(String phone, String otpCode) throws Exception {
        String payload = "{\"to\":\"" + phone + "\",\"message\":\"Famora: Ma xac thuc dat lai mat khau la "
                + otpCode + " (hieu luc 10 phut).\"}";
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create(smsWebhookUrl))
                .timeout(Duration.ofSeconds(8))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8));
        if (!smsApiKey.isEmpty()) {
            builder.header("Authorization", "Bearer " + smsApiKey);
        }
        HttpResponse<String> res = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("SMS gateway answered HTTP " + res.statusCode());
        }
    }
}
