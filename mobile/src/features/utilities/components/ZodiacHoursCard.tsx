import React, { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Clock3, Sparkles, Star } from 'lucide-react-native';
import { AppText, Card } from '../../../shared/ui';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { IsoDate, LunarDate } from '../../../shared/types/domain';
import { auspiciousHours, canChiDay, canChiMonth, canChiYear, type ZodiacHour } from '../../../shared/utils/canChi';
import { addDays, formatLongDate } from '../../../shared/utils/date';
import { lunarMonthName } from '../../../shared/utils/lunarFormat';
import { ZODIAC_ICONS } from '../data/zodiacIcons';

const VN_OFFSET_MS = 7 * 3600 * 1000;

/** Vietnam wall clock: hour and minutes since midnight. */
function vnClock(now: number) {
  const d = new Date(now + VN_OFFSET_MS);
  const h = d.getUTCHours();
  return { h, min: h * 60 + d.getUTCMinutes() };
}

/** Canh index for an hour of the day: Tý (23–1) = 0 … Hợi (21–23) = 11. */
function canhIndex(h: number) {
  return Math.floor(((h + 1) % 24) / 2);
}

/** "2 giờ 15 phút", "40 phút" */
function formatSpan(minutes: number) {
  const m = Math.max(1, Math.round(minutes));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r} phút`;
  return r === 0 ? `${h} giờ` : `${h} giờ ${r} phút`;
}

interface Upcoming {
  hour: ZodiacHour;
  inMinutes: number;
  tomorrow: boolean;
}

/** The current canh and the next auspicious one, crossing into tomorrow's table when needed. */
function useHourState(today: IsoDate, hours: ZodiacHour[], tomorrowHours: ZodiacHour[]) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  return useMemo(() => {
    const { h, min } = vnClock(now);
    const idx = canhIndex(h);
    // from 23:00 the Tý hour already belongs to tomorrow's day-chi
    const lateNight = h === 23;
    const current = lateNight ? tomorrowHours[0] : hours[idx];
    const endMin = lateNight ? 25 * 60 : idx === 0 ? 60 : (2 * idx + 1) * 60;

    const startOfToday = (i: number) => (i === 0 ? -60 : (2 * i - 1) * 60);
    const startOfTomorrow = (i: number) => (i === 0 ? 23 * 60 : 24 * 60 + (2 * i - 1) * 60);

    let next: Upcoming | null = null;
    if (!lateNight) {
      for (let i = idx + 1; i < 12 && !next; i++) {
        if (hours[i].auspicious) next = { hour: hours[i], inMinutes: startOfToday(i) - min, tomorrow: false };
      }
    }
    for (let i = lateNight ? 1 : 0; i < 12 && !next; i++) {
      if (tomorrowHours[i].auspicious) {
        next = { hour: tomorrowHours[i], inMinutes: startOfTomorrow(i) - min, tomorrow: i !== 0 };
      }
    }
    return { idx: lateNight ? -1 : idx, current, leftInCurrent: endMin - min, next };
    // `today` changes the tables; listed so a new day recomputes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, hours, tomorrowHours, today]);
}

/**
 * "Hôm nay" almanac card + Giờ Hoàng Đạo: the next good hour with a countdown on top,
 * all 12 canh in a 3 × 4 grid below (gold = auspicious, outlined = now).
 */
export function ZodiacHoursCard({ today, lunar }: { today: IsoDate; lunar: LunarDate | null }) {
  const { palette } = usePreferences();
  const hours = useMemo(() => auspiciousHours(today), [today]);
  const tomorrowHours = useMemo(() => auspiciousHours(addDays(today, 1)), [today]);
  const { idx, current, leftInCurrent, next } = useHourState(today, hours, tomorrowHours);
  const goodCount = hours.filter(x => x.auspicious).length;

  return (
    <View style={styles.stack}>
      {/* Hôm nay */}
      <Card style={{ ...styles.todayCard, borderColor: palette.borderStrong }}>
        <View style={[styles.lunarBlock, { backgroundColor: palette.primarySoft, borderColor: palette.borderStrong }]}>
          <AppText style={[styles.lunarDay, { color: palette.primary }]}>{lunar ? lunar.day : '–'}</AppText>
          <AppText style={[styles.lunarTag, { color: palette.primary }]}>ÂM LỊCH</AppText>
        </View>
        <View style={styles.flex}>
          <AppText style={[styles.eyebrow, { color: palette.primary }]}>HÔM NAY</AppText>
          <AppText variant="title" numberOfLines={1}>
            {lunar ? lunarMonthName(lunar.month, lunar.leap) : 'Đang đồng bộ...'}
          </AppText>
          <AppText variant="caption" color={palette.goldText} numberOfLines={2}>
            Ngày {canChiDay(today)}
            {lunar ? ` · Tháng ${canChiMonth(lunar.month, lunar.year)} · Năm ${canChiYear(lunar.year)}` : ''}
          </AppText>
          <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
            {formatLongDate(today)}
          </AppText>
        </View>
      </Card>

      {/* Giờ Hoàng Đạo */}
      <Card style={{ ...styles.hoursCard, borderColor: palette.borderStrong }}>
        <View style={styles.headRow}>
          <View style={styles.flex}>
            <AppText style={[styles.eyebrow, { color: palette.primary }]}>GIỜ HOÀNG ĐẠO</AppText>
            <AppText variant="caption" color={palette.textSecondary}>
              {goodCount} giờ tốt trong ngày hôm nay
            </AppText>
          </View>
          <Clock3 size={20} color={palette.primary} />
        </View>

        {/* now / next */}
        {current.auspicious ? (
          <View style={[styles.spotlight, styles.spotlightSoft, { backgroundColor: palette.primarySoft, borderColor: palette.border }]}>
            <View style={styles.spotRow}>
              <Sparkles size={15} color={palette.primary} />
              <AppText style={[styles.spotEyebrow, { color: palette.primary }]}>ĐANG LÀ GIỜ TỐT</AppText>
            </View>
            <AppText style={[styles.spotTitle, { color: palette.text }]}>
              Giờ {current.chi} · {current.range}h
            </AppText>
            <AppText style={[styles.spotSub, { color: palette.textSecondary }]}>
              Còn {formatSpan(leftInCurrent)} nữa
              {next ? ` · tiếp theo Giờ ${next.hour.chi}${next.tomorrow ? ' (ngày mai)' : ''}` : ''}
            </AppText>
          </View>
        ) : next ? (
          <View style={[styles.spotlight, styles.spotlightSoft, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
            <View style={styles.spotRow}>
              <Sparkles size={15} color={palette.primary} />
              <AppText style={[styles.spotEyebrow, { color: palette.primary }]}>GIỜ TỐT TIẾP THEO</AppText>
            </View>
            <AppText style={[styles.spotTitle, { color: palette.text }]}>
              Giờ {next.hour.chi} · {next.hour.range}h{next.tomorrow ? ' · ngày mai' : ''}
            </AppText>
            <AppText style={[styles.spotSub, { color: palette.textSecondary }]}>
              Còn {formatSpan(next.inMinutes)} · bây giờ là Giờ {current.chi} (giờ thường)
            </AppText>
          </View>
        ) : null}

        {/* 3 × 4 grid */}
        <View style={styles.grid}>
          {hours.map((item, i) => {
            const isNow = i === idx;
            const icon = ZODIAC_ICONS[item.chi];
            return (
              <View
                key={item.chi}
                style={[
                  styles.cell,
                  item.auspicious
                    ? { backgroundColor: palette.primarySoft, borderColor: palette.gold, borderWidth: 1.25 }
                    : [styles.cellPlain, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }],
                  isNow && [styles.cellNow, { borderColor: palette.primary }],
                ]}
                accessibilityLabel={`Giờ ${item.chi}, ${item.range} giờ, ${item.auspicious ? 'giờ hoàng đạo' : 'giờ thường'}${isNow ? ', hiện tại' : ''}`}
              >
                {isNow ? (
                  <View style={[styles.nowTag, { backgroundColor: palette.primary }]}>
                    <AppText style={[styles.nowText, { color: palette.textOnPrimary }]}>BÂY GIỜ</AppText>
                  </View>
                ) : null}
                {item.auspicious ? (
                  <View style={[styles.goodBadge, { backgroundColor: palette.surface, borderColor: palette.gold }]}>
                    <Star size={11} color={palette.primary} fill={palette.primary} />
                  </View>
                ) : null}
                {icon ? (
                  <Image
                    source={icon}
                    style={[styles.icon, !item.auspicious && styles.iconDim]}
                    resizeMode="contain"
                  />
                ) : null}
                <AppText
                  style={[styles.chi, { color: item.auspicious ? palette.primary : palette.textSecondary }]}
                  maxFontSizeMultiplier={1.15}
                >
                  {item.chi}
                </AppText>
                <AppText
                  style={[styles.range, { color: item.auspicious ? palette.textSecondary : palette.placeholder }]}
                  maxFontSizeMultiplier={1.1}
                >
                  {item.range}h
                </AppText>
              </View>
            );
          })}
        </View>

        <View style={styles.legend}>
          <View style={[styles.legendChip, { backgroundColor: palette.primarySoft, borderColor: palette.gold }]}>
            <View style={[styles.legendIconWrap, { backgroundColor: palette.surface, borderColor: palette.gold }]}>
              <Star size={10} color={palette.primary} fill={palette.primary} />
            </View>
            <AppText style={[styles.legendText, { color: palette.goldBright }]}>Giờ hoàng đạo (Tốt)</AppText>
          </View>
          <View style={[styles.legendChip, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
            <View style={[styles.legendDot, { borderColor: palette.border, backgroundColor: palette.surface }]} />
            <AppText style={[styles.legendText, { color: palette.textSecondary }]}>Giờ thường</AppText>
          </View>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stack: { gap: spacing.md },
  todayCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  lunarBlock: {
    width: 74,
    height: 82,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lunarDay: { fontFamily: fonts.display, fontSize: 36, lineHeight: 42 },
  lunarTag: { fontFamily: fonts.sansSemiBold, fontSize: 9, letterSpacing: 1 },
  eyebrow: { fontFamily: fonts.sansSemiBold, fontSize: 11, letterSpacing: 1.1 },
  hoursCard: { gap: spacing.md },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  spotlight: { borderRadius: radius.lg, padding: spacing.md, gap: 3 },
  spotlightSoft: { borderWidth: 1 },
  cellNow: { borderWidth: 2 },
  spotRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  spotEyebrow: { fontFamily: fonts.sansSemiBold, fontSize: 11, letterSpacing: 1 },
  spotTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
  spotSub: { fontFamily: fonts.sansMedium, fontSize: 13, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  cell: {
    width: '31.5%',
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    paddingTop: 15,
    paddingBottom: 9,
    gap: 2,
  },
  nowTag: {
    position: 'absolute',
    top: -8,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.pill,
    zIndex: 1,
  },
  nowText: { fontFamily: fonts.sansSemiBold, fontSize: 9, letterSpacing: 0.5 },
  icon: { width: 30, height: 30, marginBottom: 2 },
  iconDim: { opacity: 0.72 },
  chi: { fontFamily: fonts.heading, fontSize: 15, lineHeight: 20 },
  range: { fontFamily: fonts.sansMedium, fontSize: 11, lineHeight: 14 },
  cellPlain: { backgroundColor: 'transparent' },
  goodBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 19,
    height: 19,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  legendIconWrap: {
    width: 17,
    height: 17,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 4,
    borderWidth: 1,
  },
  legendText: { fontFamily: fonts.sansSemiBold, fontSize: 12 },
});
