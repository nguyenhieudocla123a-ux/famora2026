package com.famora.notification.realtime;

import java.util.Collection;
import java.util.List;

/**
 * Published inside a mutating transaction when shared family, member, person, event, or profile data changes.
 * Sent to each affected user's /user/queue/sync destination only after the transaction commits.
 */
public record RealtimeSyncRequested(Collection<Long> userIds, List<String> scopes) {
}
