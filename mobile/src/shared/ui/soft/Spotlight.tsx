import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

/**
 * Pure vector warm top glow + soft rays for dark mode:
 * zero JPEG/PNG compression banding, instant Fast Refresh, and crisp dark background below.
 */
export function Spotlight({ reduced, height = 300 }: { reduced: boolean; height?: number }) {
  const { width } = useWindowDimensions();
  const t = useSharedValue(0);

  useEffect(() => {
    if (!reduced) {
      t.value = withRepeat(withTiming(1, { duration: 7000, easing: Easing.inOut(Easing.sin) }), -1, true);
    }
  }, [reduced, t]);

  const anim = useAnimatedStyle(() => ({
    opacity: 0.85 + t.value * 0.15,
  }));

  const cx = width / 2;

  return (
    <Animated.View
      style={[styles.wrap, { height }, anim]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <RadialGradient id="topAmbient" cx="50%" cy="0%" rx="62%" ry="82%">
            <Stop offset="0%" stopColor="#E6B973" stopOpacity="0.24" />
            <Stop offset="42%" stopColor="#C99D54" stopOpacity="0.10" />
            <Stop offset="78%" stopColor="#8C5E2A" stopOpacity="0.03" />
            <Stop offset="100%" stopColor="#170C0F" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="rayFade" x1="50%" y1="0%" x2="50%" y2="100%">
            <Stop offset="0%" stopColor="#F2CFA0" stopOpacity="0.16" />
            <Stop offset="55%" stopColor="#C99D54" stopOpacity="0.05" />
            <Stop offset="100%" stopColor="#C99D54" stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {/* Soft radial lamp glow at the top center */}
        <Rect x="0" y="0" width={width} height={height} fill="url(#topAmbient)" />

        {/* Subtle volumetric beams radiating from top center */}
        <Polygon
          points={`${cx - 18},0 ${cx + 18},0 ${cx + width * 0.14},${height * 0.88} ${cx - width * 0.14},${height * 0.88}`}
          fill="url(#rayFade)"
        />
        <Polygon
          points={`${cx - 28},0 ${cx - 4},0 ${cx - width * 0.12},${height * 0.82} ${cx - width * 0.34},${height * 0.82}`}
          fill="url(#rayFade)"
        />
        <Polygon
          points={`${cx + 4},0 ${cx + 28},0 ${cx + width * 0.34},${height * 0.82} ${cx + width * 0.12},${height * 0.82}`}
          fill="url(#rayFade)"
        />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden' },
});
