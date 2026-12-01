import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { AppText, EventTypeIcon } from '../../../shared/ui';
import { eventTypeStyles, fonts, radius, spacing, touch, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import { EventOccurrence, IsoDate } from '../../../shared/types/domain';
import { formatDayMonth, relativeDays, weekdayName } from '../../../shared/utils/date';
import { formatLunar } from '../../../shared/utils/lunarFormat';

interface EventRowProps {
  event: EventOccurrence;
  today: IsoDate;
  onPress: () => void;
  /** Show the date line (lists across days) or only time and place (a single day). */
  showDate?: boolean;
  /** Highlight private personal-calendar items when shown in a combined list. */
  isPersonal?: boolean;
}

export function EventRow({ event, today, onPress, showDate = true, isPersonal = false }: EventRowProps) {
  const { palette } = usePreferences();
  const type = eventTypeStyles[event.type];
  const when = [
    showDate ? `${weekdayName(event.date)} ${formatDayMonth(event.date)}` : null,
    event.lunar ? formatLunar(event.lunar) : null,
    event.startTime,
  ]
    .filter(Boolean)
    .join(' · ');
  const relative = relativeDays(today, event.date);
  const soon = relative === 'Hôm nay' || relative === 'Ngày mai';

  return (
    <Pressable
      onPress={() => {
        playSound('tap', 0.72);
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${isPersonal ? 'Cá nhân, ' : ''}${type.label}: ${event.title}, ${when}, ${relative}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <EventTypeIcon type={event.type} />
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <AppText variant="bodyStrong" numberOfLines={2} style={styles.titleText}>
            {event.title}
          </AppText>
          {isPersonal && (
            <View style={[styles.personalPill, { backgroundColor: palette.goldSoft, borderColor: palette.border }]}>
              <Lock size={10} color={palette.goldText} />
              <AppText style={[styles.personalPillText, { color: palette.goldText }]}>Cá nhân</AppText>
            </View>
          )}
        </View>
        <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
          {when || event.location}
        </AppText>
      </View>
      {showDate && (
        <AppText variant="label" color={soon ? palette.accentText : palette.textSecondary}>
          {relative}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.minHeight + 16,
    paddingVertical: spacing.sm,
  },
  pressed: { opacity: 0.7 },
  text: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  titleText: { flexShrink: 1 },
  personalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  personalPillText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 10,
    lineHeight: 13,
  },
});
