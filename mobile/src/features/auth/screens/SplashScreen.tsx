import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../../shared/ui';
import { BrandEmblem } from '../../../shared/ui/family/Brand';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';

function PulseRing({ delay, color }: { delay: number; color: string }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!reduced) {
      progress.value = withDelay(
        delay,
        withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false),
      );
    }
  }, [delay, progress, reduced]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: reduced ? 0 : (1 - progress.value) * 0.42,
    transform: [{ scale: 0.88 + progress.value * 0.78 }],
  }));

  return <Animated.View style={[styles.pulseRing, { borderColor: color }, ringStyle]} pointerEvents="none" />;
}

function LanternSpark({
  x,
  y,
  size,
  delay,
  color,
}: {
  x: number;
  y: number;
  size: number;
  delay: number;
  color: string;
}) {
  const reduced = useReducedMotion();
  const drift = useSharedValue(0);

  useEffect(() => {
    if (!reduced) {
      drift.value = withDelay(
        delay,
        withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true),
      );
    }
  }, [delay, drift, reduced]);

  const sparkStyle = useAnimatedStyle(() => ({
    opacity: reduced ? 0.4 : 0.25 + drift.value * 0.65,
    transform: [{ translateY: -drift.value * 14 }, { scale: 0.8 + drift.value * 0.35 }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.sparkDot,
        { left: x, top: y, width: size, height: size, borderRadius: size / 2, backgroundColor: color },
        sparkStyle,
      ]}
    />
  );
}

export function SplashScreen() {
  const { palette, language } = usePreferences();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();

  const emblemScale = useSharedValue(reduced ? 1 : 0.76);
  const emblemOpacity = useSharedValue(reduced ? 1 : 0);
  const lanternSway = useSharedValue(0);
  const titleY = useSharedValue(reduced ? 0 : 14);
  const titleOpacity = useSharedValue(reduced ? 1 : 0);
  const smileScale = useSharedValue(reduced ? 1 : 0);
  const tagOpacity = useSharedValue(reduced ? 1 : 0);
  const barProgress = useSharedValue(reduced ? 1 : 0.15);

  useEffect(() => {
    playSound('splash', 0.7);
  }, []);

  useEffect(() => {
    if (reduced) {
      return;
    }
    emblemOpacity.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) });
    emblemScale.value = withSpring(1, { damping: 12, stiffness: 140 });
    lanternSway.value = withRepeat(
      withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    titleOpacity.value = withDelay(180, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
    titleY.value = withDelay(180, withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) }));
    smileScale.value = withDelay(360, withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) }));
    tagOpacity.value = withDelay(520, withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) }));
    barProgress.value = withTiming(1, { duration: 1150, easing: Easing.inOut(Easing.quad) });
  }, [
    barProgress,
    emblemOpacity,
    emblemScale,
    lanternSway,
    reduced,
    smileScale,
    tagOpacity,
    titleOpacity,
    titleY,
  ]);

  const emblemStyle = useAnimatedStyle(() => ({
    opacity: emblemOpacity.value,
    transform: [
      { scale: emblemScale.value },
      { rotate: `${(lanternSway.value - 0.5) * 2.4}deg` },
    ],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const smileStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: smileScale.value }],
  }));

  const tagStyle = useAnimatedStyle(() => ({
    opacity: tagOpacity.value,
  }));

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: barProgress.value }],
  }));

  const tagline = language === 'en' ? 'Keeping warm family days' : 'Giữ trọn ngày sum vầy';
  const warmGold = palette.goldBright || '#FFD166';
  const amberGold = palette.gold || '#F5B951';
  const crimsonAccent = '#E14D3B';

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={styles.center}>
        <View style={styles.logoStage}>
          <PulseRing delay={0} color={amberGold} />
          <PulseRing delay={850} color={crimsonAccent} />

          <LanternSpark x={24} y={64} size={2.6} delay={0} color={warmGold} />
          <LanternSpark x={158} y={56} size={2.2} delay={450} color="#FFF3C4" />
          <LanternSpark x={18} y={136} size={2.0} delay={900} color={amberGold} />
          <LanternSpark x={164} y={132} size={2.6} delay={1350} color={warmGold} />

          <Animated.View style={emblemStyle}>
            <BrandEmblem height={124} glow />
          </Animated.View>
        </View>

        <Animated.View style={[styles.wordBlock, titleStyle]}>
          <AppText variant="display" color={palette.text} style={styles.wordmark}>
            Famora
          </AppText>
        </Animated.View>

        <Animated.View style={[styles.smile, { backgroundColor: amberGold }, smileStyle]} />

        <Animated.View style={tagStyle}>
          <AppText variant="body" color={palette.textSecondary} align="center" style={styles.tagline}>
            {tagline}
          </AppText>
        </Animated.View>
      </View>

      <View
        style={[styles.bottomArea, { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.lg }]}
        accessibilityLabel="Đang mở Famora"
      >
        <View style={[styles.track, { backgroundColor: palette.surface }]}>
          <Animated.View style={[styles.fill, barStyle]}>
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="splashBarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <Stop offset="0%" stopColor={warmGold} />
                  <Stop offset="55%" stopColor={crimsonAccent} />
                  <Stop offset="100%" stopColor={palette.primary} />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width="100%" height="100%" fill="url(#splashBarGrad)" />
            </Svg>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
  logoStage: { width: 190, height: 190, alignItems: 'center', justifyContent: 'center' },
  pulseRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1.5,
  },
  sparkDot: { position: 'absolute' },
  wordBlock: { marginTop: spacing.sm },
  wordmark: { fontFamily: fonts.display, fontSize: 38, lineHeight: 46, letterSpacing: 1.4 },
  smile: { width: 52, height: 3.5, borderRadius: 2, marginTop: spacing.xs, transformOrigin: 'left' },
  tagline: { fontFamily: fonts.sansMedium, marginTop: spacing.md },
  bottomArea: { alignItems: 'center', paddingHorizontal: spacing.xxl },
  track: { width: 120, height: 3, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: 'rgba(255, 240, 220, 0.14)' },
  fill: { width: '100%', height: '100%', borderRadius: radius.pill, transformOrigin: 'left' },
});
