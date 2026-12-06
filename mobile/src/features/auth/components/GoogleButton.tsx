import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AppText } from '../../../shared/ui';
import { radius, spacing, touch, usePreferences } from '../../../shared/theme';

/** Google's "G" mark, as its sign-in branding asks: the four colours, on white. */
function GoogleMark({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

interface GoogleButtonProps {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
}

/** "Tiếp tục với Google": outlined, the G mark on the left, same height as the app's buttons. */
export function GoogleButton({ onPress, loading = false, disabled = false, compact = false }: GoogleButtonProps) {
  const { palette, t } = usePreferences();
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel="Tiếp tục với Google"
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        compact && styles.baseCompact,
        {
          borderColor: palette.borderStrong,
          backgroundColor: pressed ? palette.surfaceSunken : palette.surface,
        },
        pressed && !inactive && styles.pressed,
        inactive && styles.inactive,
      ]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator color={palette.text} /> : <GoogleMark />}
        <AppText variant="bodyStrong" color={palette.text}>
          {t('authGoogleBtn')}
        </AppText>
      </View>
    </Pressable>
  );
}

/** A thin line with "hoặc" between the password form and the Google button. */
export function OrDivider() {
  const { palette, t } = usePreferences();
  return (
    <View style={styles.divider} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={[styles.line, { backgroundColor: palette.borderStrong }]} />
      <AppText variant="caption" color={palette.textSecondary}>
        {t('authOr')}
      </AppText>
      <View style={[styles.line, { backgroundColor: palette.borderStrong }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touch.minHeight + 4,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  baseCompact: {
    minHeight: 42,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pressed: { transform: [{ scale: 0.985 }] },
  inactive: { opacity: 0.6 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
});
