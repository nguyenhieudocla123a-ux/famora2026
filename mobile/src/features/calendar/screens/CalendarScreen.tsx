import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, List, CalendarDays, Plus } from 'lucide-react-native';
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

type CalendarView = 'MONTH' | 'UPCOMING';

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
  const [view, setView] = useState<CalendarView>('MONTH');
  const [expanded, setExpanded] = useState(false);

  const preferredView = useGetMySettingsQuery().data?.calendarView;
  useEffect(() => {
    if (preferredView) {
      setMode(preferredView);
    }
  }, [preferredView]);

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
                  {selectedHolidays.map(h => (
                    <View key={h.name} style={styles.holidayRow}>
                      <View style={[styles.holidayDot, { backgroundColor: colors.primary }]} />
                      <AppText variant="bodyStrong" color={colors.primary}>
                        {h.name}
                      </AppText>
                    </View>
                  ))}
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
});
