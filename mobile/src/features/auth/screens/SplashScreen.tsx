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
import Svg, { Circle } from 'react-native-svg';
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
        withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false),
      );
    }
  }, [delay, progress, reduced]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: reduced ? 0 : (1 - progress.value) * 0.45,
    transform: [{ scale: 0.9 + progress.value * 0.75 }],
  }));

  return <Animated.View style={[styles.pulseRing, { borderColor: color }, ringStyle]} pointerEvents="none" />;
}

export function SplashScreen() {
  const { palette, language } = usePreferences();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();

  const emblemScale = useSharedValue(reduced ? 1 : 0.78);
  const emblemOpacity = useSharedValue(reduced ? 1 : 0);
  const orbitDeg = useSharedValue(0);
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
    emblemOpacity.value = withTiming(1, { duration: 380, easing: Easing.out(Easing.quad) });
    emblemScale.value = withSpring(1, { damping: 11, stiffness: 150 });
    orbitDeg.value = withRepeat(withTiming(360, { duration: 9000, easing: Easing.linear }), -1, false);
    titleOpacity.value = withDelay(180, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
    titleY.value = withDelay(180, withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) }));
    smileScale.value = withDelay(360, withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) }));
    tagOpacity.value = withDelay(520, withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) }));
    barProgress.value = withTiming(1, { duration: 1150, easing: Easing.inOut(Easing.quad) });
  }, [barProgress, emblemOpacity, emblemScale, orbitDeg, reduced, smileScale, tagOpacity, titleOpacity, titleY]);

  const emblemStyle = useAnimatedStyle(() => ({
    opacity: emblemOpacity.value,
    transform: [{ scale: emblemScale.value }],
  }));

  const orbitStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbitDeg.value}deg` }],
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

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={styles.center}>
        <View style={styles.logoStage}>
          <PulseRing delay={0} color={palette.gold} />
          <PulseRing delay={750} color={palette.coral} />

          <Animated.View style={[styles.orbitWrap, orbitStyle]} pointerEvents="none">
            <Svg width={172} height={172} viewBox="0 0 172 172">
              <Circle
                cx={86}
                cy={86}
                r={76}
                stroke={palette.gold}
                strokeWidth={1}
                strokeOpacity={0.28}
                strokeDasharray="4 8"
                fill="none"
              />
              <Circle cx={86} cy={10} r={3.2} fill={palette.goldBright} />
              <Circle cx={162} cy={86} r={2.4} fill={palette.coral} />
              <Circle cx={86} cy={162} r={2.8} fill={palette.gold} />
              <Circle cx={10} cy={86} r={2.2} fill={palette.goldBright} opacity={0.75} />
            </Svg>
          </Animated.View>

          <Animated.View style={emblemStyle}>
            <BrandEmblem height={96} />
          </Animated.View>
        </View>

        <Animated.View style={[styles.wordBlock, titleStyle]}>
          <AppText variant="display" color={palette.text} style={styles.wordmark}>
            Famora
          </AppText>
        </Animated.View>

        <Animated.View style={[styles.smile, { backgroundColor: palette.goldBright }, smileStyle]} />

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
        <View style={styles.track}>
          <Animated.View style={[styles.fill, { backgroundColor: palette.goldBright }, barStyle]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
  logoStage: { width: 172, height: 172, alignItems: 'center', justifyContent: 'center' },
  pulseRing: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 1.5,
  },
  orbitWrap: { position: 'absolute', width: 172, height: 172, alignItems: 'center', justifyContent: 'center' },
  wordBlock: { marginTop: spacing.md },
  wordmark: { fontFamily: fonts.display, fontSize: 36, lineHeight: 44, letterSpacing: 1.4 },
  smile: { width: 52, height: 3.5, borderRadius: 2, marginTop: spacing.xs, transformOrigin: 'left' },
  tagline: { fontFamily: fonts.sansMedium, marginTop: spacing.md },
  bottomArea: { alignItems: 'center', paddingHorizontal: spacing.xxl },
  track: { width: 120, height: 3, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: 'rgba(255, 240, 220, 0.14)' },
  fill: { width: '100%', height: '100%', borderRadius: radius.pill, transformOrigin: 'left' },
});
