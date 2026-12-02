import React, { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { CalendarCheck, CalendarPlus, Send, ShieldCheck, Sparkles } from 'lucide-react-native';
import { AppText, Button, EmptyState, IconButton, Screen, TextField } from '../../../shared/ui';
import { eventTypeStyles, iconSize, radius, spacing, usePreferences } from '../../../shared/theme';
import { isApiError } from '../../../shared/api/apiError';
import { useSession } from '../../../app/session/SessionContext';
import type { RootScreenProps } from '../../../app/navigation/types';
import { useCreateEventMutation } from '../../calendar/api/calendarApi';
import {
  ChatMessage,
  draftToInput,
  EventDraft,
  useAskAssistantMutation,
  useGetAssistantStatusQuery,
} from '../api/assistantApi';
import { describeDraft, nextOpenDate } from '../draftText';
import { todayVn } from '../../../shared/utils/date';

interface Bubble extends ChatMessage {
  id: number;
  draft?: EventDraft;
  /** Set once the draft was saved: the new event and its (solar) date, to open it. */
  savedEventId?: string;
  savedDate?: string;
  /** An error shown in the conversation but never sent back to the assistant. */
  error?: boolean;
}

const SUGGESTIONS = [
  'Sắp tới nhà mình có ngày gì?',
  'Thêm sinh nhật mẹ ngày 24/8 hằng năm',
  'Mình gọi bố của mẹ là gì?',
  'Giỗ ông nội là ngày nào âm lịch?',
];

export function AssistantScreen({ navigation }: RootScreenProps<'Assistant'>) {
  const { palette } = usePreferences();
  const { activeFamily } = useSession();
  const familyId = activeFamily?.id ?? '';
  const { data: status } = useGetAssistantStatusQuery();
  const [ask, { isLoading: thinking }] = useAskAssistantMutation();
  const [createEvent] = useCreateEventMutation();
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [input, setInput] = useState('');
  const [savingId, setSavingId] = useState<number | null>(null);
  const nextId = useRef(1);
  const list = useRef<FlatList<Bubble>>(null);

  const add = (b: Omit<Bubble, 'id'>) => setBubbles(prev => [...prev, { ...b, id: nextId.current++ }]);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || thinking || !familyId) {
      return;
    }
    setInput('');
    const history: ChatMessage[] = [
      ...bubbles.filter(b => !b.error).map(b => ({ role: b.role, text: b.text })),
      { role: 'USER', text },
    ];
    add({ role: 'USER', text });
    try {
      const answer = await ask({ familyId, messages: history }).unwrap();
      add({ role: 'ASSISTANT', text: answer.reply, draft: answer.eventDraft });
    } catch (e) {
      add({
        role: 'ASSISTANT',
        text: isApiError(e) ? e.message : 'Trợ lý chưa trả lời được, bạn thử lại sau nhé.',
        error: true,
      });
    }
  };

  const saveDraft = async (b: Bubble) => {
    if (!b.draft || savingId !== null) {
      return;
    }
    setSavingId(b.id);
    try {
      const created = await createEvent({ familyId, body: draftToInput(b.draft) }).unwrap();
      setBubbles(prev =>
        prev.map(x =>
          x.id === b.id && b.draft
            ? {
                ...x,
                savedEventId: created.id,
                savedDate: nextOpenDate(b.draft, created.solarDate ?? b.draft.solarDate ?? todayVn(), todayVn()),
              }
            : x,
        ),
      );
    } catch (e) {
      add({
        role: 'ASSISTANT',
        text: isApiError(e) ? `Chưa lưu được: ${e.message}` : 'Chưa lưu được sự kiện, bạn thử lại nhé.',
        error: true,
      });
    } finally {
      setSavingId(null);
    }
  };

  if (!familyId) {
    return (
      <Screen scroll={false}>
        <EmptyState
          icon={Sparkles}
          title="Chưa có gia đình"
          body="Tạo hoặc tham gia một gia đình để Trợ lý biết lịch và cây gia phả của nhà mình."
        />
      </Screen>
    );
  }
  if (status && !status.enabled) {
    return (
      <Screen scroll={false}>
        <EmptyState
          icon={Sparkles}
          title="Trợ lý chưa được bật"
          body="Máy chủ chưa có khóa Gemini (GEMINI_API_KEY). Khi được bật, bạn có thể hỏi lịch, xưng hô và thêm sự kiện bằng một câu."
        />
      </Screen>
    );
  }

  return (
    <Screen
      scroll={false}
      contentStyle={styles.body}
      footer={
        <View style={styles.inputRow}>
          <View style={styles.flex}>
            <TextField
              label="Hỏi Trợ lý"
              placeholder="Ví dụ: thêm họp mặt mùng 3 Tết lúc 9 giờ"
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={1500}
              returnKeyType="send"
              blurOnSubmit
              onSubmitEditing={() => send(input)}
            />
          </View>
          <IconButton icon={Send} label="Gửi" onPress={() => send(input)} disabled={!input.trim() || thinking} />
        </View>
      }
    >
      <FlatList
        ref={list}
        data={bubbles}
        keyExtractor={b => String(b.id)}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={[styles.notice, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
              <ShieldCheck size={iconSize.sm} color={palette.textSecondary} />
              <AppText variant="caption" color={palette.textSecondary} style={styles.flex}>
                Trợ lý dùng Google Gemini. Câu hỏi của bạn cùng cây gia phả và lịch 60 ngày tới của "
                {activeFamily?.name}" được gửi tới Google để trả lời (không gồm email hay số điện thoại). Trợ lý có
                thể nhầm, hãy kiểm tra trước khi lưu.
              </AppText>
            </View>
            {bubbles.length === 0 && (
              <View style={styles.suggestions}>
                <AppText variant="bodyStrong">Bạn có thể hỏi:</AppText>
                {SUGGESTIONS.map(s => (
                  <Pressable
                    key={s}
                    onPress={() => send(s)}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.suggestion,
                      { borderColor: palette.border, backgroundColor: pressed ? palette.surfaceSunken : palette.surface },
                    ]}
                  >
                    <Sparkles size={iconSize.sm} color={palette.primary} />
                    <AppText variant="body" style={styles.flex}>
                      {s}
                    </AppText>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        }
        ListFooterComponent={
          thinking ? (
            <View style={[styles.bubble, styles.left, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <ActivityIndicator color={palette.primary} />
              <AppText variant="caption" color={palette.textSecondary}>
                Trợ lý đang soạn câu trả lời…
              </AppText>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const mine = item.role === 'USER';
          return (
            <View style={styles.item}>
              <View
                style={[
                  styles.bubble,
                  mine ? styles.right : styles.left,
                  mine
                    ? { backgroundColor: palette.primary, borderColor: palette.primary }
                    : {
                        backgroundColor: item.error ? palette.dangerSoft : palette.surface,
                        borderColor: palette.border,
                      },
                ]}
              >
                <AppText variant="body" color={mine ? palette.textOnPrimary : item.error ? palette.dangerText : palette.text}>
                  {item.text}
                </AppText>
              </View>
              {item.draft && (
                <DraftCard
                  draft={item.draft}
                  saved={Boolean(item.savedEventId)}
                  saving={savingId === item.id}
                  onSave={() => saveDraft(item)}
                  onOpen={() =>
                    item.savedEventId &&
                    item.savedDate &&
                    navigation.navigate('EventDetail', { eventId: item.savedEventId, date: item.savedDate, familyId })
                  }
                />
              )}
            </View>
          );
        }}
      />
    </Screen>
  );
}

function DraftCard({
  draft,
  saved,
  saving,
  onSave,
  onOpen,
}: {
  draft: EventDraft;
  saved: boolean;
  saving: boolean;
  onSave: () => void;
  onOpen: () => void;
}) {
  const { palette } = usePreferences();
  const style = eventTypeStyles[draft.type];
  const Icon = style?.icon ?? CalendarPlus;
  return (
    <View style={[styles.draft, { backgroundColor: palette.surface, borderColor: palette.primary }]}>
      <View style={styles.draftHead}>
        <Icon size={iconSize.md} color={palette.primary} />
        <View style={styles.flex}>
          <AppText variant="caption" color={palette.textSecondary}>
            {style?.label ?? 'Sự kiện'} · nháp từ Trợ lý
          </AppText>
          <AppText variant="bodyStrong">{draft.title}</AppText>
          <AppText variant="caption" color={palette.textSecondary}>
            {describeDraft(draft)}
            {draft.location ? ` · ${draft.location}` : ''}
          </AppText>
        </View>
      </View>
      {saved ? (
        <Button label="Đã lưu · Xem sự kiện" icon={CalendarCheck} variant="secondary" onPress={onOpen} />
      ) : (
        <Button label="Lưu vào lịch" icon={CalendarPlus} onPress={onSave} loading={saving} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 0, paddingBottom: 0, gap: 0 },
  list: { padding: spacing.lg, gap: spacing.md },
  header: { gap: spacing.lg, marginBottom: spacing.sm },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  suggestions: { gap: spacing.sm },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  item: { gap: spacing.sm },
  bubble: { maxWidth: '86%', padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, gap: spacing.xs },
  left: { alignSelf: 'flex-start', borderTopLeftRadius: 4 },
  right: { alignSelf: 'flex-end', borderTopRightRadius: 4 },
  draft: { alignSelf: 'stretch', padding: spacing.md, borderRadius: radius.lg, borderWidth: 1.5, gap: spacing.md },
  draftHead: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  flex: { flex: 1 },
});
