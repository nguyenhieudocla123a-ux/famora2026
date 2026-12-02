import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  List,
  Lock,
  CalendarDays,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react-native';
import { AppText, Card, Divider, EmptyState, LoadingState } from '../../../shared/ui';
import { fonts, moodOf, moods, radius, spacing, usePreferences } from '../../../shared/theme';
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
  const { activeFamily, personalCalendar } = useSession();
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
  const [scope, setScope] = useState<'FAMILY' | 'PERSONAL'>(
    route.params?.scope ?? (activeFamily ? 'FAMILY' : 'PERSONAL'),
  );
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (route.params?.scope) {
      setScope(route.params.scope);
    }
  }, [route.params?.scope]);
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

  const effectiveScope = !activeFamily && personalCalendar ? 'PERSONAL' : scope;
  const familyId = effectiveScope === 'PERSONAL' ? (personalCalendar?.id ?? '') : (activeFamily?.id ?? '');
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

  const openEvent = (eventId: string, date: IsoDate) =>
    navigation.navigate('EventDetail', { eventId, date, familyId: familyId || undefined });
  const createEvent = () =>
    navigation.navigate('CreateEvent', { date: selected, familyId: familyId || undefined });
  const totalCount = dayEvents.length + selectedHolidays.length;

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <SkyBackground height={480 + insets.top} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.sm,
            paddingLeft: spacing.md + insets.left,
            paddingRight: spacing.md + insets.right,
            paddingBottom: 110 + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.flex}>
            <AppText style={[styles.title, { color: palette.text }]} accessibilityRole="header">
              {t('calendarMonthTitle')} {cursor.m}
            </AppText>
            <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
              {cursor.y} · {canChiYear(cursor.y)}
            </AppText>
          </View>

          <View style={[styles.glassPill, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Pressable
              onPress={() => shift(-1)}
              disabled={!canPrev}
              style={styles.pillBtn}
              accessibilityLabel="Tháng trước"
            >
              <ChevronLeft size={18} color={canPrev ? palette.text : palette.placeholder} />
            </Pressable>
            <Pressable
              onPress={() => shift(1)}
              disabled={!canNext}
              style={styles.pillBtn}
              accessibilityLabel="Tháng sau"
            >
              <ChevronRight size={18} color={canNext ? palette.text : palette.placeholder} />
            </Pressable>
            <View style={[styles.pillSep, { backgroundColor: palette.border }]} />
            <Pressable
              onPress={() => setMode(m => (m === 'SOLAR' ? 'LUNAR' : 'SOLAR'))}
              style={styles.pillModeBtn}
              accessibilityLabel="Đổi dương lịch / âm lịch"
            >
              <AppText style={[styles.pillModeText, { color: palette.primary }]}>
                {mode === 'SOLAR' ? t('calendarSolar') : t('calendarLunar')}
              </AppText>
            </Pressable>
            <View style={[styles.pillSep, { backgroundColor: palette.border }]} />
            <Pressable
              onPress={() => setView(v => (v === 'MONTH' ? 'UPCOMING' : 'MONTH'))}
              style={styles.pillBtn}
              accessibilityLabel="Đổi chế độ xem"
            >
              {view === 'MONTH' ? (
                <List size={18} color={palette.text} />
              ) : (
                <CalendarDays size={18} color={palette.text} />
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

        {view !== 'HOLIDAYS' && (
          <View style={[styles.viewBar, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
            {(
              [
                { key: 'FAMILY', label: 'Lịch gia đình', disabled: !activeFamily },
                { key: 'PERSONAL', label: 'Lịch cá nhân', disabled: !personalCalendar },
              ] as const
            ).map(item => {
              const active = effectiveScope === item.key;
              return (
                <Pressable
                  key={item.key}
                  disabled={item.disabled}
                  onPress={() => {
                    playSound('tap');
                    setScope(item.key);
                  }}
                  style={[
                    styles.viewBarBtn,
                    active && { backgroundColor: palette.primary },
                    item.disabled && styles.scopeDisabled,
                  ]}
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
        )}

        {view !== 'HOLIDAYS' && effectiveScope === 'PERSONAL' && (
          <View
            style={[
              styles.personalBanner,
              { backgroundColor: palette.goldSoft, borderColor: palette.borderStrong },
            ]}
          >
            <View style={[styles.personalIconWrap, { backgroundColor: palette.surface }]}>
              <Lock size={15} color={palette.goldText} />
            </View>
            <View style={styles.flex}>
              <AppText variant="bodyStrong" color={palette.text}>
                Lịch cá nhân
              </AppText>
              <AppText variant="caption" color={palette.textSecondary}>
                Riêng tư — chỉ mình bạn xem và chỉnh sửa
              </AppText>
            </View>
            <View style={[styles.personalCountPill, { backgroundColor: palette.surface }]}>
              <AppText variant="caption" color={palette.goldText}>
                {monthEvents.length} sự kiện
              </AppText>
            </View>
          </View>
        )}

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
                style={[styles.summaryBar, { backgroundColor: palette.surface, borderColor: palette.border }]}
                accessibilityRole="button"
                accessibilityLabel="Xem chi tiết ngày đã chọn"
              >
                <AppText style={[styles.summaryDate, { color: palette.text }]} numberOfLines={1}>
                  {formatDayMonth(selected)}
                  {selectedLunar ? ` · ${selectedLunar.day}/${selectedLunar.month} âm` : ''}
                </AppText>
                <View style={styles.summaryRight}>
                  <AppText variant="caption" color={palette.textSecondary}>
                    {totalCount} {t('calendarEventsCount')}
                  </AppText>
                  {expanded ? (
                    <ChevronDown size={18} color={palette.textSecondary} />
                  ) : (
                    <ChevronUp size={18} color={palette.textSecondary} />
                  )}
                </View>
              </Pressable>

              <PressScale
                onPress={createEvent}
                depth={0.9}
                accessibilityRole="button"
                accessibilityLabel={t('calendarCreateEvent')}
                style={[styles.fab, { backgroundColor: palette.surface, borderColor: palette.border }]}
              >
                <Plus size={26} color={palette.text} strokeWidth={2.2} />
              </PressScale>
            </View>

            {expanded && (
              <View style={[styles.dayCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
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
                        <View style={[styles.holidayDot, { backgroundColor: palette.primary }]} />
                        <AppText variant="bodyStrong" color={palette.primary} style={styles.flex}>
                          {h.name}
                        </AppText>
                        {info ? <ChevronRight size={16} color={palette.primary} /> : null}
                      </Pressable>
                    );
                  })}
                  {dayEvents.length === 0 && selectedHolidays.length === 0 ? (
                    <AppText variant="body" color={palette.textSecondary} style={styles.noEvents}>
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

            {/* Featured Hero Poster for the soonest holiday */}
            {filteredHolidays.length > 0 && holidayQuery.trim().length === 0 ? (() => {
              const { item, timing } = filteredHolidays[0];
              const isPastView = holidayFilter === 'PAST';
              const targetDate = isPastView ? timing.nextDate ?? timing.lastPastDate : timing.nextDate;
              const badgeText = isPastView
                ? `Đã qua ${timing.daysSincePast ?? 0} ngày`
                : timing.daysUntilNext === 0
                  ? 'Hôm nay'
                  : typeof timing.daysUntilNext === 'number'
                    ? `Còn ${timing.daysUntilNext} ngày`
                    : `${item.day}/${item.month}`;
              return (
                <PressScale
                  onPress={() => {
                    playSound('tap');
                    navigation.navigate('HolidayDetail', {
                      holidayKey: item.key,
                      solarDate: timing.nextDate,
                      daysAway: timing.daysUntilNext,
                    });
                  }}
                >
                  <View style={[styles.featuredBox, { borderColor: palette.borderStrong, backgroundColor: palette.surface }]}>
                    {item.images[0] ? (
                      <Image source={holidayImageSource(item.images[0])} style={styles.featuredImg} resizeMode="cover" />
                    ) : null}
                    <View style={styles.featuredScrim}>
                      <View style={styles.featuredTopRow}>
                        <View style={[styles.featuredBadge, { backgroundColor: palette.primarySoft, borderColor: palette.borderStrong }]}>
                          <AppText style={[styles.featuredBadgeText, { color: palette.primary }]}>
                            {isPastView ? 'GẦN ĐÂY' : 'SẮP DIỄN RA'} · {badgeText.toUpperCase()}
                          </AppText>
                        </View>
                        {targetDate ? (
                          <Pressable
                            onPress={e => {
                              e.stopPropagation();
                              playSound('tap');
                              navigation.navigate('CreateEvent', {
                                date: targetDate,
                                title: item.title,
                                type: 'HOLIDAY',
                                lockDate: true,
                              });
                            }}
                            style={[styles.featuredRemindBtn, { borderColor: palette.primary }]}
                          >
                            <Plus size={12} color={palette.primary} />
                            <AppText style={[styles.remindMiniText, { color: palette.primary }]}>Nhắc</AppText>
                          </Pressable>
                        ) : null}
                      </View>
                      <AppText style={styles.featuredTitle} numberOfLines={2}>
                        {item.title}
                      </AppText>
                      <AppText style={styles.featuredSummary} numberOfLines={2}>
                        {item.summary}
                      </AppText>
                    </View>
                  </View>
                </PressScale>
              );
            })() : null}

            {/* 2-Column Editorial Poster Grid */}
            <View style={styles.posterGrid}>
              {(holidayQuery.trim().length === 0 ? filteredHolidays.slice(1) : filteredHolidays).map(({ item, timing }) => {
                const isPastView = holidayFilter === 'PAST';
                const targetDate = isPastView ? timing.nextDate ?? timing.lastPastDate : timing.nextDate;
                const badgeText = isPastView
                  ? `Đã qua ${timing.daysSincePast ?? 0}n`
                  : timing.daysUntilNext === 0
                    ? 'Hôm nay'
                    : typeof timing.daysUntilNext === 'number'
                      ? `Còn ${timing.daysUntilNext}n`
                      : `${item.day}/${item.month}`;
                const displayDate = isPastView ? timing.lastPastDate : timing.nextDate;

                return (
                  <PressScale
                    key={item.key}
                    style={styles.posterCell}
                    onPress={() => {
                      playSound('tap');
                      navigation.navigate('HolidayDetail', {
                        holidayKey: item.key,
                        solarDate: timing.nextDate,
                        daysAway: timing.daysUntilNext,
                      });
                    }}
                  >
                    <View style={[styles.posterCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <View style={[styles.posterImgWrap, { backgroundColor: palette.primarySoft }]}>
                        {item.images[0] ? (
                          <Image source={holidayImageSource(item.images[0])} style={styles.posterImg} resizeMode="cover" />
                        ) : (
                          <Sparkles size={22} color={palette.primary} />
                        )}
                        <View style={styles.posterCountdownOverlay}>
                          <AppText style={styles.posterCountdownText}>{badgeText}</AppText>
                        </View>
                      </View>
                      <View style={styles.posterBody}>
                        <AppText variant="bodyStrong" style={styles.posterTitle} numberOfLines={2}>
                          {item.title}
                        </AppText>
                        <View style={styles.holidayFootRow}>
                          <AppText style={[styles.holidayDateMeta, { color: palette.textSecondary }]} numberOfLines={1}>
                            {displayDate ? formatDayMonth(displayDate) : `${item.day}/${item.month}`}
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
                                  lockDate: true,
                                });
                              }}
                              style={[styles.remindMiniBtn, { borderColor: palette.borderStrong }]}
                            >
                              <Plus size={11} color={palette.primary} />
                              <AppText style={[styles.remindMiniText, { color: palette.primary }]}>Nhắc</AppText>
                            </Pressable>
                          ) : null}
                        </View>
                      </View>
                    </View>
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
  root: { flex: 1 },
  content: { paddingHorizontal: spacing.md, gap: spacing.md },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36 },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    height: 42,
  },
  pillBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  pillSep: { width: 1, height: 18, marginHorizontal: 2 },
  pillModeBtn: { paddingHorizontal: 8, height: 34, justifyContent: 'center' },
  pillModeText: { fontFamily: fonts.sansSemiBold, fontSize: 12 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  summaryBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    height: 54,
  },
  summaryDate: { fontFamily: fonts.sansSemiBold, fontSize: 15, flex: 1 },
  summaryRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fab: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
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
  scopeDisabled: { opacity: 0.45 },
  personalBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  personalIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personalCountPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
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
  featuredBox: {
    height: 186,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  featuredImg: { width: '100%', height: '100%' },
  featuredScrim: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(18, 8, 11, 0.58)',
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  featuredTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  featuredBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1 },
  featuredBadgeText: { fontFamily: fonts.sansSemiBold, fontSize: 10, letterSpacing: 0.7 },
  featuredRemindBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    backgroundColor: 'rgba(23, 12, 15, 0.75)',
  },
  featuredTitle: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: '#FAF2E8' },
  featuredSummary: { fontSize: 12, lineHeight: 17, color: '#E2D5CB' },
  posterGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm },
  posterCell: { width: '48.2%' },
  posterCard: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  posterImgWrap: { height: 108, position: 'relative', alignItems: 'center', justifyContent: 'center' },
  posterImg: { width: '100%', height: '100%' },
  posterCountdownOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(18, 8, 11, 0.76)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  posterCountdownText: { color: '#FAF2E8', fontFamily: fonts.sansSemiBold, fontSize: 10 },
  posterBody: { padding: spacing.sm, gap: 6 },
  posterTitle: { fontSize: 14, lineHeight: 19, minHeight: 38 },
  holidayFootRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
