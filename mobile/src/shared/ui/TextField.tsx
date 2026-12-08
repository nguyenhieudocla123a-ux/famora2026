import React, { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, TextInputInstance, TextInputProps, View } from 'react-native';
import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { playSound } from '../sound/soundEngine';
import { radius, spacing, touch, typography, usePreferences } from '../theme';
import { AppText } from './AppText';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  icon?: LucideIcon;
  error?: string;
  hint?: string;
  compact?: boolean;
}

/**
 * Labelled input with optional leading icon and automatic show/hide eye toggle
 * when `secureTextEntry` is enabled.
 */
export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextFieldInner(
  { label, icon: Icon, error, hint, multiline, compact = false, secureTextEntry, onFocus, onBlur, ...rest },
  ref,
) {
  const { palette } = usePreferences();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const iconColor = error ? palette.danger : focused ? palette.primary : palette.textSecondary;
  const showEye = Boolean(secureTextEntry);

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <AppText variant="label" color={palette.text}>
        {label}
      </AppText>
      <View
        style={[
          styles.inputBox,
          compact && styles.inputBoxCompact,
          { backgroundColor: palette.surfaceSunken },
          Boolean(error) && { borderWidth: 1, borderColor: palette.danger },
          multiline && styles.multilineBox,
        ]}
      >
        {Icon && (
          <View style={[styles.leftIcon, multiline && styles.leftIconMultiline]}>
            <Icon size={17} color={iconColor} />
          </View>
        )}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          placeholderTextColor={palette.placeholder}
          selectionColor={palette.primary}
          multiline={multiline}
          secureTextEntry={Boolean(secureTextEntry) && !revealed}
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
            { color: palette.text },
            multiline && styles.multilineInput,
          ]}
          {...rest}
        />
        {showEye && (
          <Pressable
            onPress={() => {
              playSound('tap', 0.6);
              setRevealed(r => !r);
            }}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            style={styles.eyeBtn}
          >
            {revealed ? (
              <Eye size={18} color={focused ? palette.primary : palette.textSecondary} />
            ) : (
              <EyeOff size={18} color={focused ? palette.primary : palette.textSecondary} />
            )}
          </Pressable>
        )}
      </View>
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
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touch.minHeight + 4,
    paddingLeft: spacing.md + 2,
    paddingRight: spacing.sm + 2,
    borderRadius: radius.md,
  },
  inputBoxCompact: {
    minHeight: 42,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs + 2,
  },
  leftIcon: {
    marginRight: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftIconMultiline: {
    marginTop: spacing.md,
  },
  input: {
    ...typography.body,
    flex: 1,
    paddingVertical: spacing.md,
  },
  inputCompact: {
    paddingVertical: spacing.sm,
  },
  multilineBox: { minHeight: 104, alignItems: 'flex-start' },
  multilineInput: { minHeight: 92, textAlignVertical: 'top' },
  eyeBtn: {
    padding: spacing.xs + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
