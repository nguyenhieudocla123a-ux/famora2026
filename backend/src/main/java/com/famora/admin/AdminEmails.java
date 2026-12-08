package com.famora.admin;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * The emails named by {@code ADMIN_EMAILS}. They are promoted whenever they sign in, not only at startup,
 * so an account created after the backend was deployed still becomes a system administrator.
 */
@Component
public class AdminEmails {

    private final Set<String> emails;

    public AdminEmails(@Value("${famora.admin.emails:}") String rawEmails) {
        this.emails = rawEmails == null || rawEmails.isBlank()
                ? Set.of()
                : Arrays.stream(rawEmails.split(","))
                        .map(s -> s.trim().toLowerCase(Locale.ROOT))
                        .filter(s -> !s.isEmpty())
                        .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    public boolean contains(String email) {
        return email != null && emails.contains(email.trim().toLowerCase(Locale.ROOT));
    }

    /** In the order they were configured, without duplicates. */
    public Set<String> all() {
        return emails;
    }
}
