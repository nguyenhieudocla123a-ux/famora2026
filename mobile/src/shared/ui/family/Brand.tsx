import React, { useEffect } from 'react';
import { Image, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { fonts, usePreferences } from '../../theme';
import { AppText } from '../AppText';

const LOGO_LANTERN = require('../../../assets/brand/famora-logo-lantern.png');
const LANTERN_GLOW = require('../../../assets/brand/lantern-glow.png');
const LOGO_ASPECT = 546 / 495;

/** Traditional Vietnamese curved-roof & golden family lantern emblem. */
export function BrandEmblem({
  height = 56,
  glow = false,
  style,
}: {
  height?: number;
  glow?: boolean;
  style?: ViewStyle;
}) {
  const { themeMode } = usePreferences();
  const width = Math.round(height * LOGO_ASPECT);
  const glowSize = Math.round(Math.max(width, height) * 1.9);

  return (
    <View style={[styles.emblemWrap, { width, height }, style]} accessibilityLabel="Biểu tượng Famora">
      {glow && (
        <Image
          source={LANTERN_GLOW}
          style={[
            styles.glowImg,
            {
              width: glowSize,
              height: glowSize,
              left: (width - glowSize) / 2,
              top: (height - glowSize) / 2 + Math.round(height * 0.04),
              opacity: themeMode === 'dark' ? 0.92 : 0.45,
            },
          ]}
          resizeMode="contain"
        />
      )}
      <Image source={LOGO_LANTERN} style={{ width, height }} resizeMode="contain" />
    </View>
  );
}

const LOGO_FIREFLIES = [
  { dx: -0.58, dy: 0.16, size: 2.4, color: '#FFD166', phase: 0 },
  { dx: 0.56, dy: 0.24, size: 2.0, color: '#FFF3C4', phase: 0.4 },
  { dx: -0.48, dy: 0.78, size: 1.8, color: '#F5B951', phase: 0.75 },
  { dx: 0.52, dy: 0.74, size: 2.2, color: '#FFD166', phase: 0.2 },
] as const;

/** Full Famora brand lockup with warm luminous lantern glow & crisp wordmark. */
export function BrandLogo({ width = 210, style }: { width?: number; style?: ViewStyle }) {
  const { palette, effectsEnabled, themeMode } = usePreferences();
  const reduced = useReducedMotion();
  const emblemSize = Math.round(width * 0.56);
  const emblemW = Math.round(emblemSize * LOGO_ASPECT);
  const glowSize = Math.round(Math.max(emblemW, emblemSize) * 1.95);
  const isDark = themeMode === 'dark';

  const breathe = useSharedValue(0);
  const animate = effectsEnabled && !reduced;

  useEffect(() => {
    if (!animate) {
      return;
    }
    breathe.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [animate, breathe]);

  const glowAnimStyle = useAnimatedStyle(() => ({
    opacity: (isDark ? 0.78 : 0.4) + breathe.value * (isDark ? 0.22 : 0.12),
    transform: [{ scale: 0.95 + breathe.value * 0.08 }],
  }));

  const sparkEvenStyle = useAnimatedStyle(() => ({
    opacity: 0.3 + breathe.value * 0.65,
    transform: [{ translateY: -breathe.value * 4 }],
  }));

  const sparkOddStyle = useAnimatedStyle(() => ({
    opacity: 0.95 - breathe.value * 0.65,
    transform: [{ translateY: -(1 - breathe.value) * 4 }],
  }));

  const lineGlowStyle = useAnimatedStyle(() => ({
    opacity: 0.78 + breathe.value * 0.22,
    transform: [{ scaleX: 0.94 + breathe.value * 0.1 }],
  }));

  return (
    <View style={[styles.logoWrap, { width }, style]} accessibilityLabel="Famora">
      <View style={[styles.emblemStage, { width: emblemW, height: emblemSize }]}>
        <Animated.Image
          source={LANTERN_GLOW}
          pointerEvents="none"
          resizeMode="contain"
          style={[
            styles.glowImg,
            {
              width: glowSize,
              height: glowSize,
              left: (emblemW - glowSize) / 2,
              top: (emblemSize - glowSize) / 2 + Math.round(emblemSize * 0.04),
            },
            glowAnimStyle,
          ]}
        />

        {animate &&
          LOGO_FIREFLIES.map((f, idx) => (
            <Animated.View
              key={`lf-${idx}`}
              pointerEvents="none"
              style={[
                styles.sparkDot,
                {
                  left: Math.round(emblemW / 2 + f.dx * emblemW),
                  top: Math.round(f.dy * emblemSize),
                  width: f.size,
                  height: f.size,
                  borderRadius: f.size / 2,
                  backgroundColor: f.color,
                },
                idx % 2 === 0 ? sparkEvenStyle : sparkOddStyle,
              ]}
            />
          ))}

        <BrandEmblem height={emblemSize} />
      </View>

      <AppText
        variant="display"
        color={palette.text}
        style={[
          styles.wordmark,
          { fontSize: Math.round(width * 0.16), lineHeight: Math.round(width * 0.2) },
        ]}
      >
        Famora
      </AppText>

      <Animated.View
        style={[
          styles.smileLine,
          { backgroundColor: palette.gold || '#F5B951' },
          lineGlowStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  emblemStage: { alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  emblemWrap: { overflow: 'visible', alignItems: 'center', justifyContent: 'center' },
  glowImg: { position: 'absolute' },
  sparkDot: { position: 'absolute' },
  emblemGlowShadow: {
    shadowOpacity: 0.55,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  logoWrap: { alignItems: 'center', gap: 10 },
  wordmark: { fontFamily: fonts.display, letterSpacing: 1.2 },
  wordmarkGlow: {
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },
  smileLine: { width: 44, height: 3.5, borderRadius: 2 },
  smileGlow: {
    shadowOpacity: 0.7,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
});
