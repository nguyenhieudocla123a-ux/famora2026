import React from 'react';
import { StyleSheet, View, ViewProps, ViewStyle } from 'react-native';
import { radius, shadow, spacing, usePreferences } from '../theme';
import { PressScale } from './soft/PressScale';

interface CardProps extends ViewProps {
  onPress?: () => void;
  accessibilityLabel?: string;
  tone?: 'default' | 'highlight' | 'primary';
  style?: ViewStyle;
}

export function Card({ onPress, accessibilityLabel, tone = 'default', style, children, ...rest }: CardProps) {
  const { palette } = usePreferences();
  const toneStyle =
    tone === 'highlight'
      ? { backgroundColor: palette.highlightSoft, borderColor: palette.highlight }
      : tone === 'primary'
        ? { backgroundColor: palette.primary, borderColor: palette.primary }
        : { backgroundColor: palette.surface, borderColor: palette.border };

  const base = [styles.card, toneStyle, style];
  if (!onPress) {
    return (
      <View style={base} {...rest}>
        {children}
      </View>
    );
  }
  return (
    <PressScale onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={base} {...rest}>
      {children}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    ...shadow.card,
  },
});
