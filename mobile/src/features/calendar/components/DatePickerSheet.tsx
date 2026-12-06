import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../../shared/ui';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import { IsoDate } from '../../../shared/types/domain';
import { canChiYear } from '../../../shared/utils/canChi';
import { daysInMonth, parseIso, toIso, weekdayName } from '../../../shared/utils/date';

const ITEM_H = 44;
const VISIBLE = 5;
const MIN_YEAR = 1901;
const MAX_YEAR = 2099;
const SHEET_TRAVEL = 520;

interface Props {
  visible: boolean;
  value: IsoDate;
  today: IsoDate;
  onClose: () => void;
  onConfirm: (date: IsoDate) => void;
}

/** Bottom sheet with three snapping wheels (Ngày | Tháng | Năm) to jump anywhere in 1901–2099. */
export function DatePickerSheet({ visible, value, today, onClose, onConfirm }: Props) {
  const { palette } = usePreferences();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [draft, setDraft] = useState(() => parseIso(value));
  // bumps whenever the wheels must jump to `draft` from outside (open, "Hôm nay")
  const [syncKey, setSyncKey] = useState(0);

  const travel = useSharedValue(SHEET_TRAVEL);

  useEffect(() => {
    if (visible) {
      setDraft(parseIso(value));
      setSyncKey(k => k + 1);
      setMounted(true);
      travel.value = SHEET_TRAVEL;
      travel.value = withTiming(0, { duration: reduced ? 160 : 340, easing: Easing.out(Easing.cubic) });
    } else if (mounted) {
      travel.value = withTiming(SHEET_TRAVEL, { duration: 240, easing: Easing.in(Easing.cubic) }, done => {
        if (done) {
          runOnJS(setMounted)(false);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: travel.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: 1 - travel.value / SHEET_TRAVEL }));

  const maxDay = daysInMonth(draft.y, draft.m);
  const days = useMemo(() => Array.from({ length: maxDay }, (_, i) => String(i + 1)), [maxDay]);
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => `Tháng ${i + 1}`), []);
  const years = useMemo(
    () => Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => String(MIN_YEAR + i)),
    [],
  );

  const safeDay = Math.min(draft.d, maxDay);
  const draftIso = toIso({ y: draft.y, m: draft.m, d: safeDay });

  const pick = (part: 'd' | 'm' | 'y', index: number) => {
    setDraft(prev => {
      const next = { ...prev };
      if (part === 'd') next.d = index + 1;
      if (part === 'm') next.m = index + 1;
      if (part === 'y') next.y = MIN_YEAR + index;
      return next;
    });
  };

  const jumpToday = () => {
    playSound('tap');
    setDraft(parseIso(today));
    setSyncKey(k => k + 1);
  };

  if (!mounted) {
    return null;
  }

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Đóng bảng chọn ngày" />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheet,
          { backgroundColor: palette.surface, borderColor: palette.border, paddingBottom: insets.bottom + spacing.md },
          sheetStyle,
        ]}
      >
        <View style={[styles.handle, { backgroundColor: palette.borderStrong }]} />

        <View style={styles.headRow}>
          <View style={styles.flex}>
            <AppText style={[styles.headTitle, { color: palette.text }]}>Chọn ngày</AppText>
            <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
              {weekdayName(draftIso)}, {safeDay}/{draft.m}/{draft.y} · năm {canChiYear(draft.y)}
            </AppText>
          </View>
          <Pressable
            onPress={jumpToday}
            style={[styles.todayChip, { borderColor: palette.primary, backgroundColor: palette.primarySoft }]}
            accessibilityRole="button"
          >
            <AppText style={[styles.todayText, { color: palette.primary }]}>Hôm nay</AppText>
          </Pressable>
        </View>

        <View style={styles.wheels}>
          <View
            pointerEvents="none"
            style={[
              styles.band,
              { top: ITEM_H * Math.floor(VISIBLE / 2), backgroundColor: palette.primarySoft, borderColor: palette.borderStrong },
            ]}
          />
          <Wheel key={`d${syncKey}`} items={days} index={safeDay - 1} onChange={i => pick('d', i)} flex={0.8} label="Ngày" />
          <Wheel key={`m${syncKey}`} items={months} index={draft.m - 1} onChange={i => pick('m', i)} flex={1.3} label="Tháng" />
          <Wheel key={`y${syncKey}`} items={years} index={draft.y - MIN_YEAR} onChange={i => pick('y', i)} flex={1} label="Năm" />
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={onClose}
            style={[styles.btn, { borderColor: palette.border, backgroundColor: palette.surfaceSunken }]}
            accessibilityRole="button"
          >
            <AppText style={[styles.btnText, { color: palette.textSecondary }]}>Huỷ</AppText>
          </Pressable>
          <Pressable
            onPress={() => {
              playSound('tap');
              onConfirm(draftIso);
            }}
            style={[styles.btn, styles.btnPrimary, { backgroundColor: palette.primary, borderColor: palette.primary }]}
            accessibilityRole="button"
          >
            <AppText style={[styles.btnText, { color: palette.textOnPrimary }]}>Xem ngày này</AppText>
          </Pressable>
        </View>
      </Animated.View>
    </Modal>
  );
}

