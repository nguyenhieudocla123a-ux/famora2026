import React from 'react';
import { Image, StyleSheet, View, ViewStyle } from 'react-native';
import { fonts, usePreferences } from '../../theme';
import { AppText } from '../AppText';

const LOGO_DARK = require('../../../assets/brand/famora-logo-dark.jpg');

/** Generated Dark Lacquer & Gold Leaf Famora emblem. */
export function BrandEmblem({ height = 56, style }: { height?: number; style?: ViewStyle }) {
  const { palette } = usePreferences();
  const r = Math.round(height * 0.28);
  return (
    <View
      style={[
        styles.emblemWrap,
        { width: height, height, borderRadius: r, borderColor: palette.borderStrong },
        style,
      ]}
      accessibilityLabel="Biểu tượng Famora"
    >
      <Image source={LOGO_DARK} style={{ width: height, height }} resizeMode="cover" />
    </View>
  );
}

/** Full Famora brand lockup (generated emblem + crisp ivory wordmark). */
export function BrandLogo({ width = 210, style }: { width?: number; style?: ViewStyle }) {
  const { palette } = usePreferences();
  const emblemSize = Math.round(width * 0.44);
  return (
    <View style={[styles.logoWrap, { width }, style]} accessibilityLabel="Famora">
      <BrandEmblem height={emblemSize} />
      <AppText
        variant="display"
        color={palette.text}
        style={[styles.wordmark, { fontSize: Math.round(width * 0.16), lineHeight: Math.round(width * 0.2) }]}
      >
        Famora
      </AppText>
      <View style={[styles.smileLine, { backgroundColor: palette.gold }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  emblemWrap: { overflow: 'hidden', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  logoWrap: { alignItems: 'center', gap: 10 },
  wordmark: { fontFamily: fonts.display, letterSpacing: 1.2 },
  smileLine: { width: 44, height: 3.5, borderRadius: 2 },
});
