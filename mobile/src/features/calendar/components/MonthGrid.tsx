import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../../../shared/ui';
import { colors, eventTypeStyles, fonts, radius, spacing, usePreferences } from '../../../shared/theme';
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

/** Sleek dark-glass month grid: solar & lunar numbers on top, compact event/holiday chip underneath. */
export const MonthGrid = memo(function MonthGridInner({ cells, today, selected, mode, events, onSelect }: MonthGridProps) {
  const { weekStartsOn } = usePreferences();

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
    <View accessibilityRole="grid">
      <View style={styles.weekHeader}>
        {headers.map(w => (
          <AppText
            key={w}
            variant="caption"
            align="center"
            color={w === 'CN' ? colors.sunday : colors.textSecondary}
            style={styles.weekday}
          >
            {w}
          </AppText>
        ))}
      </View>
      {weeks.map((row, r) => (
        <View key={r} style={styles.weekRow}>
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
  const { lunar } = cell;
  const lunarLabel = lunar ? (lunar.day === 1 ? `${lunar.day}/${lunar.month}` : String(lunar.day)) : '';
  const isFirstLunar = lunar?.day === 1;
  const isFullMoon = lunar?.day === 15;
  const big = mode === 'SOLAR' ? String(cell.day) : lunarLabel;
  const small = mode === 'SOLAR' ? lunarLabel : String(cell.day);

  const chipText = cell.firstEventTitle ?? cell.holiday?.name ?? null;
  const chipStyle = cell.types[0]
    ? { bg: eventTypeStyles[cell.types[0]].soft, fg: eventTypeStyles[cell.types[0]].color }
    : cell.holiday
      ? cell.holiday.publicHoliday
        ? { bg: '#B5382C', fg: '#FFFFFF' } // National / major public holiday: vivid vermilion
        : cell.holiday.lunar
          ? { bg: '#8F5B09', fg: '#FFF3D1' } // Traditional lunar observance: warm antique gold
          : { bg: '#256145', fg: '#DCF7E9' } // Solar observance: deep jade green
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
      onPress={() => onPress(cell.date)}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ selected: isSelected }}
      style={({ pressed }) => [
        styles.cell,
        styles.day,
        isToday && styles.today,
        isSelected && !isToday && styles.selected,
        pressed && !isToday && styles.pressed,
      ]}
    >
      <View style={styles.topNums}>
        <AppText
          style={styles.big}
          color={
            isToday
              ? colors.textOnPrimary
              : cell.isSunday || cell.holiday?.publicHoliday
                ? colors.sunday
                : colors.text
          }
          maxFontSizeMultiplier={1.2}
        >
          {big}
        </AppText>
        <AppText
          style={styles.small}
          color={
            isToday
              ? colors.textOnPrimary
              : isFirstLunar
                ? colors.primary
                : isFullMoon
                  ? colors.goldText
                  : colors.textSecondary
          }
          maxFontSizeMultiplier={1.1}
        >
          {small}
        </AppText>
      </View>

      {chipText && chipStyle ? (
        <View style={[styles.chip, { backgroundColor: chipStyle.bg }]}>
          <AppText style={[styles.chipText, { color: chipStyle.fg }]} numberOfLines={2} maxFontSizeMultiplier={1}>
            {chipText}
          </AppText>
        </View>
      ) : (
        <View style={styles.chipSpacer} />
      )}
    </Pressable>
  );
}

const CELL_HEIGHT = 68;

const styles = StyleSheet.create({
  weekHeader: { flexDirection: 'row', paddingBottom: spacing.xs },
  weekday: { flex: 1, fontFamily: fonts.sansSemiBold, fontSize: 12 },
  weekRow: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 235, 220, 0.1)',
  },
  cell: { flex: 1, height: CELL_HEIGHT, paddingHorizontal: 2, paddingVertical: 4 },
  day: { borderRadius: radius.sm, alignItems: 'center' },
  today: { backgroundColor: colors.primary },
  selected: {
    backgroundColor: 'rgba(240, 138, 128, 0.18)',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  pressed: { backgroundColor: 'rgba(255, 255, 255, 0.06)' },
  topNums: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 3,
  },
  big: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 20 },
  small: { fontFamily: fonts.sans, fontSize: 10, lineHeight: 13 },
  chip: {
    marginTop: 3,
    alignSelf: 'stretch',
    borderRadius: 4,
    paddingHorizontal: 3,
    paddingVertical: 2,
  },
  chipText: { fontFamily: fonts.sansMedium, fontSize: 9, lineHeight: 11, textAlign: 'center' },
  chipSpacer: { flex: 1 },
});