interface WheelProps {
  items: string[];
  index: number;
  onChange: (index: number) => void;
  flex: number;
  label: string;
}

/** One snapping column; the centre row is the value. */
function Wheel({ items, index, onChange, flex, label }: WheelProps) {
  const { palette } = usePreferences();
  const ref = useRef<ScrollViewInstance>(null);
  const [live, setLive] = useState(index);
  const lastReported = useRef(index);
  const pad = ITEM_H * Math.floor(VISIBLE / 2);

  // the day column can shrink (31 → 28): keep the value inside it
  useEffect(() => {
    if (index !== lastReported.current) {
      lastReported.current = index;
      setLive(index);
      ref.current?.scrollTo({ y: index * ITEM_H, animated: true });
    }
  }, [index]);

  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.max(0, Math.min(items.length - 1, Math.round(e.nativeEvent.contentOffset.y / ITEM_H)));
    if (i !== lastReported.current) {
      lastReported.current = i;
      playSound('tap', 0.35);
      onChange(i);
    }
  };

  return (
    <View style={[styles.wheel, { flex }]} accessibilityLabel={`${label}: ${items[live]}`}>
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        nestedScrollEnabled
        contentContainerStyle={{ paddingVertical: pad }}
        onLayout={() => ref.current?.scrollTo({ y: index * ITEM_H, animated: false })}
        scrollEventThrottle={16}
        onScroll={e => {
          const i = Math.round(e.nativeEvent.contentOffset.y / ITEM_H);
          if (i !== live && i >= 0 && i < items.length) setLive(i);
        }}
        onMomentumScrollEnd={settle}
        onScrollEndDrag={e => {
          // Android fires no momentum event for a slow release
          if (Math.abs(e.nativeEvent.velocity?.y ?? 0) < 0.05) settle(e);
        }}
      >
        {items.map((it, i) => {
          const dist = Math.abs(i - live);
          return (
            <Pressable
              key={it}
              style={styles.item}
              onPress={() => ref.current?.scrollTo({ y: i * ITEM_H, animated: true })}
            >
              <AppText
                style={[
                  styles.itemText,
                  dist === 0 && styles.itemTextActive,
                  { color: dist === 0 ? palette.primary : palette.textSecondary, opacity: dist === 0 ? 1 : dist === 1 ? 0.7 : 0.35 },
                ]}
                maxFontSizeMultiplier={1.1}
              >
                {it}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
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
    paddingTop: 10,
    gap: spacing.md,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, opacity: 0.7 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
  todayChip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 7 },
  todayText: { fontFamily: fonts.sansSemiBold, fontSize: 13 },
  wheels: { flexDirection: 'row', height: ITEM_H * VISIBLE, gap: 4 },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ITEM_H,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  wheel: { height: ITEM_H * VISIBLE },
  item: { height: ITEM_H, alignItems: 'center', justifyContent: 'center' },
  itemText: { fontFamily: fonts.sansMedium, fontSize: 16 },
  itemTextActive: { fontFamily: fonts.heading, fontSize: 19 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimary: { flex: 1.6 },
  btnText: { fontFamily: fonts.sansSemiBold, fontSize: 15 },
});
