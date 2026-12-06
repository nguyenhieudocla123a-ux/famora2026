package com.famora.auth.reset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.famora.auth.reset.PasswordResetOtp.Channel;
import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;
import com.sun.net.httpserver.HttpServer;

/** The reset code must reach the owner of the email or phone and nobody else. */
class OtpDeliveryServiceTest {

    private static OtpDeliveryService service(String smtpUser, String smtpPassword, String smsUrl, boolean exposeDevOtp) {
        // port 1 on this machine refuses at once: a configured channel whose sending fails
        return new OtpDeliveryService("127.0.0.1", 1, smtpUser, smtpPassword, smsUrl, "", exposeDevOtp);
    }

    @Test
    @DisplayName("Mặc định (không phải máy dev) và chưa cấu hình gửi: báo lỗi, không bao giờ trả mã")
    void noChannelOnAServerIsAnError() {
        OtpDeliveryService s = service("", "", "", false);
        assertThatThrownBy(() -> s.deliver(Channel.EMAIL, "a@gmail.com", "An", "123456"))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.code()).isEqualTo(ErrorCode.OTP_DELIVERY_FAILED));
        assertThatThrownBy(() -> s.deliver(Channel.PHONE, "0912345678", "An", "123456"))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.code()).isEqualTo(ErrorCode.OTP_DELIVERY_FAILED));
    }

    @Test
    @DisplayName("Máy dev bật EXPOSE_DEV_OTP và chưa cấu hình gửi: trả mã để thử nghiệm cả Email lẫn SMS")
    void devMachineGetsTheCodeWhenUnconfigured() {
        OtpDeliveryService dev = service("", "", "", true);

        OtpDeliveryService.DeliveryResult emailRes = dev.deliver(Channel.EMAIL, "a@gmail.com", "An", "123456");
        assertThat(emailRes.deliveryMode()).isEqualTo("DEV_SIMULATED");
        assertThat(emailRes.devOtp()).isEqualTo("123456");

        OtpDeliveryService.DeliveryResult smsRes = dev.deliver(Channel.PHONE, "0912345678", "An", "654321");
        assertThat(smsRes.deliveryMode()).isEqualTo("DEV_SIMULATED");
        assertThat(smsRes.devOtp()).isEqualTo("654321");
    }

    @Test
    @DisplayName("Đã cấu hình email/SMS mà gửi lỗi: báo lỗi OTP_DELIVERY_FAILED, kể cả trên máy dev, không quay về trả mã")
    void configuredChannelThatFailsNeverLeaksTheCode() {
        OtpDeliveryService email = service("famora@gmail.com", "app-password", "", true);
        assertThatThrownBy(() -> email.deliver(Channel.EMAIL, "victim@gmail.com", "An", "123456"))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.code()).isEqualTo(ErrorCode.OTP_DELIVERY_FAILED));

        OtpDeliveryService sms = service("", "", "http://127.0.0.1:1/sms", true);
        assertThatThrownBy(() -> sms.deliver(Channel.PHONE, "0912345678", "An", "123456"))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.code()).isEqualTo(ErrorCode.OTP_DELIVERY_FAILED));
    }

    @Test
    @DisplayName("Cổng SMS trả 200: báo SENT và ẩn devOtp (kể cả khi EXPOSE_DEV_OTP=true); trả 500: báo OTP_DELIVERY_FAILED")
    void smsWebhookSuccessHidesDevOtpAndHttp500FailsCleanly() throws Exception {
        AtomicReference<String> authHeader = new AtomicReference<>();
        AtomicReference<String> requestBody = new AtomicReference<>();

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        try {
            server.createContext("/ok", exchange -> {
                authHeader.set(exchange.getRequestHeaders().getFirst("Authorization"));
                requestBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                byte[] resp = "{\"ok\":true}".getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(200, resp.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(resp);
                }
            });
            server.createContext("/fail", exchange -> {
                byte[] resp = "{\"error\":\"gateway down\"}".getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(500, resp.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(resp);
                }
            });
            server.start();
            int port = server.getAddress().getPort();

            OtpDeliveryService okSms = new OtpDeliveryService(
                    "127.0.0.1", 1, "", "", "http://127.0.0.1:" + port + "/ok", "secret-token", true);
            OtpDeliveryService.DeliveryResult res = okSms.deliver(Channel.PHONE, "0912345678", "An", "889900");
            assertThat(res.deliveryMode()).isEqualTo("SENT");
            assertThat(res.devOtp()).isNull();
            assertThat(authHeader.get()).isEqualTo("Bearer secret-token");
            assertThat(requestBody.get()).contains("0912345678").contains("889900");

            OtpDeliveryService failingSms = new OtpDeliveryService(
                    "127.0.0.1", 1, "", "", "http://127.0.0.1:" + port + "/fail", "secret-token", true);
            assertThatThrownBy(() -> failingSms.deliver(Channel.PHONE, "0912345678", "An", "889900"))
                    .isInstanceOfSatisfying(BusinessException.class,
                            e -> assertThat(e.code()).isEqualTo(ErrorCode.OTP_DELIVERY_FAILED));
        } finally {
            server.stop(0);
        }
    }

    @Test
    @DisplayName("Resend trả 200: báo SENT, ẩn devOtp, gửi đúng khóa, người nhận và người gửi; trả 500 hoặc thiếu MAIL_FROM: báo lỗi")
    void resendEmailSuccessAndFailures() throws Exception {
        AtomicReference<String> authHeader = new AtomicReference<>();
        AtomicReference<String> requestBody = new AtomicReference<>();

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        try {
            server.createContext("/ok", exchange -> {
                authHeader.set(exchange.getRequestHeaders().getFirst("Authorization"));
                requestBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                byte[] resp = "{\"id\":\"abc\"}".getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(200, resp.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(resp);
                }
            });
            server.createContext("/fail", exchange -> {
                byte[] resp = "{\"message\":\"domain not verified\"}".getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(403, resp.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(resp);
                }
            });
            server.start();
            int port = server.getAddress().getPort();
            String from = "Famora <no-reply@mail.example.com>";

            // dev flag on, and still the code is hidden once the mail was really sent
            OtpDeliveryService ok = new OtpDeliveryService("127.0.0.1", 1, "", "", "", "", true,
                    "re_test_key", from, "http://127.0.0.1:" + port + "/ok");
            OtpDeliveryService.DeliveryResult res = ok.deliver(Channel.EMAIL, "mẹ@example.com", "Bà \"An\"", "123456");
            assertThat(res.deliveryMode()).isEqualTo("SENT");
            assertThat(res.devOtp()).isNull();
            assertThat(authHeader.get()).isEqualTo("Bearer re_test_key");
            assertThat(requestBody.get()).contains("\"from\":\"Famora <no-reply@mail.example.com>\"")
                    .contains("\"to\":[\"mẹ@example.com\"]").contains("123456").contains("Bà \\\"An\\\"");

            OtpDeliveryService failing = new OtpDeliveryService("127.0.0.1", 1, "", "", "", "", true,
                    "re_test_key", from, "http://127.0.0.1:" + port + "/fail");
            assertThatThrownBy(() -> failing.deliver(Channel.EMAIL, "a@example.com", "An", "123456"))
                    .isInstanceOfSatisfying(BusinessException.class,
                            e -> assertThat(e.code()).isEqualTo(ErrorCode.OTP_DELIVERY_FAILED));

            OtpDeliveryService noFrom = new OtpDeliveryService("127.0.0.1", 1, "", "", "", "", true,
                    "re_test_key", "", "http://127.0.0.1:" + port + "/ok");
            assertThatThrownBy(() -> noFrom.deliver(Channel.EMAIL, "a@example.com", "An", "123456"))
                    .isInstanceOfSatisfying(BusinessException.class,
                            e -> assertThat(e.code()).isEqualTo(ErrorCode.OTP_DELIVERY_FAILED));
        } finally {
            server.stop(0);
        }
    }
}
