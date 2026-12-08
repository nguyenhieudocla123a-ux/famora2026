import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { iconSize, spacing, touch, usePreferences } from '../theme';
import { AppText } from './AppText';

interface SectionHeaderProps {
  title: string;
  icon?: LucideIcon;
  iconColor?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function SectionHeader({ title, icon: Icon, iconColor, actionLabel, onAction }: SectionHeaderProps) {
  const { palette } = usePreferences();
  return (
    <View style={styles.row}>
      <View style={styles.title}>
        {Icon && <Icon size={iconSize.md} color={iconColor ?? palette.primary} strokeWidth={2} />}
        <AppText variant="title" accessibilityRole="header" style={styles.titleText}>
          {title}
        </AppText>
      </View>
      {actionLabel && onAction && (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={touch.hitSlop}
          style={styles.action}
        >
          <AppText variant="label" color={palette.accentText}>
            {actionLabel}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  title: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  titleText: { flexShrink: 1 },
  action: { flexShrink: 0, minHeight: touch.minHeight - 8, justifyContent: 'center', paddingLeft: spacing.sm },
});
