import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { CalendarCheck, CalendarPlus, Mic, Send, ShieldCheck, Sparkles, Square } from 'lucide-react-native';
import { AppText, Button, EmptyState, IconButton, Screen } from '../../../shared/ui';
import { eventTypeStyles, iconSize, radius, spacing, typography, usePreferences } from '../../../shared/theme';
import { isApiError } from '../../../shared/api/apiError';
import { playSound, setVoiceDucking } from '../../../shared/sound/soundEngine';
import {
  cancelVoiceInput,
  mergeSpokenText,
  startVoiceInput,
  stopVoiceInput,
  subscribeVoiceEvents,
} from '../../../shared/voice/voiceInput';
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
import { getMyLocationWeather, type WeatherSummary } from '../../utilities/api/weatherApi';

function formatWeatherContext(w: WeatherSummary | null): string | undefined {
  if (!w) return undefined;
  const today = w.daily[0];
  const tomorrow = w.daily[1];
  const parts = [
    `${w.city.name}: ${Math.round(w.currentTemp)}°C (${w.label}), ẩm ${w.humidity}%, gió ${Math.round(w.windSpeed)} km/h`,
  ];
  if (today) {
    parts.push(`Hôm nay ${Math.round(today.minTemp)}–${Math.round(today.maxTemp)}°C, mưa ${today.rainProbMax}%`);
  }
  if (tomorrow) {
    parts.push(`Ngày mai ${Math.round(tomorrow.minTemp)}–${Math.round(tomorrow.maxTemp)}°C (${tomorrow.label}), mưa ${tomorrow.rainProbMax}%`);
  }
  return parts.join('; ').slice(0, 580);
}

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
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const [weatherSummary, setWeatherSummary] = useState<WeatherSummary | null>(null);
  const speechPrefixRef = useRef('');
  const nextId = useRef(1);
  const list = useRef<FlatList<Bubble>>(null);

  useEffect(() => {
    let active = true;
    getMyLocationWeather()
      .then(w => {
        if (active) setWeatherSummary(w);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setVoiceDucking(listening);
  }, [listening]);

  useEffect(() => {
    const unsub = subscribeVoiceEvents({
      onPartial: text => {
        setInput(mergeSpokenText(speechPrefixRef.current, text));
      },
      onResult: text => {
        if (text) {
          setInput(mergeSpokenText(speechPrefixRef.current, text));
        }
        setListening(false);
      },
      onState: state => {
        if (state === 'idle') {
          setListening(false);
        } else if (state === 'ready' || state === 'speech_start') {
          setListening(true);
        }
      },
      onError: message => {
        setListening(false);
        setVoiceError(message);
      },
    });
    return () => {
      unsub();
      setVoiceDucking(false);
      cancelVoiceInput().catch(() => {});
    };
  }, []);

  const toggleVoice = async () => {
    playSound('tap', 0.72);
    setVoiceError(null);
    if (listening) {
      setListening(false);
      await stopVoiceInput();
      return;
    }
    speechPrefixRef.current = input;
    setListening(true);
    try {
      await startVoiceInput('vi-VN');
    } catch (e) {
      setListening(false);
      setVoiceError(e instanceof Error ? e.message : 'Chưa bật được nhận diện giọng nói');
    }
  };

  const add = (b: Omit<Bubble, 'id'>) => setBubbles(prev => [...prev, { ...b, id: nextId.current++ }]);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || thinking || !familyId) {
      return;
    }
    if (listening) {
      setListening(false);
      cancelVoiceInput().catch(() => {});
    }
    setVoiceError(null);
    setInput('');
    const history: ChatMessage[] = [
      ...bubbles.filter(b => !b.error).map(b => ({ role: b.role, text: b.text })),
      { role: 'USER', text },
    ];
    add({ role: 'USER', text });
    try {
      const answer = await ask({
        familyId,
        messages: history,
        weatherContext: formatWeatherContext(weatherSummary),
      }).unwrap();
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
        <View style={styles.composerWrap}>
          <View style={styles.composerHeader}>
            <AppText variant="label" color={palette.text}>
              Hỏi Trợ lý
            </AppText>
            {listening && (
              <AppText variant="caption" color={palette.danger}>
                ● Đang nghe tiếng Việt…
              </AppText>
            )}
          </View>
          <View style={styles.inputRow}>
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: palette.surface,
                  borderColor: listening
                    ? palette.danger
                    : inputFocused
                      ? palette.primary
                      : palette.borderStrong,
                },
                (listening || inputFocused) && styles.inputBoxActive,
              ]}
            >
              <TextInput
                accessibilityLabel="Hỏi Trợ lý"
                placeholder="Ví dụ: thêm họp mặt mùng 3 Tết lúc 9 giờ"
                placeholderTextColor={palette.placeholder}
                selectionColor={palette.primary}
                value={input}
                onChangeText={t => {
                  setInput(t);
                  if (voiceError) setVoiceError(null);
                }}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                multiline
                maxLength={1500}
                maxFontSizeMultiplier={1.6}
                returnKeyType="send"
                blurOnSubmit
                onSubmitEditing={() => send(input)}
                style={[styles.inputField, { color: palette.text }]}
              />
              <Pressable
                onPress={toggleVoice}
                hitSlop={6}
                disabled={thinking}
                accessibilityRole="button"
                accessibilityLabel={listening ? 'Dừng thu giọng nói' : 'Nhập câu hỏi bằng giọng nói'}
                accessibilityState={{ selected: listening, disabled: thinking }}
                style={({ pressed }) => [
                  styles.micCornerBtn,
                  {
                    backgroundColor: listening
                      ? palette.danger
                      : pressed
                        ? palette.surfaceSunken
                        : palette.primarySoft,
                    borderColor: listening ? palette.danger : palette.border,
                    opacity: thinking ? 0.5 : 1,
                  },
                ]}
              >
                {listening ? (
                  <Square size={15} color={palette.textOnPrimary} fill={palette.textOnPrimary} />
                ) : (
                  <Mic size={18} color={palette.primary} />
                )}
              </Pressable>
            </View>
            <IconButton icon={Send} label="Gửi" onPress={() => send(input)} disabled={!input.trim() || thinking} />
          </View>
          {voiceError && (
            <AppText variant="caption" color={palette.danger} accessibilityLiveRegion="polite">
              {voiceError}
            </AppText>
          )}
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
  composerWrap: { gap: spacing.xs + 2 },
  composerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  inputBox: {
    flex: 1,
    position: 'relative',
    borderWidth: 1,
    borderRadius: radius.md,
    minHeight: 88,
  },
  inputBoxActive: { borderWidth: 2 },
  inputField: {
    ...typography.body,
    minHeight: 86,
    maxHeight: 150,
    paddingLeft: spacing.lg,
    paddingRight: 52,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    textAlignVertical: 'top',
  },
  micCornerBtn: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
});
