import React from 'react';
import { StyleSheet, Text, TextProps } from 'react-native';
import { typography, TypographyVariant, usePreferences } from '../theme';

interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

/** All text in the app goes through AppText so fonts, theme color, and fontScale stay consistent. */
export function AppText({
  variant = 'body',
  color,
  align,
  style,
  ...rest
}: AppTextProps) {
  const { fontScale, palette } = usePreferences();
  const baseTypo = typography[variant];
  const scaled =
    fontScale === 1
      ? baseTypo
      : {
          ...baseTypo,
          fontSize: Math.round((baseTypo.fontSize ?? 16) * fontScale),
          lineHeight: Math.round((baseTypo.lineHeight ?? 24) * fontScale),
        };

  return (
    <Text
      maxFontSizeMultiplier={1.6}
      style={[scaled, { color: color ?? palette.text }, align && { textAlign: align }, styles.base, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: { includeFontPadding: false },
});
