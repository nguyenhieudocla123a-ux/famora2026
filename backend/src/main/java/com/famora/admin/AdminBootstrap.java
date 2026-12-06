package com.famora.admin;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Optionally promotes comma-separated emails from {@code ADMIN_EMAILS} to {@code SystemRole.ADMIN} on startup
 * so production deployments (e.g. Render) can designate an administrator via environment variables alone.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final JdbcTemplate jdbc;
    private final List<String> adminEmails;

    public AdminBootstrap(JdbcTemplate jdbc, @Value("${famora.admin.emails:}") String rawEmails) {
        this.jdbc = jdbc;
        this.adminEmails = rawEmails == null || rawEmails.isBlank()
                ? List.of()
                : Arrays.stream(rawEmails.split(","))
                        .map(s -> s.trim().toLowerCase(Locale.ROOT))
                        .filter(s -> !s.isEmpty())
                        .distinct()
                        .toList();
    }

    @Override
    public void run(ApplicationArguments args) {
        for (String email : adminEmails) {
            int updated = jdbc.update(
                    "UPDATE users SET system_role = 'ADMIN', updated_at = now() WHERE email = ? AND status = 'ACTIVE' AND system_role <> 'ADMIN'",
                    email);
            if (updated > 0) {
                log.info("Promoted {} to system ADMIN via ADMIN_EMAILS", email);
            }
        }
    }
}
