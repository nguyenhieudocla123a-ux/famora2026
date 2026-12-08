package com.famora.admin;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class AdminEmailsTest {

    @Test
    void emptyConfigurationMeansNobody() {
        AdminEmails emails = new AdminEmails("  ");

        assertThat(emails.all()).isEmpty();
        assertThat(emails.contains("anyone@example.com")).isFalse();
    }

    @Test
    void trimsLowercasesAndRemovesDuplicates() {
        AdminEmails emails = new AdminEmails(" Boss@Example.com , second@example.com,boss@example.com ");

        assertThat(emails.all()).containsExactly("boss@example.com", "second@example.com");
        assertThat(emails.contains("BOSS@EXAMPLE.COM")).isTrue();
        assertThat(emails.contains(" boss@example.com ")).isTrue();
        assertThat(emails.contains("other@example.com")).isFalse();
        assertThat(emails.contains(null)).isFalse();
    }
}
