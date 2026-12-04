import React, { forwardRef, useState } from 'react';
import { StyleSheet, TextInput, TextInputInstance, TextInputProps, View } from 'react-native';
import { radius, spacing, touch, typography, usePreferences } from '../theme';
import { AppText } from './AppText';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string;
  hint?: string;
  compact?: boolean;
}

/** Labelled input: the label is always visible and the error sits right under its field. */
export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextFieldInner(
  { label, error, hint, multiline, compact = false, onFocus, onBlur, ...rest },
  ref,
) {
  const { palette } = usePreferences();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? palette.danger : focused ? palette.primary : palette.borderStrong;
  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <AppText variant="label" color={palette.text}>
        {label}
      </AppText>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        placeholderTextColor={palette.placeholder}
        selectionColor={palette.primary}
        multiline={multiline}
        maxFontSizeMultiplier={1.6}
        onFocus={e => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={e => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          compact && styles.inputCompact,
          { color: palette.text, backgroundColor: palette.surface, borderColor },
          focused || error ? styles.inputActive : null,
          multiline && styles.multiline,
        ]}
        {...rest}
      />
      {error ? (
        <AppText variant="caption" color={palette.danger} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={palette.textSecondary}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs + 2 },
  wrapCompact: { gap: spacing.xs },
  input: {
    ...typography.body,
    minHeight: touch.minHeight + 4,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  inputCompact: {
    minHeight: 40,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm,
  },
  inputActive: { borderWidth: 2 },
  multiline: { minHeight: 104, textAlignVertical: 'top' },
});
