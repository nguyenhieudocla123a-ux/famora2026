package com.famora.notification.realtime;

import java.util.LinkedHashSet;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import com.famora.notification.NotificationService.NotificationCreated;

/**
 * Pushes each new notification and cache-sync signal to its owner's open connections,
 * only after the database transaction commits.
 */
@Component
public class StompNotificationPublisher {

    private static final Logger log = LoggerFactory.getLogger(StompNotificationPublisher.class);
    private static final String QUEUE = "/queue/notifications";
    private static final String SYNC_QUEUE = "/queue/sync";

    private final SimpMessagingTemplate messaging;

    public StompNotificationPublisher(SimpMessagingTemplate messaging) {
        this.messaging = messaging;
    }

    @TransactionalEventListener(fallbackExecution = true)
    public void onCreated(NotificationCreated created) {
        try {
            messaging.convertAndSendToUser(Long.toString(created.userId()), QUEUE, created.notification());
        } catch (RuntimeException e) {
            // a push failure must never affect anything else: the notification is already saved
            log.warn("Could not push notification {} to user {}", created.notification().id(), created.userId(), e);
        }
    }

    @TransactionalEventListener(fallbackExecution = true)
    public void onSyncRequested(RealtimeSyncRequested sync) {
        if (sync.userIds() == null || sync.userIds().isEmpty() || sync.scopes() == null || sync.scopes().isEmpty()) {
            return;
        }
        Map<String, Object> payload = Map.of("scopes", sync.scopes());
        for (Long userId : new LinkedHashSet<>(sync.userIds())) {
            if (userId == null) {
                continue;
            }
            try {
                messaging.convertAndSendToUser(Long.toString(userId), SYNC_QUEUE, payload);
            } catch (RuntimeException e) {
                log.warn("Could not push sync {} to user {}", sync.scopes(), userId, e);
            }
        }
    }
}
