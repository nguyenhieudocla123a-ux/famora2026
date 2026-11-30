import React from 'react';
import { StyleSheet, View } from 'react-native';
import { eventTypeStyles, iconSize, radius, spacing, usePreferences } from '../theme';
import { EventType, FamilyRole } from '../types/domain';
import { AppText } from './AppText';

const ROLE_LABELS: Record<FamilyRole, string> = {
  OWNER: 'Chủ nhà',
  ADMIN: 'Quản trị',
  MEMBER: 'Thành viên',
};

export const roleLabel = (role: FamilyRole) => ROLE_LABELS[role];

export function RoleBadge({ role }: { role: FamilyRole }) {
  const { palette } = usePreferences();
  const s =
    role === 'OWNER'
      ? { bg: palette.highlightSoft, fg: palette.highlightText }
      : role === 'ADMIN'
        ? { bg: palette.primarySoft, fg: palette.primary }
        : { bg: palette.surfaceSunken, fg: palette.textSecondary };
  return (
    <View style={[styles.pill, { backgroundColor: s.bg }]}>
      <AppText variant="caption" color={s.fg}>
        {ROLE_LABELS[role]}
      </AppText>
    </View>
  );
}

export function EventTypeBadge({ type }: { type: EventType }) {
  const s = eventTypeStyles[type];
  const Icon = s.icon;
  return (
    <View style={[styles.pill, styles.row, { backgroundColor: s.soft }]}>
      <Icon size={iconSize.sm - 2} color={s.color} strokeWidth={2} />
      <AppText variant="caption" color={s.color}>
        {s.label}
      </AppText>
    </View>
  );
}

/** Square icon tile used at the start of event rows. */
export function EventTypeIcon({ type, size = 44 }: { type: EventType; size?: number }) {
  const s = eventTypeStyles[type];
  const Icon = s.icon;
  return (
    <View
      style={[styles.tile, { width: size, height: size, backgroundColor: s.soft }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Icon size={size * 0.5} color={s.color} strokeWidth={2} />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  tile: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
