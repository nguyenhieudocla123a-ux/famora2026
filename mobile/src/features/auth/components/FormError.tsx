import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CircleAlert } from 'lucide-react-native';
import { AppText } from '../../../shared/ui';
import { radius, spacing, usePreferences } from '../../../shared/theme';

/** A server-side error under a form (wrong password, no connection), announced to screen readers. */
export function FormError({ message }: { message: string | null }) {
  const { palette } = usePreferences();
  if (!message) {
    return null;
  }
  return (
    <View style={[styles.box, { backgroundColor: palette.dangerSoft }]} accessibilityRole="alert" accessibilityLiveRegion="assertive">
      <CircleAlert size={20} color={palette.dangerText} />
      <AppText variant="body" color={palette.dangerText} style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    padding: spacing.md,
    borderRadius: radius.md,
  },
  text: { flex: 1 },
});
