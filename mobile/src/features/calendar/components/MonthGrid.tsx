import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../../../shared/ui';
import { eventTypeStyles, fonts, radius, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import { CalendarCell, EventOccurrence, EventType, IsoDate, LunarDate } from '../../../shared/types/domain';
import { WEEKDAY_SHORT, formatLongDate, weekdayMon0 } from '../../../shared/utils/date';

export type CalendarMode = 'SOLAR' | 'LUNAR';

interface MonthGridProps {
  cells: CalendarCell[];
  today: IsoDate;
  selected: IsoDate;
  mode: CalendarMode;
  events: EventOccurrence[];
  onSelect: (date: IsoDate) => void;
}

interface Cell {
  date: IsoDate;
  day: number;
  lunar: LunarDate | null;
  types: EventType[];
  firstEventTitle: string | null;
  isSunday: boolean;
  holiday: { name: string; lunar: boolean; publicHoliday: boolean } | null;
}

const WEEKDAY_SUN_FIRST = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;

/** Structured, high-clarity month grid inside a clean card: solar on top, lunar below, clear event badge. */
export const MonthGrid = memo(function MonthGridInner({ cells, today, selected, mode, events, onSelect }: MonthGridProps) {
  const { weekStartsOn, palette } = usePreferences();

  const headers = weekStartsOn === 'SUN' ? WEEKDAY_SUN_FIRST : WEEKDAY_SHORT;

  const weeks = useMemo(() => {
    const inMonthCells = cells.filter(c => c.inMonth);
    if (inMonthCells.length === 0) {
      return [];
    }

    const toCell = (c: CalendarCell): Cell => {
      const dayEvs = events.filter(e => e.date === c.date);
      return {
        date: c.date,
        day: Number(c.date.slice(8, 10)),
        lunar: c.lunar,
        types: [...new Set(dayEvs.map(e => e.type))],
        firstEventTitle: dayEvs[0]?.title ?? null,
        isSunday: weekdayMon0(c.date) === 6,
        holiday: c.holidays[0] ?? null,
      };
    };

    const firstDate = inMonthCells[0].date;
    const mon0 = weekdayMon0(firstDate); // 0=Mon..6=Sun
    const leadNulls = weekStartsOn === 'SUN' ? (mon0 + 1) % 7 : mon0;

    const flat: (Cell | null)[] = [
      ...Array.from({ length: leadNulls }, () => null),
      ...inMonthCells.map(toCell),
    ];
    while (flat.length % 7 !== 0) {
      flat.push(null);
    }

    const rows: (Cell | null)[][] = [];
    for (let i = 0; i < flat.length; i += 7) {
      rows.push(flat.slice(i, i + 7));
    }
    return rows;
  }, [cells, events, weekStartsOn]);

  return (
    <View
      accessibilityRole="grid"
      style={[styles.gridCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
    >
      <View style={[styles.weekHeader, { backgroundColor: palette.surfaceSunken }]}>
        {headers.map(w => (
          <AppText
            key={w}
            variant="caption"
            align="center"
            color={w === 'CN' ? palette.sunday : palette.textSecondary}
            style={styles.weekday}
          >
            {w}
          </AppText>
        ))}
      </View>
      {weeks.map((row, r) => (
        <View key={r} style={[styles.weekRow, r > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border }]}>
          {row.map((cell, c) =>
            cell ? (
              <DayCell
                key={cell.date}
                cell={cell}
                mode={mode}
                isToday={cell.date === today}
                isSelected={cell.date === selected}
                onPress={onSelect}
              />
            ) : (
              <View key={`e${r}-${c}`} style={styles.cell} />
            ),
          )}
        </View>
      ))}
    </View>
  );
});

interface DayCellProps {
  cell: Cell;
  mode: CalendarMode;
  isToday: boolean;
  isSelected: boolean;
  onPress: (date: IsoDate) => void;
}

function DayCell({ cell, mode, isToday, isSelected, onPress }: DayCellProps) {
  const { palette, themeMode } = usePreferences();
  const isLight = themeMode === 'light';
  const { lunar } = cell;
  const lunarLabel = lunar ? (lunar.day === 1 || lunar.day === 15 ? `${lunar.day}/${lunar.month}` : String(lunar.day)) : '';
  const isSpecialLunar = lunar?.day === 1 || lunar?.day === 15;
  const big = mode === 'SOLAR' ? String(cell.day) : lunarLabel;
  const small = mode === 'SOLAR' ? lunarLabel : String(cell.day);

  const chipText = cell.firstEventTitle ?? cell.holiday?.name ?? null;
  const chipStyle = cell.types[0]
    ? isLight
      ? { bg: palette.primarySoft, fg: palette.primaryDeep }
      : { bg: eventTypeStyles[cell.types[0]].soft, fg: eventTypeStyles[cell.types[0]].color }
    : cell.holiday
      ? cell.holiday.publicHoliday
        ? isLight
          ? { bg: '#FFE4E8', fg: '#BE123C' }
          : { bg: '#B5382C', fg: '#FFFFFF' }
        : cell.holiday.lunar
          ? isLight
            ? { bg: '#FEF3C7', fg: '#9A5804' }
            : { bg: '#8F5B09', fg: '#FFF3D1' }
          : isLight
            ? { bg: '#E2F7EF', fg: '#0D8A5E' }
            : { bg: '#256145', fg: '#DCF7E9' }
      : null;

  const eventNames = cell.types.map(t => eventTypeStyles[t].label).join(', ');
  const a11y = [
    formatLongDate(cell.date),
    lunar ? `âm lịch ${lunar.day} tháng ${lunar.month}` : null,
    isToday ? 'hôm nay' : null,
    cell.holiday?.name ?? null,
    eventNames || null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      onPress={() => {
        playSound('mo', 0.55);
        onPress(cell.date);
      }}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ selected: isSelected }}
      style={({ pressed }) => [
        styles.cell,
        styles.day,
        isSelected && [styles.selected, { backgroundColor: palette.primarySoft, borderColor: palette.primary }],
        pressed && { backgroundColor: palette.surfaceSunken },
      ]}
    >
      <View style={[styles.solarBadge, isToday && { backgroundColor: palette.primary }]}>
        <AppText
          style={styles.big}
          color={
            isToday
              ? palette.textOnPrimary
              : cell.isSunday || cell.holiday?.publicHoliday
                ? palette.sunday
                : palette.text
          }
          maxFontSizeMultiplier={1.15}
        >
          {big}
        </AppText>
      </View>

      <AppText
        style={[styles.small, isSpecialLunar && styles.smallSpecial]}
        color={
          lunar?.day === 1
            ? palette.primary
            : lunar?.day === 15
              ? palette.goldText
              : palette.textSecondary
        }
        maxFontSizeMultiplier={1.1}
      >
        {small}
      </AppText>

      {chipText && chipStyle ? (
        <View style={[styles.chip, { backgroundColor: chipStyle.bg }]}>
          <AppText style={[styles.chipText, { color: chipStyle.fg }]} numberOfLines={1} maxFontSizeMultiplier={1}>
            {chipText}
          </AppText>
        </View>
      ) : (
        <View style={styles.chipSpacer} />
      )}
    </Pressable>
  );
}

