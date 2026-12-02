import { baseApi } from '../../../shared/api/baseApi';
import type { EventInput } from '../../calendar/api/calendarApi';
import type { CalendarType, EventType, IsoDate, Recurrence } from '../../../shared/types/domain';

export type ChatRole = 'USER' | 'ASSISTANT';

export interface ChatMessage {
  role: ChatRole;
  text: string;
}

/** A ready-to-save event the assistant filled in from one sentence; nothing is saved until "Lưu". */
export interface EventDraft {
  type: EventType;
  title: string;
  description?: string;
  location?: string;
  calendarType: CalendarType;
  solarDate?: IsoDate;
  lunarDay?: number;
  lunarMonth?: number;
  lunarYear?: number;
  startTime?: string;
  recurrence: Recurrence;
}

export interface ChatAnswer {
  reply: string;
  eventDraft?: EventDraft;
}

export interface RitualGuide {
  title: string;
  prayer: string;
  offerings: string[];
  steps: string[];
  notes?: string;
}

export interface KinshipAnswer {
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
  /** Exact, from the tree: "Hiếu → bố: Hùng → anh trai (lớn tuổi hơn): Tâm" */
  path: string;
  /** From the assistant; absent when it is switched off. */
  fromCallsTo?: string;
  toCallsFrom?: string;
  explanation?: string;
}

/** The assistant may need a while (a busy model, then the fallback one): wait longer than for other calls. */
export const ASSISTANT_TIMEOUT_MS = 45_000;

/** The server keeps the last 12 messages of a conversation in mind; older ones are not sent. */
export const MAX_HISTORY = 12;

/** What POST /events expects, from a draft. */
export const draftToInput = (d: EventDraft): EventInput => ({
  type: d.type,
  title: d.title,
  description: d.description,
  location: d.location,
  calendarType: d.calendarType,
  solarDate: d.calendarType === 'SOLAR' ? d.solarDate : undefined,
  lunarDay: d.calendarType === 'LUNAR' ? d.lunarDay : undefined,
  lunarMonth: d.calendarType === 'LUNAR' ? d.lunarMonth : undefined,
  lunarYear: d.calendarType === 'LUNAR' ? d.lunarYear : undefined,
  lunarLeapMonth: d.calendarType === 'LUNAR' ? false : undefined,
  startTime: d.startTime,
  recurrence: d.recurrence,
});

/**
 * Trợ lý Famora (Gemini on the server; the key never reaches the app). Answers are suggestions only:
 * a drafted event is saved through the usual events API when the person taps "Lưu".
 */
export const assistantApi = baseApi.injectEndpoints({
  endpoints: build => ({
    getAssistantStatus: build.query<{ enabled: boolean }, void>({
      query: () => '/api/assistant/status',
      keepUnusedDataFor: 3600,
    }),
    askAssistant: build.mutation<ChatAnswer, { familyId: string; messages: ChatMessage[]; weatherContext?: string }>({
      query: ({ familyId, messages, weatherContext }) => ({
        url: `/api/families/${familyId}/assistant/chat`,
        method: 'POST',
        body: {
          messages: messages.slice(-MAX_HISTORY),
          ...(weatherContext ? { weatherContext } : {}),
        },
        timeout: ASSISTANT_TIMEOUT_MS,
      }),
    }),
    getRitualGuide: build.mutation<RitualGuide, { familyId: string; eventId: string }>({
      query: ({ familyId, eventId }) => ({
        url: `/api/families/${familyId}/events/${eventId}/ritual-guide`,
        method: 'POST',
        timeout: ASSISTANT_TIMEOUT_MS,
      }),
    }),
    getKinship: build.query<KinshipAnswer, { familyId: string; fromId: string; toId: string }>({
      query: ({ familyId, fromId, toId }) => ({
        url: `/api/families/${familyId}/persons/${fromId}/kinship/${toId}`,
        timeout: ASSISTANT_TIMEOUT_MS,
      }),
      transformResponse: (k: KinshipAnswer & { fromId: number; toId: number }) => ({
        ...k,
        fromId: String(k.fromId),
        toId: String(k.toId),
      }),
    }),
  }),
});

export const { useGetAssistantStatusQuery, useAskAssistantMutation, useGetRitualGuideMutation, useLazyGetKinshipQuery } =
  assistantApi;
