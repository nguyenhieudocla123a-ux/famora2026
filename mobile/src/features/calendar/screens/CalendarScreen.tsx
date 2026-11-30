import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  List,
  CalendarDays,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react-native';
import { AppText, Card, Divider, EmptyState, LoadingState } from '../../../shared/ui';
import { colors, fonts, moodOf, moods, radius, spacing, usePreferences } from '../../../shared/theme';
import { Candle, FallingHearts } from '../../../shared/ui/family/Ambient';
import { SkyBackground } from '../../../shared/ui/soft/SkyBackground';
import { PressScale } from '../../../shared/ui/soft/PressScale';
import { playSound } from '../../../shared/sound/soundEngine';
import { IsoDate } from '../../../shared/types/domain';
import { daysInMonth, formatDayMonth, formatLongDate, parseIso, toIso, todayVn } from '../../../shared/utils/date';
import { useSession } from '../../../app/session/SessionContext';
import type { TabScreenProps } from '../../../app/navigation/types';
import { canChiYear } from '../../../shared/utils/canChi';
import { formatLunar, lunarMonthName } from '../../../shared/utils/lunarFormat';
import { useGetMonthQuery, useGetOccurrencesQuery, useGetUpcomingQuery } from '../api/calendarApi';
import { CalendarMode, MonthGrid } from '../components/MonthGrid';
import { useGetMySettingsQuery } from '../../profile/api/profileApi';
import { EventRow } from '../components/EventRow';
import {
  findHolidayInfo,
  holidayImageSource,
  HOLIDAYS_CATALOG,
  resolveHolidayTiming,
} from '../../utilities/data/holidaysCatalog';

type CalendarView = 'MONTH' | 'UPCOMING' | 'HOLIDAYS';
type HolidayFilter = 'UPCOMING' | 'PAST' | 'ALL' | 'SOLAR' | 'LUNAR';

const monthIndex = (y: number, m: number) => y * 12 + (m - 1);

