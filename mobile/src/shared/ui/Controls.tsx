import React from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { radius, spacing, touch, usePreferences } from '../theme';
import { playSound } from '../sound/soundEngine';
import { AppText } from './AppText';

interface Option<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedProps<T extends string | number> {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  accessibilityLabel: string;
}

/** Two to three mutually exclusive choices (e.g. Dương lịch / Âm lịch). */
export function Segmented<T extends string | number>({ options, value, onChange, accessibilityLabel }: SegmentedProps<T>) {
  const { palette } = usePreferences();
  return (
    <View
      style={[styles.segment, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
    >
      {options.map(o => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => {
              playSound('tap', 0.75);
              onChange(o.value);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            style={[styles.segmentItem, selected && { backgroundColor: palette.primary }]}
          >
            <AppText variant="label" color={selected ? palette.textOnPrimary : palette.textSecondary}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
}

/** Toggleable chip; selection is shown by fill AND a check mark. */
export function Chip({ label, selected, onPress, icon }: ChipProps) {
  const { palette } = usePreferences();
  return (
    <Pressable
      onPress={() => {
        playSound('tap', 0.75);
        onPress();
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: palette.borderStrong, backgroundColor: palette.surface },
        selected && { backgroundColor: palette.primary, borderColor: palette.primary },
        pressed && !selected && { backgroundColor: palette.surfaceSunken },
      ]}
    >
      {selected ? <Check size={16} color={palette.textOnPrimary} strokeWidth={2.5} /> : icon}
      <AppText variant="label" color={selected ? palette.textOnPrimary : palette.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

interface SwitchRowProps {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}

export function SwitchRow({ label, description, value, onChange }: SwitchRowProps) {
  const { palette } = usePreferences();
  return (
    <Pressable
      onPress={() => {
        playSound('tap', 0.75);
        onChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      accessibilityHint={description}
      style={styles.switchRow}
    >
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{label}</AppText>
        {description && (
          <AppText variant="caption" color={palette.textSecondary}>
            {description}
          </AppText>
        )}
      </View>
      <Switch
        value={value}
        onValueChange={next => {
          playSound('tap', 0.75);
          onChange(next);
        }}
        trackColor={{ false: palette.borderStrong, true: palette.primary }}
        thumbColor={palette.surface}
        importantForAccessibility="no"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  segment: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    borderWidth: 1,
    padding: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: touch.minHeight - 4,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    minHeight: touch.minHeight - 4,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.minHeight + 8,
    paddingVertical: spacing.sm,
  },
  flex: { flex: 1, minWidth: 0, gap: 2 },
});
