import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Client } from '@stomp/stompjs';
import { WS_URL } from '../../../shared/api/config';
import { apiClient } from '../../../shared/api/client';
import { baseApi } from '../../../shared/api/baseApi';
import { playSound } from '../../../shared/sound/soundEngine';
import { useAppDispatch } from '../../../app/store';

/** Queues the server allows a signed-in user to subscribe to (see StompAuthInterceptor). */
export const NOTIFICATION_QUEUE = '/user/queue/notifications';
export const SYNC_QUEUE = '/user/queue/sync';

const VALID_SCOPES = new Set([
  'Me',
  'Families',
  'Family',
  'Members',
  'Invitations',
  'Persons',
  'Events',
  'Reminders',
  'Notifications',
  'Settings',
  'Admin',
]);

type SyncScope =
  | 'Me'
  | 'Families'
  | 'Family'
  | 'Members'
  | 'Invitations'
  | 'Persons'
  | 'Events'
  | 'Reminders'
  | 'Notifications'
  | 'Settings'
  | 'Admin';

const RECONNECT_SCOPES: SyncScope[] = [
  'Me',
  'Notifications',
  'Families',
  'Family',
  'Members',
  'Invitations',
  'Persons',
  'Events',
  'Settings',
];

const ADMIN_RECONNECT_SCOPES: SyncScope[] = ['Me', 'Admin'];

/**
 * While signed in, keeps a STOMP connection to /ws so notifications AND shared family changes
 * (member joined/left/role changed, event created/edited/deleted, relatives updated, family edited/dissolved)
 * reflect on all connected devices immediately.
 */
export function useNotificationSocket(enabled: boolean, isAdmin = false) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const scopes = isAdmin ? ADMIN_RECONNECT_SCOPES : RECONNECT_SCOPES;
    const refreshAll = () => dispatch(baseApi.util.invalidateTags(scopes));

    const client = new Client({
      brokerURL: WS_URL,
      reconnectDelay: 5000,
      // React Native's WebSocket drops the NULL that ends a text frame; these two settings work around it
      forceBinaryWSFrames: true,
      appendMissingNULLonIncoming: true,
      beforeConnect: async () => {
        try {
          const token = await apiClient.freshAccessToken();
          client.connectHeaders = { Authorization: `Bearer ${token}` };
        } catch {
          // server unreachable: this attempt fails and the client tries again later
        }
      },
      onConnect: () => {
        client.subscribe(NOTIFICATION_QUEUE, () => {
          playSound('chuong', 0.6);
          dispatch(
            baseApi.util.invalidateTags(['Notifications', 'Families', 'Family', 'Members', 'Events']),
          );
        });

        client.subscribe(SYNC_QUEUE, frame => {
          try {
            const parsed = JSON.parse(frame.body) as { scopes?: unknown };
            if (Array.isArray(parsed.scopes)) {
              const tags = parsed.scopes.filter(
                (s): s is SyncScope => typeof s === 'string' && VALID_SCOPES.has(s),
              );
              if (tags.length > 0) {
                dispatch(baseApi.util.invalidateTags(tags));
                return;
              }
            }
          } catch {
            // fallback to full refresh if payload cannot be parsed
          }
          refreshAll();
        });

        refreshAll(); // catch up on anything that changed while disconnected
      },
    });
    client.activate();

    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refreshAll();
      }
    });

    return () => {
      sub.remove();
      client.deactivate();
    };
  }, [enabled, isAdmin, dispatch]);
}