export function CalendarScreen({ navigation, route }: TabScreenProps<'Calendar'>) {
  const { activeFamily } = useSession();
  const { t, effectsEnabled, palette } = usePreferences();
  const insets = useSafeAreaInsets();
  const today = todayVn();
  const [selected, setSelected] = useState<IsoDate>(route.params?.date ?? today);
  const [cursor, setCursor] = useState(() => {
    const { y, m } = parseIso(route.params?.date ?? today);
    return { y, m };
  });
  const [mode, setMode] = useState<CalendarMode>('SOLAR');
  const [view, setView] = useState<CalendarView>(route.params?.tab ?? 'MONTH');
  const [expanded, setExpanded] = useState(false);
  const [holidayQuery, setHolidayQuery] = useState('');
  const [holidayFilter, setHolidayFilter] = useState<HolidayFilter>('UPCOMING');

  const preferredView = useGetMySettingsQuery().data?.calendarView;
  useEffect(() => {
    if (preferredView) {
      setMode(preferredView);
    }
  }, [preferredView]);

  useEffect(() => {
    if (route.params?.tab) {
      setView(route.params.tab);
    }
  }, [route.params?.tab]);

  const filteredHolidays = useMemo(() => {
    const q = holidayQuery.trim().toLowerCase();
    const withTiming = HOLIDAYS_CATALOG.map(item => ({
      item,
      timing: resolveHolidayTiming(item, today),
    })).filter(({ item, timing }) => {
      if (holidayFilter === 'SOLAR' && item.lunar) return false;
      if (holidayFilter === 'LUNAR' && !item.lunar) return false;
      if (holidayFilter === 'PAST' && timing.daysSincePast === undefined) return false;
      if (holidayFilter === 'UPCOMING' && timing.daysUntilNext === undefined) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.summary.toLowerCase().includes(q);
    });

    if (holidayFilter === 'PAST') {
      return withTiming.sort((a, b) => (a.timing.daysSincePast ?? 9999) - (b.timing.daysSincePast ?? 9999));
    }
    if (holidayFilter === 'UPCOMING' || holidayFilter === 'ALL') {
      return withTiming.sort((a, b) => (a.timing.daysUntilNext ?? 9999) - (b.timing.daysUntilNext ?? 9999));
    }
    return withTiming;
  }, [holidayFilter, holidayQuery, today]);

  useEffect(() => {
    const date = route.params?.date;
    if (date) {
      const { y, m } = parseIso(date);
      setSelected(date);
      setCursor({ y, m });
      setView('MONTH');
    }
  }, [route.params?.date]);

  const familyId = activeFamily?.id ?? '';
  const from = toIso({ y: cursor.y, m: cursor.m, d: 1 });
  const to = toIso({ y: cursor.y, m: cursor.m, d: daysInMonth(cursor.y, cursor.m) });
  const monthQuery = useGetMonthQuery({ year: cursor.y, month: cursor.m });
  const { data: monthEvents = [] } = useGetOccurrencesQuery({ familyId, from, to }, { skip: !familyId });
  const { data: upcomingEvents = [] } = useGetUpcomingQuery({ familyId, days: 90 }, { skip: !familyId });
  const dayEvents = useMemo(() => monthEvents.filter(e => e.date === selected), [monthEvents, selected]);
  const cells = monthQuery.data?.cells ?? [];

  const idx = monthIndex(cursor.y, cursor.m);
  const canPrev = idx > monthIndex(1901, 1);
  const canNext = idx < monthIndex(2099, 12);
  const shift = (delta: number) => {
    const n = idx + delta;
    const y = Math.floor(n / 12);
    const m = (n % 12) + 1;
    setCursor({ y, m });
    setSelected(toIso({ y, m, d: 1 }));
  };

  const selectedCell = cells.find(c => c.date === selected);
  const selectedLunar = selectedCell?.lunar ?? null;
  const selectedHolidays = selectedCell?.holidays ?? [];
  const selectedMood = moodOf(dayEvents.map(e => e.type));
  const mood = moods[selectedMood];

  const onSelectDay = (date: IsoDate) => {
    setSelected(date);
    const m = moodOf(monthEvents.filter(e => e.date === date).map(e => e.type));
    const cue = moods[m].sound;
    playSound(cue === 'bell' ? 'chuong' : cue, m === 'ordinary' ? 0.6 : 0.8);
  };

  const openEvent = (eventId: string, date: IsoDate) => navigation.navigate('EventDetail', { eventId, date });
  const createEvent = () => navigation.navigate('CreateEvent', { date: selected });
  const totalCount = dayEvents.length + selectedHolidays.length;

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <SkyBackground height={480 + insets.top} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.sm, paddingBottom: 110 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.flex}>
            <AppText style={styles.title} accessibilityRole="header">
              {t('calendarMonthTitle')} {cursor.m}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
              {cursor.y} · {canChiYear(cursor.y)}
            </AppText>
          </View>

          <View style={styles.glassPill}>
            <Pressable
              onPress={() => shift(-1)}
              disabled={!canPrev}
              style={styles.pillBtn}
              accessibilityLabel="Tháng trước"
            >
              <ChevronLeft size={18} color={canPrev ? colors.text : colors.placeholder} />
            </Pressable>
            <Pressable
              onPress={() => shift(1)}
              disabled={!canNext}
              style={styles.pillBtn}
              accessibilityLabel="Tháng sau"
            >
              <ChevronRight size={18} color={canNext ? colors.text : colors.placeholder} />
            </Pressable>
            <View style={styles.pillSep} />
            <Pressable
              onPress={() => setMode(m => (m === 'SOLAR' ? 'LUNAR' : 'SOLAR'))}
              style={styles.pillModeBtn}
              accessibilityLabel="Đổi dương lịch / âm lịch"
            >
              <AppText style={styles.pillModeText}>
                {mode === 'SOLAR' ? t('calendarSolar') : t('calendarLunar')}
              </AppText>
            </Pressable>
            <View style={styles.pillSep} />
            <Pressable
              onPress={() => setView(v => (v === 'MONTH' ? 'UPCOMING' : 'MONTH'))}
              style={styles.pillBtn}
              accessibilityLabel="Đổi chế độ xem"
            >
              {view === 'MONTH' ? (
                <List size={18} color={colors.text} />
              ) : (
                <CalendarDays size={18} color={colors.text} />
              )}
            </Pressable>
          </View>
        </View>

        <View style={[styles.viewBar, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
          {(
            [
              { key: 'MONTH', label: 'Lịch tháng' },
              { key: 'UPCOMING', label: 'Sắp tới' },
              { key: 'HOLIDAYS', label: 'Ngày lễ' },
            ] as const
          ).map(item => {
            const active = view === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  playSound('tap');
                  setView(item.key);
                }}
                style={[styles.viewBarBtn, active && { backgroundColor: palette.primary }]}
              >
                <AppText
                  style={[
                    styles.viewBarLabel,
                    { color: active ? palette.textOnPrimary : palette.textSecondary },
                  ]}
                >
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {view === 'MONTH' ? (
          <>
            {monthQuery.isLoading ? (
              <LoadingState />
            ) : (
              <MonthGrid
                cells={cells}
                today={today}
                selected={selected}
                mode={mode}
                events={monthEvents}
                onSelect={onSelectDay}
              />
            )}

            <View style={styles.summaryRow}>
              <Pressable
                onPress={() => setExpanded(e => !e)}
                style={styles.summaryBar}
                accessibilityRole="button"
                accessibilityLabel="Xem chi tiết ngày đã chọn"
              >
                <AppText style={styles.summaryDate} numberOfLines={1}>
                  {formatDayMonth(selected)}
                  {selectedLunar ? ` · ${selectedLunar.day}/${selectedLunar.month} âm` : ''}
                </AppText>
                <View style={styles.summaryRight}>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {totalCount} {t('calendarEventsCount')}
                  </AppText>
                  {expanded ? (
                    <ChevronDown size={18} color={colors.textSecondary} />
                  ) : (
                    <ChevronUp size={18} color={colors.textSecondary} />
                  )}
                </View>
              </Pressable>

              <PressScale
                onPress={createEvent}
                depth={0.9}
                accessibilityRole="button"
                accessibilityLabel={t('calendarCreateEvent')}
                style={styles.fab}
              >
                <Plus size={26} color={colors.text} strokeWidth={2.2} />
              </PressScale>
            </View>

            {expanded && (
              <View style={styles.dayCard}>
                <View style={[styles.dayTop, { backgroundColor: mood.band }]}>
                  {effectsEnabled && mood.effect === 'petals' && (
                    <FallingHearts color={mood.petal} height={86} count={5} />
                  )}
                  <View style={styles.flex}>
                    {mood.label && (
                      <View style={[styles.moodPill, { backgroundColor: mood.binding }]}>
                        <AppText style={[styles.moodText, { color: mood.onBinding }]}>{mood.label}</AppText>
                      </View>
                    )}
                    <AppText style={[styles.dayTitle, { color: mood.onBand }]} accessibilityRole="header">
                      {formatLongDate(selected)}
                    </AppText>
                    {selectedLunar && (
                      <AppText variant="caption" color={mood.onBandMuted}>
                        {formatLunar(selectedLunar)} · {lunarMonthName(selectedLunar.month, selectedLunar.leap)}{' '}
                        {canChiYear(selectedLunar.year)}
                      </AppText>
                    )}
                  </View>
                  {effectsEnabled && mood.effect === 'candle' && <Candle size={28} />}
                </View>

                <View style={styles.dayList}>
                  {selectedHolidays.map(h => {
                    const info = findHolidayInfo(h.name);
                    return (
                      <Pressable
                        key={h.name}
                        onPress={() => {
                          if (!info) return;
                          playSound('tap');
                          navigation.navigate('HolidayDetail', {
                            holidayKey: info.key,
                            solarDate: selected,
                            lunarLabel: selectedLunar
                              ? `${formatLunar(selectedLunar)}, ${canChiYear(selectedLunar.year)}`
                              : undefined,
                          });
                        }}
                        style={styles.holidayRow}
                      >
                        <View style={[styles.holidayDot, { backgroundColor: colors.primary }]} />
                        <AppText variant="bodyStrong" color={colors.primary} style={styles.flex}>
                          {h.name}
                        </AppText>
                        {info ? <ChevronRight size={16} color={colors.primary} /> : null}
                      </Pressable>
                    );
                  })}
                  {dayEvents.length === 0 && selectedHolidays.length === 0 ? (
                    <AppText variant="body" color={colors.textSecondary} style={styles.noEvents}>
                      {t('calendarNoEvents')}
                    </AppText>
                  ) : (
                    dayEvents.map((e, i) => (
                      <View key={e.eventId}>
                        {(i > 0 || selectedHolidays.length > 0) && <Divider />}
                        <EventRow event={e} today={today} showDate={false} onPress={() => openEvent(e.eventId, e.date)} />
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}
          </>
        ) : view === 'HOLIDAYS' ? (
          <View style={styles.holidayExploreWrap}>
            <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Search size={17} color={palette.textSecondary} />
              <TextInput
                value={holidayQuery}
                onChangeText={setHolidayQuery}
                placeholder="Tìm ngày lễ, sự kiện truyền thống..."
                placeholderTextColor={palette.placeholder}
                style={[styles.searchInput, { color: palette.text }]}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              {(
                [
                  { key: 'UPCOMING', label: 'Sắp tới' },
                  { key: 'PAST', label: 'Đã qua' },
                  { key: 'ALL', label: 'Tất cả' },
                  { key: 'SOLAR', label: 'Dương lịch' },
                  { key: 'LUNAR', label: 'Âm lịch' },
                ] as const
              ).map(f => {
                const active = holidayFilter === f.key;
                return (
                  <Pressable
                    key={f.key}
                    onPress={() => {
                      playSound('tap');
                      setHolidayFilter(f.key);
                    }}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active ? palette.primarySoft : palette.surface,
                        borderColor: active ? palette.primary : palette.border,
                      },
                    ]}
                  >
                    <AppText
                      style={[
                        styles.filterLabel,
                        { color: active ? palette.primary : palette.textSecondary },
                      ]}
                    >
                      {f.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.holidayCards}>
              {filteredHolidays.map(({ item, timing }) => {
                const isPastView = holidayFilter === 'PAST';
                const targetDate = isPastView ? timing.nextDate ?? timing.lastPastDate : timing.nextDate;
                const badgeText = isPastView
                  ? `Đã qua ${timing.daysSincePast ?? 0} ngày`
                  : timing.daysUntilNext === 0
                    ? 'Hôm nay'
                    : typeof timing.daysUntilNext === 'number'
                      ? `Còn ${timing.daysUntilNext} ngày`
                      : `${item.day}/${item.month}`;
                const displayDate = isPastView ? timing.lastPastDate : timing.nextDate;

                return (
                  <PressScale
                    key={item.key}
                    onPress={() => {
                      playSound('tap');
                      navigation.navigate('HolidayDetail', {
                        holidayKey: item.key,
                        solarDate: timing.nextDate,
                        daysAway: timing.daysUntilNext,
                      });
                    }}
                  >
                    <Card style={{ ...styles.holidayCard, borderColor: palette.border }}>
                      <View style={[styles.holidayThumbBox, { backgroundColor: palette.primarySoft }]}>
                        {item.images[0] ? (
                          <Image source={holidayImageSource(item.images[0])} style={styles.holidayThumb} resizeMode="cover" />
                        ) : (
                          <Sparkles size={20} color={palette.primary} />
                        )}
                      </View>
                      <View style={styles.holidayMeta}>
                        <View style={styles.holidayTitleRow}>
                          <AppText variant="bodyStrong" style={styles.flex} numberOfLines={1}>
                            {item.title}
                          </AppText>
                          <View
                            style={[
                              styles.calTag,
                              { backgroundColor: isPastView ? palette.surfaceSunken : palette.primarySoft },
                            ]}
                          >
                            <AppText
                              style={[
                                styles.calTagText,
                                { color: isPastView ? palette.textSecondary : palette.primary },
                              ]}
                            >
                              {badgeText}
                            </AppText>
                          </View>
                        </View>
                        <AppText variant="caption" color={palette.textSecondary} numberOfLines={2}>
                          {item.summary}
                        </AppText>
                        <View style={styles.holidayFootRow}>
                          <AppText style={[styles.holidayDateMeta, { color: palette.textSecondary }]}>
                            {displayDate ? formatDayMonth(displayDate) : `${item.day}/${item.month}`}
                            {item.lunar ? ' · Âm lịch' : ''}
                          </AppText>
                          {targetDate ? (
                            <Pressable
                              onPress={e => {
                                e.stopPropagation();
                                playSound('tap');
                                navigation.navigate('CreateEvent', {
                                  date: targetDate,
                                  title: item.title,
                                  type: 'HOLIDAY',
                                });
                              }}
                              style={[styles.remindMiniBtn, { borderColor: palette.borderStrong }]}
                            >
                              <Plus size={12} color={palette.primary} />
                              <AppText style={[styles.remindMiniText, { color: palette.primary }]}>Nhắc</AppText>
                            </Pressable>
                          ) : null}
                        </View>
                      </View>
                    </Card>
                  </PressScale>
                );
              })}
            </View>
          </View>
        ) : upcomingEvents.length === 0 ? (
          <Card>
            <EmptyState
              title={t('calendarNoEvents')}
              body="Hãy thêm sự kiện để không bỏ lỡ những khoảnh khắc quan trọng của cả nhà."
              actionLabel={t('calendarCreateEvent')}
              onAction={createEvent}
            />
          </Card>
        ) : (
          <Card>
            {upcomingEvents.map((e, i) => (
              <View key={`${e.eventId}-${e.date}`}>
                {i > 0 && <Divider />}
                <EventRow event={e} today={today} onPress={() => openEvent(e.eventId, e.date)} />
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.md, gap: spacing.md },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, color: colors.text },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 245, 235, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 235, 220, 0.14)',
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    height: 42,
  },
  pillBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  pillSep: { width: 1, height: 18, backgroundColor: 'rgba(255, 235, 220, 0.14)', marginHorizontal: 2 },
  pillModeBtn: { paddingHorizontal: 8, height: 34, justifyContent: 'center' },
  pillModeText: { fontFamily: fonts.sansSemiBold, fontSize: 12, color: colors.primary },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  summaryBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 245, 235, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 235, 220, 0.14)',
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    height: 54,
  },
  summaryDate: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.text, flex: 1 },
  summaryRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fab: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255, 245, 235, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 235, 220, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCard: {
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  dayTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, minHeight: 82 },
  moodPill: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2, marginBottom: 4 },
  moodText: { fontFamily: fonts.sansSemiBold, fontSize: 11 },
  dayTitle: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 24 },
  dayList: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  holidayRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  holidayDot: { width: 8, height: 8, borderRadius: 4 },
  noEvents: { paddingVertical: spacing.md },
  viewBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  viewBarBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  viewBarLabel: { fontFamily: fonts.sansSemiBold, fontSize: 13 },
  holidayExploreWrap: { gap: spacing.sm },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontFamily: fonts.sans, fontSize: 14, padding: 0 },
  filterRow: { flexDirection: 'row', gap: spacing.xs },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  filterLabel: { fontFamily: fonts.sansSemiBold, fontSize: 12 },
  holidayCards: { gap: spacing.sm },
  holidayCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  holidayThumbBox: {
    width: 68,
    height: 68,
    borderRadius: radius.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  holidayThumb: { width: '100%', height: '100%' },
  holidayMeta: { flex: 1, gap: 4 },
  holidayTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  calTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  calTagText: { fontFamily: fonts.sansSemiBold, fontSize: 11 },
  holidayFootRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  holidayDateMeta: { fontFamily: fonts.sansMedium, fontSize: 11 },
  remindMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  remindMiniText: { fontFamily: fonts.sansSemiBold, fontSize: 11 },
});
