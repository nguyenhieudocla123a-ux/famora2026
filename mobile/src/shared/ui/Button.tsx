import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { iconSize, radius, spacing, touch, usePreferences } from '../theme';
import { playSound } from '../sound/soundEngine';
import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'gold';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  accessibilityHint?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon: Icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  accessibilityHint,
}: ButtonProps) {
  const { palette } = usePreferences();
  const p =
    variant === 'primary'
      ? { bg: palette.primary, pressed: palette.primaryPressed, fg: palette.textOnPrimary }
      : variant === 'gold'
        ? { bg: palette.gold, pressed: palette.goldBright, fg: palette.textOnPrimary }
        : variant === 'secondary'
        ? { bg: palette.surface, pressed: palette.surfaceSunken, fg: palette.text, border: palette.borderStrong }
        : variant === 'danger'
          ? { bg: palette.surface, pressed: palette.dangerSoft, fg: palette.danger, border: palette.danger }
          : { bg: 'transparent', pressed: palette.surfaceSunken, fg: palette.text };
  const inactive = disabled || loading;
  const handlePress = () => {
    playSound('tap', 0.8);
    onPress();
  };
  return (
    <Pressable
      onPress={handlePress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: pressed ? p.pressed : p.bg },
        p.border && { borderColor: p.border, borderWidth: 1 },
        fullWidth && styles.fullWidth,
        pressed && !inactive && styles.pressed,
        inactive && styles.inactive,
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? (
          <ActivityIndicator color={p.fg} />
        ) : (
          Icon && <Icon size={iconSize.sm + 2} color={p.fg} strokeWidth={2} />
        )}
        <AppText
          variant="label"
          color={p.fg}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          maxFontSizeMultiplier={1.15}
          style={styles.label}
        >
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touch.minHeight,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs + 2, flexShrink: 1 },
  label: { flexShrink: 1, textAlign: 'center' },
  fullWidth: { alignSelf: 'stretch' },
  pressed: { transform: [{ scale: 0.985 }] },
  inactive: { opacity: 0.55 },
});
