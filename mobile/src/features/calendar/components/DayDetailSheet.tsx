import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeIn,
  LinearTransition,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarPlus, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react-native';
import { AppText } from '../../../shared/ui';
import { eventTypeStyles, fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import { EventOccurrence, IsoDate, LunarDate } from '../../../shared/types/domain';
import { canChiDay, canChiYear } from '../../../shared/utils/canChi';
import { formatDate, parseIso, relativeDays, weekdayName } from '../../../shared/utils/date';
import { lunarMonthName } from '../../../shared/utils/lunarFormat';

interface Holiday {
  name: string;
  lunar: boolean;
  publicHoliday: boolean;
}

interface Props {
  visible: boolean;
  date: IsoDate;
  today: IsoDate;
  lunar: LunarDate | null;
  holidays: Holiday[];
  events: EventOccurrence[];
  onClose: () => void;
  /** -1 / +1: previous or next day. */
  onStep: (delta: number) => void;
  onAdd: () => void;
  onOpenEvent: (e: EventOccurrence) => void;
  onOpenHoliday: (name: string) => void;
}

/**
 * Day details in a sheet that springs up from the bottom. Drag it down or tap outside to close;
 * the arrows (or a sideways swipe) step through days and only the content cross-fades.
 */
export function DayDetailSheet(props: Props) {
  const { visible, date, today, lunar, holidays, events, onClose, onStep, onAdd, onOpenEvent, onOpenHoliday } = props;
  const { palette, effectsEnabled } = usePreferences();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reducedPref = useReducedMotion();
  const reduced = reducedPref || !effectsEnabled;
  const [mounted, setMounted] = useState(visible);

  const travel = height;
  const y = useSharedValue(travel);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      y.value = travel;
      y.value = withTiming(0, { duration: reduced ? 160 : 340, easing: Easing.out(Easing.cubic) });
    } else if (mounted) {
      y.value = withTiming(travel, { duration: 240, easing: Easing.in(Easing.cubic) }, done => {
        if (done) runOnJS(setMounted)(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const step = (delta: number) => {
    playSound('mo', 0.45);
    onStep(delta);
  };

  const drag = Gesture.Pan()
    .activeOffsetY(12)
    .failOffsetX([-24, 24])
    .onUpdate(e => {
      y.value = Math.max(0, e.translationY);
    })
    .onEnd(e => {
      if (e.translationY > 110 || e.velocityY > 900) {
        runOnJS(onClose)();
      } else {
        y.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) });
      }
    });

  const swipe = Gesture.Pan()
    .activeOffsetX([-28, 28])
    .failOffsetY([-16, 16])
    .onEnd(e => {
      if (e.translationX < -60) runOnJS(step)(1);
      else if (e.translationX > 60) runOnJS(step)(-1);
    });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - y.value / 420) }));

  if (!mounted) return null;

  const { d } = parseIso(date);
  const isToday = date === today;
  const rel = relativeDays(today, date);
  const empty = events.length === 0 && holidays.length === 0;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.flex}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Đóng chi tiết ngày" />
        </Animated.View>

        <Animated.View
          layout={reduced ? undefined : LinearTransition.duration(260).easing(Easing.out(Easing.cubic))}
          style={[
            styles.sheet,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              paddingBottom: insets.bottom + spacing.md,
              maxHeight: height * 0.78,
            },
            sheetStyle,
          ]}
        >
          <GestureDetector gesture={drag}>
            <View style={styles.grabZone} accessibilityRole="adjustable" accessibilityLabel="Kéo xuống để đóng">
              <View style={[styles.handle, { backgroundColor: palette.borderStrong }]} />
            </View>
          </GestureDetector>

          <GestureDetector gesture={swipe}>
            <Animated.View
              key={date}
              entering={reduced ? undefined : FadeIn.duration(260)}
              style={styles.body}
            >
              {/* date header */}
              <View style={styles.headRow}>
                <View
                  style={[
                    styles.dayBlock,
                    isToday
                      ? { backgroundColor: palette.primary, borderColor: palette.primary }
                      : { backgroundColor: palette.primarySoft, borderColor: palette.borderStrong },
                  ]}
                >
                  <AppText style={[styles.dayNum, { color: isToday ? palette.textOnPrimary : palette.primary }]}>
                    {d}
                  </AppText>
                </View>

                <View style={styles.flex}>
                  <View style={styles.weekdayRow}>
                    <AppText style={[styles.weekday, { color: palette.text }]} numberOfLines={1}>
                      {weekdayName(date)}
                    </AppText>
                    <View style={[styles.relChip, { backgroundColor: isToday ? palette.primary : palette.surfaceSunken }]}>
                      <AppText style={[styles.relText, { color: isToday ? palette.textOnPrimary : palette.textSecondary }]}>
                        {rel}
                      </AppText>
                    </View>
                  </View>
                  <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                    {formatDate(date)}
                  </AppText>
                  {lunar ? (
                    <AppText variant="caption" color={palette.goldText} numberOfLines={1}>
                      {lunar.day} {lunarMonthName(lunar.month, lunar.leap)} · ngày {canChiDay(date)} · năm{' '}
                      {canChiYear(lunar.year)}
                    </AppText>
                  ) : null}
                </View>

                <View style={styles.stepCol}>
                  <Pressable
                    onPress={() => step(-1)}
                    hitSlop={6}
                    style={[styles.stepBtn, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}
                    accessibilityLabel="Ngày trước"
                  >
                    <ChevronLeft size={18} color={palette.text} />
                  </Pressable>
                  <Pressable
                    onPress={() => step(1)}
                    hitSlop={6}
                    style={[styles.stepBtn, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}
                    accessibilityLabel="Ngày sau"
                  >
                    <ChevronRight size={18} color={palette.text} />
                  </Pressable>
                </View>
              </View>

              <ScrollView style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
                {holidays.map(h => (
                  <Pressable
                    key={h.name}
                    onPress={() => onOpenHoliday(h.name)}
                    style={({ pressed }) => [
                      styles.row,
                      { backgroundColor: pressed ? palette.border : palette.primarySoft, borderColor: palette.borderStrong },
                    ]}
                  >
                    <Sparkles size={16} color={palette.primary} />
                    <AppText variant="bodyStrong" color={palette.primary} numberOfLines={1} style={styles.flex}>
                      {h.name}
                    </AppText>
                    <ChevronRight size={16} color={palette.primary} />
                  </Pressable>
                ))}

                {events.map(e => {
                  const st = eventTypeStyles[e.type];
                  return (
                    <Pressable
                      key={e.eventId}
                      onPress={() => onOpenEvent(e)}
                      style={({ pressed }) => [
                        styles.row,
                        { backgroundColor: pressed ? palette.border : palette.surfaceSunken, borderColor: palette.border },
                      ]}
                    >
                      <View style={[styles.typeBar, { backgroundColor: st.color }]} />
                      <View style={styles.flex}>
                        <AppText variant="bodyStrong" color={palette.text} numberOfLines={1}>
                          {e.title}
                        </AppText>
                        <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                          {st.label}
                          {e.startTime ? ` · ${e.startTime.slice(0, 5)}` : ''}
                          {e.location ? ` · ${e.location}` : ''}
                        </AppText>
                      </View>
                      <ChevronRight size={16} color={palette.textSecondary} />
                    </Pressable>
                  );
                })}

                {empty ? (
                  <View style={[styles.emptyBox, { borderColor: palette.border }]}>
                    <AppText variant="caption" color={palette.textSecondary} align="center">
                      Ngày này chưa có sự kiện nào.
                    </AppText>
                  </View>
                ) : null}
              </ScrollView>
            </Animated.View>
          </GestureDetector>

          <Pressable
            onPress={onAdd}
            style={({ pressed }) => [styles.addBtn, { backgroundColor: palette.primary }, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <CalendarPlus size={19} color={palette.textOnPrimary} />
            <AppText style={[styles.addText, { color: palette.textOnPrimary }]}>Thêm sự kiện cho ngày này</AppText>
          </Pressable>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.xl + 6,
    borderTopRightRadius: radius.xl + 6,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  grabZone: { alignItems: 'center', paddingTop: 10, paddingBottom: 4, marginHorizontal: -spacing.lg },
  handle: { width: 40, height: 4, borderRadius: 2, opacity: 0.7 },
  body: { gap: spacing.md, flexShrink: 1 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dayBlock: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36 },
  weekdayRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  weekday: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 24, flexShrink: 1 },
  relChip: { borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  relText: { fontFamily: fonts.sansSemiBold, fontSize: 11 },
  stepCol: { flexDirection: 'row', gap: 6 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { flexGrow: 0 },
  listContent: { gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  typeBar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  emptyBox: { borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.md, paddingVertical: 18 },
  addBtn: {
    height: 50,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addText: { fontFamily: fonts.sansSemiBold, fontSize: 15 },
  pressed: { opacity: 0.85 },
});
