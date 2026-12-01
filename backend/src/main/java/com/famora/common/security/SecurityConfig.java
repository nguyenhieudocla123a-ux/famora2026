package com.famora.common.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Stateless API: every request except sign-up, sign-in, password recovery, token refresh and health must carry
 * "Authorization: Bearer jwt". No session and no CSRF (the API uses no cookies); errors are written as ProblemDetail.
 */
@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    /** Public auth endpoints: no JWT resource-server filter so stale Bearer headers never cause a 401 here. */
    @Bean
    @Order(1)
    SecurityFilterChain publicAuth(HttpSecurity http) throws Exception {
        http
            .securityMatcher("/api/auth/register", "/api/auth/login", "/api/auth/google", "/api/auth/refresh",
                    "/api/auth/forgot-password", "/api/auth/verify-reset-otp", "/api/auth/reset-password")
            .csrf(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth.requestMatchers(HttpMethod.POST, "/**").permitAll()
                    .anyRequest().denyAll());
        return http.build();
    }

    @Bean
    @Order(2)
    SecurityFilterChain api(HttpSecurity http, ProblemSecurityHandlers problems) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/health", "/error").permitAll()
                // the WebSocket handshake carries no header we can rely on: the JWT is checked on the STOMP CONNECT frame
                .requestMatchers("/ws").permitAll()
                .anyRequest().authenticated())
            .oauth2ResourceServer(o -> o
                .jwt(Customizer.withDefaults())
                .authenticationEntryPoint(problems)
                .accessDeniedHandler(problems))
            .exceptionHandling(e -> e
                .authenticationEntryPoint(problems)
                .accessDeniedHandler(problems));
        return http.build();
    }

    /** BCrypt cost 12: roughly a quarter second per check, slow enough to blunt password guessing. */
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }
}
