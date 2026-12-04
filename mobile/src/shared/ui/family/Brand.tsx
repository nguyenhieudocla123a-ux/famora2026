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
import Svg, { Circle } from 'react-native-svg';
import { fonts, usePreferences } from '../../theme';
import { AppText } from '../AppText';

const LOGO_DARK = require('../../../assets/brand/famora-logo-dark.jpg');

/** Generated Dark Lacquer & Gold Leaf Famora emblem. */
export function BrandEmblem({
  height = 56,
  glow = false,
  style,
}: {
  height?: number;
  glow?: boolean;
  style?: ViewStyle;
}) {
  const { palette, themeMode } = usePreferences();
  const r = Math.round(height * 0.28);
  const borderColor = glow && themeMode === 'dark' ? palette.goldBright : palette.borderStrong;
  return (
    <View
      style={[
        styles.emblemWrap,
        { width: height, height, borderRadius: r, borderColor },
        glow && themeMode === 'dark' && styles.emblemGlowShadow,
        style,
      ]}
      accessibilityLabel="Biểu tượng Famora"
    >
      <Image source={LOGO_DARK} style={{ width: height, height }} resizeMode="cover" />
    </View>
  );
}

/** Full Famora brand lockup with warm breathing golden aura & glowing wordmark. */
export function BrandLogo({ width = 210, style }: { width?: number; style?: ViewStyle }) {
  const { palette, effectsEnabled, themeMode } = usePreferences();
  const reduced = useReducedMotion();
  const emblemSize = Math.round(width * 0.44);
  const auraSize = Math.round(emblemSize * 1.85);
  const orbitRadius = Math.round(emblemSize * 0.66);

  const breathe = useSharedValue(0);
  const spin = useSharedValue(0);

  const animate = effectsEnabled && !reduced;
  const isDark = themeMode === 'dark';

  useEffect(() => {
    if (!animate) {
      return;
    }
    breathe.value = withRepeat(
      withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    spin.value = withRepeat(
      withTiming(1, { duration: 22000, easing: Easing.linear }),
      -1,
      false,
    );
  }, [animate, breathe, spin]);

  const orbitStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }],
  }));

  const lineGlowStyle = useAnimatedStyle(() => ({
    opacity: 0.78 + breathe.value * 0.22,
    transform: [{ scaleX: 0.94 + breathe.value * 0.1 }],
  }));

  return (
    <View style={[styles.logoWrap, { width }, style]} accessibilityLabel="Famora">
      <View style={[styles.emblemStage, { width: emblemSize, height: emblemSize }]}>
        {isDark && effectsEnabled && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.auraLayer,
              {
                width: auraSize,
                height: auraSize,
                left: (emblemSize - auraSize) / 2,
                top: (emblemSize - auraSize) / 2,
              },
              orbitStyle,
            ]}
          >
            <Svg width={auraSize} height={auraSize} viewBox={`0 0 ${auraSize} ${auraSize}`}>
              <Circle
                cx={auraSize / 2}
                cy={auraSize / 2}
                r={orbitRadius}
                stroke={palette.goldBright}
                strokeWidth={0.8}
                strokeOpacity={0.28}
                strokeDasharray="3 7"
                fill="none"
              />
              <Circle cx={auraSize / 2} cy={auraSize / 2 - orbitRadius} r={2.2} fill="#FFE6B3" />
              <Circle cx={auraSize / 2 + orbitRadius} cy={auraSize / 2} r={1.6} fill={palette.goldBright} opacity={0.8} />
              <Circle cx={auraSize / 2 - orbitRadius} cy={auraSize / 2} r={1.4} fill={palette.coral} opacity={0.75} />
            </Svg>
          </Animated.View>
        )}

        <BrandEmblem height={emblemSize} glow />
      </View>

      <AppText
        variant="display"
        color={palette.text}
        style={[
          styles.wordmark,
          { fontSize: Math.round(width * 0.16), lineHeight: Math.round(width * 0.2) },
          isDark && styles.wordmarkGlow,
        ]}
      >
        Famora
      </AppText>

      <Animated.View
        style={[
          styles.smileLine,
          { backgroundColor: isDark ? palette.goldBright : palette.gold },
          isDark && styles.smileGlow,
          lineGlowStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  emblemStage: { alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  auraLayer: { position: 'absolute' },
  emblemWrap: { overflow: 'hidden', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  emblemGlowShadow: {
    shadowColor: '#F3C979',
    shadowOpacity: 0.55,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  logoWrap: { alignItems: 'center', gap: 10 },
  wordmark: { fontFamily: fonts.display, letterSpacing: 1.2 },
  wordmarkGlow: {
    textShadowColor: 'rgba(235, 193, 118, 0.58)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },
  smileLine: { width: 44, height: 3.5, borderRadius: 2 },
  smileGlow: {
    shadowColor: '#F3C979',
    shadowOpacity: 0.7,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
});
