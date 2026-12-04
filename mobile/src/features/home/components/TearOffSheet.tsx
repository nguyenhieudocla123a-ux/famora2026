import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Vibration, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Lock, RotateCcw } from 'lucide-react-native';
import { AppText } from '../../../shared/ui';
import { eventTypeStyles, fonts, moods, moodOf, radius, spacing, usePreferences } from '../../../shared/theme';
import type { DayMood } from '../../../shared/theme';
import { EventOccurrence, IsoDate, LunarDate } from '../../../shared/types/domain';
import { addDays, parseIso, weekdayMon0, weekdayName } from '../../../shared/utils/date';
import { canChiDay, canChiMonth, canChiYear } from '../../../shared/utils/canChi';
import { playSound, SoundName } from '../../../shared/sound/soundEngine';

const PAPER = require('../../../assets/textures/do-paper.jpg');
const MONTH_NAMES = ['Giêng', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Mười một', 'Chạp'];

/** A short family line printed at the foot of each sheet (tục ngữ, ca dao and plain wishes). */
const PROVERBS: Record<DayMood, string[]> = {
  ordinary: ['Gia đình là nơi để trở về', 'Anh em như thể tay chân', 'Một con ngựa đau, cả tàu bỏ cỏ', 'Lá lành đùm lá rách', 'Gia hòa vạn sự hưng', 'Uống nước nhớ nguồn'],
  birthday: ['Chúc mừng sinh nhật, cả nhà thương!', 'Tuổi mới bình an, vạn sự như ý'],
  wedding: ['Thuận vợ thuận chồng, tát biển Đông cũng cạn'],
  holiday: ['Cả nhà sum vầy là vui nhất', 'Gia hòa vạn sự hưng'],
  memorial: ['Cây có cội, nước có nguồn', 'Uống nước nhớ nguồn'],
};

const SOUND_OF: Record<string, SoundName> = { mo: 'mo', chime: 'chime', bell: 'chuong' };

export interface SheetEvent extends EventOccurrence {
  isPersonal?: boolean;
  targetFamilyId?: string;
}

export interface SheetDay {
  date: IsoDate;
  lunar: LunarDate | null;
  events: SheetEvent[];
}

interface Props {
  startDate: IsoDate;
  getDay: (date: IsoDate) => SheetDay;
  /** Called with the date that is now on top, after a tear or reset. */
  onChange?: (date: IsoDate) => void;
  /** Optional handler when tapping the day's event pill. */
  onEventPress?: (event: SheetEvent) => void;
}

const TEAR_UP = -90;
const TEAR_DOWN = 150;
/** The sheet only comes loose after a short hold, so scrolling the page never tears it by accident. */
export const TEAR_HOLD_MS = 350;

/**
 * Tờ lịch bóc — Modern Heritage tear-off calendar.
 * Each day sheet is keyed by its offset so tearing unmounts the old sheet while the already-rendered
 * next sheet stays in place at (0, 0) with zero flicker.
 */
export function TearOffSheet({ startDate, getDay, onChange, onEventPress }: Props) {
  const { palette } = usePreferences();
  const [offset, setOffset] = useState(0);
  const dragProgress = useSharedValue(0);

  const advance = useCallback(() => {
    setOffset(prev => prev + 1);
  }, []);

  const resetToday = useCallback(() => {
    setOffset(0);
  }, []);

  useLayoutEffect(() => {
    dragProgress.value = 0;
  }, [offset, dragProgress]);

  useEffect(() => {
    onChange?.(addDays(startDate, offset));
  }, [offset, onChange, startDate]);

  // Render back-to-front: next sheet (offset + 1) underneath, current sheet (offset) on top.
  const indices = [offset + 1, offset];

  return (
    <View style={styles.wrap}>
      <View style={[styles.edge, styles.edge3, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]} />
      <View style={[styles.edge, styles.edge2, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]} />
      <View style={[styles.edge, styles.edge1, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]} />
      {indices.map(idx => {
        const isTop = idx === offset;
        const day = getDay(addDays(startDate, idx));
        return (
          <SheetCard
            key={idx}
            day={day}
            isTop={isTop}
            showReset={isTop && offset !== 0}
            dragProgress={dragProgress}
            onAdvance={advance}
            onReset={resetToday}
            onEventPress={onEventPress}
          />
        );
      })}
    </View>
  );
}

interface SheetCardProps {
  day: SheetDay;
  isTop: boolean;
  showReset: boolean;
  dragProgress: SharedValue<number>;
  onAdvance: () => void;
  onReset: () => void;
  onEventPress?: (event: SheetEvent) => void;
}

function SheetCard({ day, isTop, showReset, dragProgress, onAdvance, onReset, onEventPress }: SheetCardProps) {
  const reduced = useReducedMotion();
  const isTopSV = useSharedValue(isTop);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const lift = useSharedValue(0);
  const gone = useSharedValue(0);

  useEffect(() => {
    isTopSV.value = isTop;
  }, [isTop, isTopSV]);

  const mood = moodOf(day.events.map(e => e.type));
  const tearSound = useCallback(() => playSound('tear', 0.9), []);
  const tapSound = useCallback(() => playSound(SOUND_OF[moods[mood].sound], 0.7), [mood]);

  const grip = useCallback(() => Vibration.vibrate(18), []);

  const pan = Gesture.Pan()
    .enabled(isTop)
    .activateAfterLongPress(TEAR_HOLD_MS)
    .onStart(() => {
      // held long enough: the sheet lifts in the hand, a small buzz says "now you can tear"
      runOnJS(grip)();
      lift.value = withTiming(1, { duration: reduced ? 1 : 140 });
    })
    .onUpdate(e => {
      tx.value = e.translationX;
      ty.value = e.translationY;
      dragProgress.value = Math.min(1, Math.hypot(e.translationX, e.translationY) / 180);
    })
    .onEnd(e => {
      lift.value = withSpring(0, { damping: 12, stiffness: 180 });
      const up = e.translationY < TEAR_UP || e.velocityY < -900;
      const down = e.translationY > TEAR_DOWN || e.velocityY > 1200;
      if (up || down) {
        runOnJS(tearSound)();
        const duration = reduced ? 1 : 380;
        dragProgress.value = withTiming(1, { duration });
        tx.value = withTiming(tx.value + (e.translationX >= 0 ? 150 : -150), { duration });
        ty.value = withTiming(up ? -600 : 600, { duration, easing: Easing.in(Easing.quad) });
        gone.value = withTiming(1, { duration }, done => {
          if (done) {
            runOnJS(onAdvance)();
          }
        });
      } else {
        dragProgress.value = withSpring(0, { damping: 14, stiffness: 180 });
        tx.value = withSpring(0, { damping: 14, stiffness: 180 });
        ty.value = withSpring(0, { damping: 14, stiffness: 180 });
      }
    });

  const tap = Gesture.Tap()
    .enabled(isTop)
    .onEnd(() => {
      runOnJS(tapSound)();
      if (!reduced) {
        lift.value = withSequence(withTiming(1, { duration: 120 }), withSpring(0, { damping: 8, stiffness: 160 }));
      }
    });

  const cardStyle = useAnimatedStyle(() => {
    if (!isTopSV.value) {
      return {
        opacity: interpolate(dragProgress.value, [0, 1], [0.9, 1], Extrapolation.CLAMP),
        transform: [{ scale: interpolate(dragProgress.value, [0, 1], [0.97, 1], Extrapolation.CLAMP) }],
      };
    }
    return {
      opacity: interpolate(gone.value, [0, 0.72, 1], [1, 1, 0]),
      transform: [
        { perspective: 1000 },
        { translateX: tx.value },
        { translateY: ty.value - lift.value * 8 },
        { rotateX: `${interpolate(ty.value, [-240, 0, 240], [10, 0, -6], Extrapolation.CLAMP)}deg` },
        {
          rotate: `${interpolate(tx.value, [-220, 220], [-12, 12]) + interpolate(ty.value, [-300, 0, 300], [-8, 0, 5])}deg`,
        },
        { scale: 1 + lift.value * 0.015 },
      ],
    };
  });

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <Animated.View
        style={[isTop ? styles.top : StyleSheet.absoluteFill, cardStyle]}
        pointerEvents={isTop ? 'auto' : 'none'}
        accessible={isTop}
        importantForAccessibility={isTop ? 'yes' : 'no-hide-descendants'}
        accessibilityRole={isTop ? 'adjustable' : undefined}
        accessibilityLabel={isTop ? sheetLabel(day) : undefined}
        accessibilityHint={isTop ? 'Giữ một chút rồi vuốt lên để xé sang ngày mai' : undefined}
        accessibilityActions={isTop ? [{ name: 'increment', label: 'Xé sang ngày mai' }] : undefined}
        onAccessibilityAction={
          isTop
            ? () => {
                tearSound();
                onAdvance();
              }
            : undefined
        }
      >
        <Sheet day={day} showReset={showReset} onReset={onReset} onEventPress={onEventPress} />
      </Animated.View>
    </GestureDetector>
  );
}

