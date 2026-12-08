package com.famora.notification.realtime;

import java.util.List;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import com.famora.user.UserRepository;

/**
 * Broadcasts an {@code "Admin"} sync signal to every active system administrator whenever system metrics,
 * users, or feedback change so connected admin screens refresh immediately.
 */
@Component
public class AdminSyncNotifier {

    private final UserRepository users;
    private final ApplicationEventPublisher publisher;

    public AdminSyncNotifier(UserRepository users, ApplicationEventPublisher publisher) {
        this.users = users;
        this.publisher = publisher;
    }

    public void notifyAdmins() {
        List<Long> adminIds = users.findActiveAdminIds();
        if (!adminIds.isEmpty()) {
            publisher.publishEvent(new RealtimeSyncRequested(adminIds, List.of("Admin")));
        }
    }
}
