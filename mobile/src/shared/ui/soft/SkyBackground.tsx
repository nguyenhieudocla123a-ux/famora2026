import React, { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { usePreferences } from '../../theme';

/** Natural stellar colour temperatures for Đêm Xanh. */
const STAR_TINTS_NAVY = ['#FFF9F0', '#FFE3B3', '#DCE9FF', '#FFF3DF'] as const;

interface EffectProps {
  height: number;
  width: number;
}

/* ============================================================================
 * 1. ĐÊM XANH (dem_huyen) — Realistic Starry Night & Meteors
 * ========================================================================== */

function ScintillatingStar({ index, color, height }: { index: number; color: string; height: number }) {
  const shimmer = useSharedValue(0);
  const seed = useMemo(() => {
    const leftPct = 4 + ((index * 41 + 17) % 92);
    const topFrac = 0.03 + (((index * 59 + 11) % 76) / 100);
    const core = 1.5 + ((index * 5) % 4) * 0.35;
    const halo = core * 3.2;
    const dur = 1600 + ((index * 673) % 2400);
    const delay = (index * 290) % 2500;
    const baseAlpha = topFrac > 0.58 ? 0.25 : 0.45;
    const ampAlpha = topFrac > 0.58 ? 0.35 : 0.52;
    return { leftPct, top: Math.round(topFrac * height), core, halo, dur, delay, baseAlpha, ampAlpha };
  }, [index, height]);

  useEffect(() => {
    shimmer.value = withDelay(
      seed.delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: seed.dur, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.28, { duration: Math.round(seed.dur * 0.72), easing: Easing.inOut(Easing.quad) }),
          withTiming(0.86, { duration: Math.round(seed.dur * 0.55), easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: Math.round(seed.dur * 0.85), easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
  }, [shimmer, seed.delay, seed.dur]);

  const anim = useAnimatedStyle(() => ({
    opacity: seed.baseAlpha + shimmer.value * seed.ampAlpha,
  }));

  return (
    <Animated.View
      style={[
        styles.starCenter,
        { left: `${seed.leftPct}%`, top: seed.top, width: seed.halo, height: seed.halo },
        anim,
      ]}
    >
      <View
        style={{
          position: 'absolute',
          width: seed.halo,
          height: seed.halo,
          borderRadius: seed.halo / 2,
          backgroundColor: color,
          opacity: 0.18,
        }}
      />
      <View style={{ width: seed.core, height: seed.core, borderRadius: seed.core / 2, backgroundColor: color }} />
    </Animated.View>
  );
}

const BRIGHT_STARS = [
  { leftPct: 15, topFrac: 0.10, span: 14, dur: 2900, delay: 150 },
  { leftPct: 85, topFrac: 0.08, span: 16, dur: 3400, delay: 850 },
  { leftPct: 76, topFrac: 0.24, span: 12, dur: 2600, delay: 1400 },
  { leftPct: 22, topFrac: 0.29, span: 12, dur: 3700, delay: 500 },
] as const;

function DiffractionStar({ index, color, height }: { index: number; color: string; height: number }) {
  const pulse = useSharedValue(0);
  const cfg = BRIGHT_STARS[index % BRIGHT_STARS.length];
  const half = cfg.span / 2;

  useEffect(() => {
    pulse.value = withDelay(
      cfg.delay,
      withRepeat(withTiming(1, { duration: cfg.dur, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  }, [pulse, cfg.delay, cfg.dur]);

  const anim = useAnimatedStyle(() => ({
    opacity: 0.48 + pulse.value * 0.5,
    transform: [{ scale: 0.88 + pulse.value * 0.18 }],
  }));

  return (
    <Animated.View style={[styles.abs, { left: `${cfg.leftPct}%`, top: Math.round(cfg.topFrac * height) }, anim]}>
      <Svg width={cfg.span} height={cfg.span} viewBox={`0 0 ${cfg.span} ${cfg.span}`}>
        <Circle cx={half} cy={half} r={3.4} fill={color} opacity={0.18} />
        <Line x1={0.5} y1={half} x2={cfg.span - 0.5} y2={half} stroke={color} strokeWidth={0.65} strokeOpacity={0.55} />
        <Line x1={half} y1={0.5} x2={half} y2={cfg.span - 0.5} stroke={color} strokeWidth={0.65} strokeOpacity={0.55} />
        <Circle cx={half} cy={half} r={1.35} fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

function Meteor({
  startLeftPct,
  startTop,
  waitMs,
  color,
  gradId,
}: {
  startLeftPct: number;
  startTop: number;
  waitMs: number;
  color: string;
  gradId: string;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withSequence(
        withDelay(waitMs, withTiming(1, { duration: 560, easing: Easing.out(Easing.quad) })),
        withTiming(0, { duration: 0 }),
      ),
      -1,
      false,
    );
  }, [progress, waitMs]);

  const anim = useAnimatedStyle(() => {
    const p = progress.value;
    const alpha = p <= 0.01 ? 0 : p < 0.18 ? p / 0.18 : p > 0.55 ? (1 - p) / 0.45 : 1;
    return {
      opacity: alpha * 0.92,
      transform: [{ translateX: p * 210 }, { translateY: p * 118 }, { rotate: '29deg' }, { scaleX: 0.7 + p * 0.45 }],
    };
  });

  return (
    <Animated.View style={[styles.abs, { left: `${startLeftPct}%`, top: startTop }, anim]}>
      <Svg width={92} height={6} viewBox="0 0 92 6">
        <Defs>
          <LinearGradient id={gradId} x1="0%" y1="50%" x2="100%" y2="50%">
            <Stop offset="0%" stopColor={color} stopOpacity="0" />
            <Stop offset="55%" stopColor={color} stopOpacity="0.22" />
            <Stop offset="88%" stopColor="#FFF8EE" stopOpacity="0.78" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Line x1="0" y1="3" x2="89.5" y2="3" stroke={`url(#${gradId})`} strokeWidth="1.15" strokeLinecap="round" />
        <Circle cx="89.8" cy="3" r="1.25" fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

function StarryNightEffect({ width, height, reduced, amber }: EffectProps & { reduced: boolean; amber: string }) {
  const deepFieldStars = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => {
        const xFrac = ((i * 73 + 19) % 97) / 100;
        const yFrac = 0.02 + (((i * 47 + 13) % 84) / 100);
        const r = 0.55 + ((i * 3) % 4) * 0.22;
        const fade = yFrac > 0.6 ? (1 - yFrac) / 0.4 : 1;
        const opacity = (0.14 + ((i * 11) % 5) * 0.06) * fade;
        const color = STAR_TINTS_NAVY[i % STAR_TINTS_NAVY.length];
        return { cx: Math.round(xFrac * width), cy: Math.round(yFrac * height), r, opacity, color };
      }),
    [width, height],
  );

  return (
    <>
      <Svg width={width} height={height} style={styles.abs}>
        {deepFieldStars.map((s, i) => (
          <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={s.color} opacity={s.opacity} />
        ))}
      </Svg>
      {!reduced && (
        <>
          {Array.from({ length: 16 }, (_, i) => (
            <ScintillatingStar key={`scint-${i}`} index={i} color={STAR_TINTS_NAVY[i % STAR_TINTS_NAVY.length]} height={height} />
          ))}
          {BRIGHT_STARS.map((_, i) => (
            <DiffractionStar key={`diff-${i}`} index={i} color={i % 2 === 0 ? amber : STAR_TINTS_NAVY[0]} height={height} />
          ))}
          <Meteor startLeftPct={8} startTop={Math.round(height * 0.06)} waitMs={3600} color={amber} gradId="meteorReal1" />
          <Meteor startLeftPct={44} startTop={Math.round(height * 0.14)} waitMs={9800} color={STAR_TINTS_NAVY[2]} gradId="meteorReal2" />
        </>
      )}
    </>
  );
}

/* ============================================================================
 * 2. SƠN MÀI ĐÊM (son_mai) — Rising Warm Gold Dust & Fireflies
 * ========================================================================== */

const GOLD_DUST_PALETTE = ['#FFE5B4', '#DFBA78', '#E0A458', '#F7D288'] as const;

function RisingGoldEmber({ index, color, height }: { index: number; color: string; height: number }) {
  const progress = useSharedValue(0);
  const seed = useMemo(() => {
    const leftPct = 6 + ((index * 37 + 13) % 88);
    const core = 2 + ((index * 5) % 4) * 0.55; // 2.0 .. 3.65px
    const halo = core * 3.4;
    const sway = 8 + ((index * 7) % 14);
    const dur = 6800 + ((index * 977) % 4200);
    const delay = (index * 520) % 5200;
    const riseSpan = height * (0.48 + (index % 3) * 0.14);
    const startY = Math.round(height * (0.62 + ((index * 19) % 28) / 100));
    return { leftPct, core, halo, sway, dur, delay, riseSpan, startY };
  }, [index, height]);

  useEffect(() => {
    progress.value = withDelay(
      seed.delay,
      withRepeat(withTiming(1, { duration: seed.dur, easing: Easing.linear }), -1, false),
    );
  }, [progress, seed.delay, seed.dur]);

  const anim = useAnimatedStyle(() => {
    const p = progress.value;
    const fade = p < 0.15 ? p / 0.15 : p > 0.72 ? (1 - p) / 0.28 : 1;
    const flicker = 0.72 + 0.28 * Math.sin(p * Math.PI * 5);
    return {
      opacity: fade * flicker * 0.78,
      transform: [
        { translateY: -p * seed.riseSpan },
        { translateX: Math.sin(p * Math.PI * 2.2) * seed.sway },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.starCenter,
        { left: `${seed.leftPct}%`, top: seed.startY, width: seed.halo, height: seed.halo },
        anim,
      ]}
    >
      <View
        style={{
          position: 'absolute',
          width: seed.halo,
          height: seed.halo,
          borderRadius: seed.halo / 2,
          backgroundColor: color,
          opacity: 0.2,
        }}
      />
      <View style={{ width: seed.core, height: seed.core, borderRadius: seed.core / 2, backgroundColor: color }} />
    </Animated.View>
  );
}

function LacquerGoldEffect({ height }: { height: number }) {
  return (
    <>
      {Array.from({ length: 18 }, (_, i) => (
        <RisingGoldEmber
          key={`ember-${i}`}
          index={i}
          color={GOLD_DUST_PALETTE[i % GOLD_DUST_PALETTE.length]}
          height={height}
        />
      ))}
    </>
  );
}

/* ============================================================================
 * 3. THANH NGỌC (ngoc_bich) — Drifting Bamboo Leaves in Morning Breeze
 * ========================================================================== */

const BAMBOO_TINTS = ['#0C775C', '#2E9B79', '#6CB89D', '#C98E26'] as const;

function DriftingBambooLeaf({ index, color, height }: { index: number; color: string; height: number }) {
  const progress = useSharedValue(0);
  const seed = useMemo(() => {
    const leftPct = 4 + ((index * 33 + 9) % 86);
    const size = 13 + ((index * 5) % 6);
    const driftX = 34 + ((index * 11) % 28);
    const sway = 10 + ((index * 7) % 10);
    const dur = 8200 + ((index * 1051) % 3400);
    const delay = (index * 950) % 6400;
    return { leftPct, size, driftX, sway, dur, delay };
  }, [index]);

  useEffect(() => {
    progress.value = withDelay(
      seed.delay,
      withRepeat(withTiming(1, { duration: seed.dur, easing: Easing.linear }), -1, false),
    );
  }, [progress, seed.delay, seed.dur]);

  const anim = useAnimatedStyle(() => {
    const p = progress.value;
    const fade = p < 0.12 ? p / 0.12 : p > 0.76 ? (1 - p) / 0.24 : 1;
    return {
      opacity: fade * 0.42,
      transform: [
        { translateY: -18 + p * (height * 0.72) },
        { translateX: p * seed.driftX + Math.sin(p * Math.PI * 2.4) * seed.sway },
        { rotate: `${25 + Math.sin(p * Math.PI * 2) * 28}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.abs, { left: `${seed.leftPct}%`, top: 0 }, anim]}>
      <Svg width={seed.size} height={seed.size} viewBox="0 0 24 24">
        {/* Slender bamboo leaf silhouette */}
        <Path d="M12 2 C15.2 7.5 15.2 16.5 12 22 C8.8 16.5 8.8 7.5 12 2 Z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

function JadeBambooEffect({ height }: { height: number }) {
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <DriftingBambooLeaf key={`leaf-${i}`} index={i} color={BAMBOO_TINTS[i % BAMBOO_TINTS.length]} height={height} />
      ))}
    </>
  );
}

/* ============================================================================
 * 4. GIẤY DÓ (giay_do) — Peach & Apricot Blossom Petals
 * ========================================================================== */

function DriftingBlossomPetal({ index, color, height }: { index: number; color: string; height: number }) {
  const progress = useSharedValue(0);
  const seed = useMemo(() => {
    const leftPct = 6 + ((index * 31 + 12) % 88);
    const size = 10 + ((index * 5) % 6);
    const sway = 14 + ((index * 9) % 16);
    const dur = 8000 + ((index * 1103) % 3500);
    const delay = (index * 950) % 6000;
    return { leftPct, size, sway, dur, delay };
  }, [index]);

  useEffect(() => {
    progress.value = withDelay(
      seed.delay,
      withRepeat(withTiming(1, { duration: seed.dur, easing: Easing.linear }), -1, false),
    );
  }, [progress, seed.delay, seed.dur]);

  const anim = useAnimatedStyle(() => {
    const p = progress.value;
    const fade = p < 0.12 ? p / 0.12 : p > 0.75 ? (1 - p) / 0.25 : 1;
    return {
      opacity: fade * 0.52,
      transform: [
        { translateY: -16 + p * (height * 0.72) },
        { translateX: Math.sin(p * Math.PI * 2.5) * seed.sway },
        { rotate: `${Math.sin(p * Math.PI * 2) * 35}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.abs, { left: `${seed.leftPct}%`, top: 0 }, anim]}>
      <Svg width={seed.size} height={seed.size} viewBox="0 0 24 24">
        <Path d="M12 2C16.5 6 18 12.5 12 21C6 12.5 7.5 6 12 2Z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

function PaperBlossomEffect({ height, gold, coral }: { height: number; gold: string; coral: string }) {
  return (
    <>
      {Array.from({ length: 7 }, (_, i) => (
        <DriftingBlossomPetal key={`petal-${i}`} index={i} color={i % 2 === 0 ? gold : coral} height={height} />
      ))}
    </>
  );
}

/* ============================================================================
 * Main adaptive ambient layer
 * ========================================================================== */

/**
 * Adaptive ambient layer matched to the active theme:
 * - Đêm Xanh (`dem_huyen`): Realistic starry night & meteors
 * - Sơn Mài Đêm (`son_mai`): Rising warm gold lacquer dust & fireflies
 * - Thanh Ngọc (`ngoc_bich`): Drifting bamboo leaves in morning breeze
 * - Giấy Dó (`giay_do`): Drifting peach & apricot blossom petals
 */
export function SkyBackground({ height = 520 }: { height?: number }) {
  const { palette, effectsEnabled, appTheme } = usePreferences();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();

  if (!effectsEnabled) {
    return null;
  }

  return (
    <View
      style={[styles.wrap, { height }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {appTheme === 'dem_huyen' && (
        <StarryNightEffect width={width} height={height} reduced={reduced} amber={palette.goldBright} />
      )}
      {appTheme === 'son_mai' && !reduced && <LacquerGoldEffect height={height} />}
      {appTheme === 'ngoc_bich' && !reduced && <JadeBambooEffect height={height} />}
      {appTheme === 'giay_do' && !reduced && (
        <PaperBlossomEffect height={height} gold={palette.goldBright} coral={palette.coral} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden' },
  abs: { position: 'absolute' },
  starCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