const CELL_HEIGHT = 72;

const styles = StyleSheet.create({
  gridCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: 6,
    gap: 2,
  },
  weekHeader: {
    flexDirection: 'row',
    borderRadius: radius.md,
    paddingVertical: 7,
    marginBottom: 2,
  },
  weekday: { flex: 1, fontFamily: fonts.sansSemiBold, fontSize: 12, lineHeight: 16 },
  weekRow: {
    flexDirection: 'row',
    paddingVertical: 2,
  },
  cell: { flex: 1, height: CELL_HEIGHT, paddingHorizontal: 2, paddingVertical: 3 },
  day: { borderRadius: radius.md, alignItems: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  selected: {
    borderWidth: 1.5,
  },
  solarBadge: {
    minWidth: 26,
    height: 24,
    paddingHorizontal: 5,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  big: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 20 },
  small: { fontFamily: fonts.sans, fontSize: 10.5, lineHeight: 13, marginTop: 1 },
  smallSpecial: { fontFamily: fonts.sansSemiBold },
  chip: {
    marginTop: 3,
    alignSelf: 'stretch',
    borderRadius: 5,
    paddingHorizontal: 3,
    paddingVertical: 2,
  },
  chipText: { fontFamily: fonts.sansSemiBold, fontSize: 9, lineHeight: 11, textAlign: 'center' },
  chipSpacer: { flex: 1 },
});