function sheetLabel(day: SheetDay) {
  const { d, m, y } = parseIso(day.date);
  const lunar = day.lunar ? `, âm lịch ${day.lunar.day} tháng ${MONTH_NAMES[day.lunar.month - 1]}` : '';
  const ev = day.events.length ? `, ${day.events.map(e => e.title).join(', ')}` : '';
  return `${weekdayName(day.date)}, ${d} tháng ${m} năm ${y}${lunar}${ev}`;
}

function specialTag(lunar: LunarDate | null, isSunday: boolean): string | null {
  if (lunar?.day === 1) {
    return 'Mùng 1';
  }
  if (lunar?.day === 15) {
    return 'Ngày Rằm';
  }
  if (isSunday) {
    return 'Cuối tuần';
  }
  return null;
}

/** One printed sheet. */
function Sheet({
  day,
  showReset,
  onReset,
  onEventPress,
}: {
  day: SheetDay;
  showReset: boolean;
  onReset?: () => void;
  onEventPress?: (event: SheetEvent) => void;
}) {
  const { palette, themeMode } = usePreferences();
  const { d, m, y } = parseIso(day.date);
  const mood = moodOf(day.events.map(e => e.type));
  const style = moods[mood];
  const bindingBg = themeMode === 'light' && mood === 'ordinary' ? palette.primary : style.binding;
  const bindingFg = themeMode === 'light' && mood === 'ordinary' ? palette.textOnPrimary : style.onBinding;
  const isSunday = weekdayMon0(day.date) === 6;
  const red = isSunday || mood === 'holiday';
  const proverbs = PROVERBS[mood];
  const proverb = proverbs[(d + m) % proverbs.length];
  const main = day.events[0];
  const extraCount = Math.max(0, day.events.length - 1);
  const tag = specialTag(day.lunar, isSunday);

  return (
    <View
      style={[
        styles.sheet,
        { backgroundColor: palette.surface, borderColor: palette.border, shadowColor: palette.shadow },
      ]}
    >
      <View style={[styles.binding, { backgroundColor: bindingBg }]}>
        <AppText style={[styles.bindingText, { color: bindingFg }]}>
          Tháng {m} · {y}
        </AppText>
        {showReset && onReset ? (
          <Pressable
            onPress={onReset}
            hitSlop={8}
            style={({ pressed }) => [styles.resetBtn, pressed && styles.resetPressed]}
            accessibilityRole="button"
            accessibilityLabel="Quay lại hôm nay"
          >
            <RotateCcw size={12} color={bindingFg} />
            <AppText style={[styles.resetText, { color: bindingFg }]}>Hôm nay</AppText>
          </Pressable>
        ) : (
          <View style={[styles.goldDot, { backgroundColor: palette.goldBright }]} />
        )}
      </View>
      <View style={[styles.stitchLine, { backgroundColor: palette.gold }]} />
      <View style={[styles.paper, { backgroundColor: palette.surface }]}>
        <Image
          source={PAPER}
          resizeMode="repeat"
          style={[StyleSheet.absoluteFill, styles.paperTexture]}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <View style={styles.weekdayRow}>
          <AppText style={[styles.weekday, { color: red ? palette.inkRed : palette.ink }]}>{weekdayName(day.date)}</AppText>
          {tag && (
            <View style={[styles.tagPill, { backgroundColor: red ? palette.primarySoft : palette.goldSoft }]}>
              <AppText style={[styles.tagText, { color: red ? palette.primaryDeep : palette.goldText }]}>{tag}</AppText>
            </View>
          )}
        </View>
        <AppText style={[styles.day, { color: red ? palette.inkRed : palette.ink }]} maxFontSizeMultiplier={1}>
          {d}
        </AppText>
        {main ? (
          <Pressable
            onPress={() => onEventPress?.(main)}
            disabled={!onEventPress}
            style={[styles.eventPill, { backgroundColor: eventTypeStyles[main.type].soft }]}
          >
            {main.isPersonal && <Lock size={12} color={eventTypeStyles[main.type].color} />}
            <AppText
              variant="label"
              color={eventTypeStyles[main.type].color}
              numberOfLines={1}
              style={styles.eventPillText}
            >
              {main.isPersonal ? 'Cá nhân · ' : style.label ? `${style.label} · ` : ''}
              {main.title}
              {extraCount > 0 ? ` (+${extraCount})` : ''}
            </AppText>
          </Pressable>
        ) : (
          <View style={styles.eventSpacer} />
        )}
        <View style={[styles.lunarCard, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
          <View style={styles.lunarCol}>
            <AppText style={[styles.k, { color: palette.accentText }]}>Âm lịch</AppText>
            <AppText style={[styles.lunarDay, { color: palette.primaryDeep }]}>{day.lunar ? day.lunar.day : '–'}</AppText>
            <AppText style={[styles.s, { color: palette.textSecondary }]}>
              {day.lunar ? `tháng ${MONTH_NAMES[day.lunar.month - 1]}${day.lunar.leap ? ' nhuận' : ''}` : ''}
            </AppText>
          </View>
          <View style={[styles.rule, { backgroundColor: palette.border }]} />
          <View style={styles.canChiCol}>
            <AppText style={[styles.canChi, { color: palette.text }]}>Ngày {canChiDay(day.date)}</AppText>
            {day.lunar && (
              <>
                <AppText style={[styles.canChi, { color: palette.text }]}>Tháng {canChiMonth(day.lunar.month, day.lunar.year)}</AppText>
                <AppText style={[styles.canChi, { color: palette.text }]}>Năm {canChiYear(day.lunar.year)}</AppText>
              </>
            )}
          </View>
        </View>
        <AppText style={[styles.proverb, { color: palette.textSecondary }]}>“{proverb}”</AppText>
      </View>
    </View>
  );
}

const SHEET_RADIUS = 18;

const styles = StyleSheet.create({
  wrap: { minHeight: 432 },
  edge: {
    position: 'absolute',
    left: 6,
    right: 6,
    top: 10,
    bottom: 0,
    borderRadius: SHEET_RADIUS,
    backgroundColor: '#241216',
    borderWidth: 1,
    borderColor: '#45262C',
  },
  edge1: { bottom: -4 },
  edge2: { bottom: -8, left: 10, right: 10 },
  edge3: { bottom: -12, left: 14, right: 14, backgroundColor: '#1E0E12' },
  top: { flex: 1 },
  sheet: {
    flex: 1,
    borderRadius: SHEET_RADIUS,
    overflow: 'hidden',
    borderWidth: 1,
    elevation: 6,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  binding: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    height: 46,
  },
  bindingText: { fontFamily: fonts.sansSemiBold, fontSize: 14, letterSpacing: 2, textTransform: 'uppercase' },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  resetPressed: { opacity: 0.75 },
  resetText: { fontFamily: fonts.sansSemiBold, fontSize: 12 },
  goldDot: { width: 8, height: 8, borderRadius: 4, opacity: 0.9 },
  stitchLine: { height: 2, opacity: 0.65 },
  paper: {
    flex: 1,
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  paperTexture: { opacity: 0.08 },
  weekdayRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  weekday: { fontFamily: fonts.sansSemiBold, fontSize: 16, letterSpacing: 4, textTransform: 'uppercase' },
  tagPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  tagText: { fontFamily: fonts.sansSemiBold, fontSize: 11 },
  day: { fontFamily: fonts.display, fontSize: 104, lineHeight: 114, letterSpacing: -2, includeFontPadding: false, marginTop: 2 },
  eventPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
    maxWidth: '100%',
    marginTop: 2,
  },
  eventPillText: { flexShrink: 1 },
  eventSpacer: { height: 28 },
  lunarCard: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  lunarCol: { flex: 1, alignItems: 'center' },
  canChiCol: { flex: 1.35, paddingLeft: spacing.md },
  rule: { width: 1, alignSelf: 'stretch' },
  k: { fontFamily: fonts.sansMedium, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase' },
  lunarDay: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38 },
  s: { fontFamily: fonts.sans, fontSize: 13 },
  canChi: { fontFamily: fonts.sansMedium, fontSize: 14, lineHeight: 22 },
  proverb: {
    fontFamily: fonts.heading,
    fontSize: 15,
    lineHeight: 22,
    marginTop: spacing.md,
    textAlign: 'center',
  },
});
