import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Lock,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react-native';
import { AppText, Card, Divider, EmptyState, LoadingState } from '../../../shared/ui';
import { eventTypeStyles, fonts, moodOf, moods, radius, shadow, spacing, usePreferences } from '../../../shared/theme';
import { SkyBackground } from '../../../shared/ui/soft/SkyBackground';
import { PressScale } from '../../../shared/ui/soft/PressScale';
import { playSound } from '../../../shared/sound/soundEngine';
import { IsoDate } from '../../../shared/types/domain';
import { addDays, daysInMonth, formatDayMonth, formatLongDate, parseIso, toIso, todayVn } from '../../../shared/utils/date';
import { useSession } from '../../../app/session/SessionContext';
import type { TabScreenProps } from '../../../app/navigation/types';
import { canChiYear } from '../../../shared/utils/canChi';
import { formatLunar, lunarMonthName } from '../../../shared/utils/lunarFormat';
import { useGetMonthQuery, useGetOccurrencesQuery, useGetUpcomingQuery } from '../api/calendarApi';
import { CalendarMode, MonthGrid } from '../components/MonthGrid';
import { DatePickerSheet } from '../components/DatePickerSheet';
import { DayDetailSheet } from '../components/DayDetailSheet';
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
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dayOpen, setDayOpen] = useState(false);
  const reduced = useReducedMotion();
  const gridX = useSharedValue(0);
  const gridOpacity = useSharedValue(1);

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
    const holidaysWithTiming = HOLIDAYS_CATALOG.map(item => ({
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
      return holidaysWithTiming.sort((a, b) => (a.timing.daysSincePast ?? 9999) - (b.timing.daysSincePast ?? 9999));
    }
    if (holidayFilter === 'UPCOMING' || holidayFilter === 'ALL') {
      return holidaysWithTiming.sort((a, b) => (a.timing.daysUntilNext ?? 9999) - (b.timing.daysUntilNext ?? 9999));
    }
    return holidaysWithTiming;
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
  const animated = effectsEnabled && !reduced;

  /** Show a month; the grid slides in from the side the user is heading to. */
  const goToMonth = (y: number, m: number, pick?: IsoDate) => {
    const dir = monthIndex(y, m) - idx;
    setCursor({ y, m });
    const t0 = parseIso(today);
    setSelected(pick ?? (t0.y === y && t0.m === m ? today : toIso({ y, m, d: 1 })));
    if (animated && dir !== 0) {
      const ease = { duration: 300, easing: Easing.out(Easing.cubic) };
      gridX.value = Math.sign(dir) * 28;
      gridOpacity.value = 0.35;
      gridX.value = withTiming(0, ease);
      gridOpacity.value = withTiming(1, ease);
    }
  };

  const shift = (delta: number) => {
    const n = idx + delta;
    if (n < monthIndex(1901, 1) || n > monthIndex(2099, 12)) return;
    playSound('tap', 0.6);
    goToMonth(Math.floor(n / 12), (n % 12) + 1);
  };

  const swipeMonth = Gesture.Pan()
    .activeOffsetX([-18, 18])
    .failOffsetY([-14, 14])
    .onUpdate(e => {
      gridX.value = e.translationX * 0.35;
    })
    .onEnd(e => {
      if (e.translationX < -60 || e.velocityX < -700) {
        runOnJS(shift)(1);
      } else if (e.translationX > 60 || e.velocityX > 700) {
        runOnJS(shift)(-1);
      } else {
        gridX.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) });
      }
    });

  const gridStyle = useAnimatedStyle(() => ({
    opacity: gridOpacity.value,
    transform: [{ translateX: gridX.value }],
  }));

  const selectedCell = cells.find(c => c.date === selected);
  const selectedLunar = selectedCell?.lunar ?? null;
  const selectedHolidays = selectedCell?.holidays ?? [];

  const onSelectDay = (date: IsoDate) => {
    setSelected(date);
    setDayOpen(true);
    const m = moodOf(monthEvents.filter(e => e.date === date).map(e => e.type));
    const cue = moods[m].sound;
    playSound(cue === 'bell' ? 'chuong' : cue, m === 'ordinary' ? 0.6 : 0.8);
  };

  /** Previous / next day from inside the day sheet; follows into the next month when needed. */
  const stepDay = (delta: number) => {
    const next = addDays(selected, delta);
    const { y, m } = parseIso(next);
    if (y < 1901 || y > 2099) return;
    if (y !== cursor.y || m !== cursor.m) {
      goToMonth(y, m, next);
    } else {
      setSelected(next);
    }
  };

  const openEvent = (eventId: string, date: IsoDate) =>
    navigation.navigate('EventDetail', { eventId, date, familyId: familyId || undefined });
  const createEvent = () =>
    navigation.navigate('CreateEvent', { date: selected, familyId: familyId || undefined });
  const openHoliday = (name: string) => {
    const info = findHolidayInfo(name);
    if (!info) return;
    playSound('tap');
    setDayOpen(false);
    navigation.navigate('HolidayDetail', {
      holidayKey: info.key,
      solarDate: selected,
      lunarLabel: selectedLunar ? `${formatLunar(selectedLunar)}, ${canChiYear(selectedLunar.year)}` : undefined,
    });
  };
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
          <Pressable
            onPress={() => {
              playSound('tap');
              setPickerOpen(true);
            }}
            style={({ pressed }) => [styles.flex, pressed && styles.pressedDim]}
            accessibilityRole="button"
            accessibilityLabel={`Tháng ${cursor.m} năm ${cursor.y}. Chạm để chọn ngày, tháng, năm`}
          >
            <View style={styles.titleRow}>
              <AppText style={[styles.title, { color: palette.text }]} accessibilityRole="header">
                {t('calendarMonthTitle')} {cursor.m}
              </AppText>
              <View style={[styles.titleCaret, { backgroundColor: palette.primarySoft, borderColor: palette.borderStrong }]}>
                <ChevronDown size={16} color={palette.primary} strokeWidth={2.4} />
              </View>
            </View>
            <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
              {cursor.y} · {canChiYear(cursor.y)}
            </AppText>
          </Pressable>

          <View style={styles.headerControls}>
            <View style={[styles.glassPill, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Pressable
                onPress={() => shift(-1)}
                disabled={!canPrev}
                style={styles.pillBtn}
                accessibilityLabel="Tháng trước"
              >
                <ChevronLeft size={17} color={canPrev ? palette.text : palette.placeholder} />
              </Pressable>
              <Pressable
                onPress={() => shift(1)}
                disabled={!canNext}
                style={styles.pillBtn}
                accessibilityLabel="Tháng sau"
              >
                <ChevronRight size={17} color={canNext ? palette.text : palette.placeholder} />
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
                <ChevronDown size={13} color={palette.primary} />
              </Pressable>
            </View>

            {view !== 'HOLIDAYS' && (
              <Pressable
                onPress={() => {
                  if (!activeFamily || !personalCalendar) return;
                  playSound('tap');
                  setScope(s => (s === 'FAMILY' ? 'PERSONAL' : 'FAMILY'));
                }}
                disabled={!activeFamily || !personalCalendar}
                style={[
                  styles.scopeChip,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Đổi lịch gia đình hoặc lịch cá nhân"
              >
                <AppText style={[styles.scopeChipText, { color: palette.primary }]}>
                  {effectiveScope === 'FAMILY' ? t('calendarScopeFamily') : t('calendarScopePersonal')}
                </AppText>
                {activeFamily && personalCalendar ? <ChevronDown size={13} color={palette.primary} /> : null}
              </Pressable>
            )}
          </View>
        </View>

        <View style={[styles.tabRow, { borderBottomColor: palette.border }]}>
          {(
            [
              { key: 'MONTH', label: t('calendarTabMonth') },
              { key: 'UPCOMING', label: t('calendarTabUpcoming') },
              { key: 'HOLIDAYS', label: t('calendarTabHolidays') },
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
                style={[styles.tabItem, active && { borderBottomColor: palette.primary }]}
              >
                <AppText
                  style={[
                    styles.tabLabel,
                    { color: active ? palette.primary : palette.textSecondary },
                  ]}
                >
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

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
              <GestureDetector gesture={swipeMonth}>
                <Animated.View style={gridStyle}>
                  <MonthGrid
                    cells={cells}
                    today={today}
                    selected={selected}
                    mode={mode}
                    events={monthEvents}
                    onSelect={onSelectDay}
                  />
                </Animated.View>
              </GestureDetector>
            )}

            <PressScale
              onPress={() => setDayOpen(true)}
              style={[
                styles.daySummary,
                shadow.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${formatLongDate(selected)}. ${totalCount} mục. Chạm để xem chi tiết`}
            >
              <View style={[styles.summaryDay, { backgroundColor: palette.primarySoft }]}>
                <AppText style={[styles.summaryDayNum, { color: palette.primary }]}>{parseIso(selected).d}</AppText>
              </View>
              <View style={styles.flex}>
                <AppText style={[styles.summaryTitle, { color: palette.text }]} numberOfLines={1}>
                  {formatLongDate(selected)}
                </AppText>
                <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                  {selectedLunar ? `${selectedLunar.day} ${lunarMonthName(selectedLunar.month, selectedLunar.leap)} · ` : ''}
                  {totalCount > 0 ? `${totalCount} ${t('calendarEventsCount')}` : 'Chưa có sự kiện'}
                </AppText>
              </View>
              <View style={styles.summaryDots}>
                {selectedHolidays.length > 0 ? (
                  <View style={[styles.summaryDot, { backgroundColor: palette.primary }]} />
                ) : null}
                {[...new Set(dayEvents.map(e => e.type))].slice(0, 3).map(type => (
                  <View key={type} style={[styles.summaryDot, { backgroundColor: eventTypeStyles[type].color }]} />
                ))}
              </View>
              <ChevronUp size={18} color={palette.textSecondary} />
            </PressScale>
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

      <DatePickerSheet
        visible={pickerOpen}
        value={selected}
        today={today}
        onClose={() => setPickerOpen(false)}
        onConfirm={date => {
          setPickerOpen(false);
          const { y, m } = parseIso(date);
          setView('MONTH');
          goToMonth(y, m, date);
        }}
      />

      <DayDetailSheet
        visible={dayOpen && view === 'MONTH'}
        date={selected}
        today={today}
        lunar={selectedLunar}
        holidays={selectedHolidays}
        events={dayEvents}
        onClose={() => setDayOpen(false)}
        onStep={stepDay}
        onAdd={() => {
          setDayOpen(false);
          createEvent();
        }}
        onOpenEvent={e => {
          setDayOpen(false);
          openEvent(e.eventId, e.date);
        }}
        onOpenHoliday={openHoliday}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: spacing.md, gap: spacing.md },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm, paddingHorizontal: spacing.xs },
  headerControls: { alignItems: 'flex-end', gap: 6 },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34 },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    height: 36,
  },
  pillBtn: { width: 28, height: 30, alignItems: 'center', justifyContent: 'center' },
  pillSep: { width: 1, height: 16, marginHorizontal: 2 },
  pillModeBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, height: 30 },
  pillModeText: { fontFamily: fonts.sansSemiBold, fontSize: 12 },
  scopeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  scopeChipText: { fontFamily: fonts.sansSemiBold, fontSize: 12 },
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginTop: -2,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabLabel: { fontFamily: fonts.sansSemiBold, fontSize: 13.5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titleCaret: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  pressedDim: { opacity: 0.7 },
  daySummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm + 2,
  },
  summaryDay: { width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  summaryDayNum: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26 },
  summaryTitle: { fontFamily: fonts.heading, fontSize: 15, lineHeight: 20 },
  summaryDots: { flexDirection: 'row', gap: 4 },
  summaryDot: { width: 7, height: 7, borderRadius: 4 },
  holidayDot: { width: 8, height: 8, borderRadius: 4 },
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
