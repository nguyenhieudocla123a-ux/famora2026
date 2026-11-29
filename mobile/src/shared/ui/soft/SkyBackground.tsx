import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { usePreferences } from '../../theme';

function DriftingPetal({ index, color, height }: { index: number; color: string; height: number }) {
  const progress = useSharedValue(0);
  const seed = useMemo(
    () => ({
      left: (index * 31 + 12) % 88,
      size: 10 + ((index * 5) % 6),
      sway: 14 + ((index * 9) % 16),
      dur: 8000 + ((index * 1103) % 3500),
    }),
    [index],
  );

  useEffect(() => {
    progress.value = withDelay(
      index * 950,
      withRepeat(withTiming(1, { duration: seed.dur, easing: Easing.linear }), -1, false),
    );
  }, [index, progress, seed.dur]);

  const anim = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: (p < 0.12 ? p / 0.12 : p > 0.75 ? (1 - p) / 0.25 : 1) * 0.55,
      transform: [
        { translateY: -16 + p * (height * 0.72) },
        { translateX: Math.sin(p * Math.PI * 2.5) * seed.sway },
        { rotate: `${Math.sin(p * Math.PI * 2) * 35}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.petal, { left: `${seed.left}%` }, anim]}>
      <Svg width={seed.size} height={seed.size} viewBox="0 0 24 24">
        <Path d="M12 2C16.5 6 18 12.5 12 21C6 12.5 7.5 6 12 2Z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

/**
 * Pure transparent ambient overlay: avoids 8-bit dark gradient banding on Android while
 * rendering gentle drifting blossom petals when effects are enabled.
 */
export function SkyBackground({ height = 520 }: { height?: number }) {
  const { palette, effectsEnabled } = usePreferences();
  const reduced = useReducedMotion();

  if (!effectsEnabled || reduced) {
    return null;
  }

  return (
    <View
      style={[styles.wrap, { height }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: 6 }, (_, i) => (
        <DriftingPetal
          key={i}
          index={i}
          color={i % 2 === 0 ? palette.goldBright : palette.coral}
          height={height}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden' },
  petal: { position: 'absolute', top: 0 },
});
