import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControlProps,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { spacing, usePreferences } from '../theme';
import { useKeyboardHeight } from './useKeyboardHeight';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  /** Edges to pad; screens under a native header or tab bar only need some of them. */
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  footer?: React.ReactNode;
  refreshControl?: React.ReactElement<RefreshControlProps>;
}

/** Page wrapper: theme background, safe areas, edge-to-edge keyboard avoidance, one horizontal gutter. */
export function Screen({
  children,
  scroll = true,
  edges = ['left', 'right', 'bottom'],
  contentStyle,
  footer,
  refreshControl,
}: ScreenProps) {
  const { palette } = usePreferences();
  const keyboardHeight = useKeyboardHeight();
  const androidKbPad = Platform.OS === 'android' ? keyboardHeight : 0;

  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        keyboardHeight > 0 && styles.contentKeyboardOpen,
        contentStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill, contentStyle]}>{children}</View>
  );
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.background }]} edges={edges}>
      <KeyboardAvoidingView
        style={[styles.fill, androidKbPad > 0 && { paddingBottom: androidKbPad }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {body}
        {footer && (
          <View style={[styles.footer, { borderTopColor: palette.border, backgroundColor: palette.background }]}>
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl + 16, gap: spacing.lg },
  contentKeyboardOpen: { paddingBottom: spacing.xxl + 48 },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderTopWidth: 1,
  },
});
