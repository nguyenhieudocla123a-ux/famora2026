import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Check, X } from 'lucide-react-native';
import { playSound } from '../sound/soundEngine';
import { fonts, radius, spacing, usePreferences } from '../theme';
import { AppText } from './AppText';

export type ActionHudState = 'idle' | 'loading' | 'success' | 'error';

interface ActionHudProps {
  state: ActionHudState;
  label: string;
  subLabel?: string;
}

const BURST_ANGLES = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324] as const;

/**
 * Center Glass HUD overlay:
 * - Loading: dual-arc Violet & Lantern-Gold SVG orbit spinner with trailing nodes
 * - Success: emerald check ring with radiating celebration burst rays
 */
export function ActionHud({ state, label, subLabel }: ActionHudProps) {
  const { palette, themeMode } = usePreferences();
  const isDark = themeMode === 'dark';
  const reduced = useReducedMotion();

  const spinDeg = useSharedValue(0);
  const popScale = useSharedValue(1);
  const burstProg = useSharedValue(0);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (state === 'loading' && !reduced) {
      spinDeg.value = 0;
      spinDeg.value = withRepeat(withTiming(360, { duration: 1150, easing: Easing.linear }), -1, false);
    }
    if (state === 'success') {
      popScale.value = reduced ? 1 : 0.55;
      burstProg.value = reduced ? 1 : 0;
      if (!reduced) {
        popScale.value = withSpring(1, { damping: 11, stiffness: 210 });
        burstProg.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) });
      }
    }
    if (state === 'error') {
      popScale.value = reduced ? 1 : 0.7;
      shakeX.value = 0;
      if (!reduced) {
        popScale.value = withSpring(1, { damping: 12, stiffness: 220 });
        shakeX.value = withSequence(
          withTiming(-6, { duration: 55 }),
          withTiming(6, { duration: 55 }),
          withTiming(-4, { duration: 50 }),
          withTiming(4, { duration: 50 }),
          withTiming(0, { duration: 45 }),
        );
      }
    }
  }, [burstProg, popScale, reduced, shakeX, spinDeg, state]);

  const spinAnim = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinDeg.value}deg` }],
  }));

  const checkAnim = useAnimatedStyle(() => ({
    transform: [{ scale: popScale.value }],
  }));

  const errorAnim = useAnimatedStyle(() => ({
    transform: [{ scale: popScale.value }, { translateX: shakeX.value }],
  }));

  const burstAnim = useAnimatedStyle(() => ({
    opacity: reduced ? 0.65 : 1 - burstProg.value * 0.35,
    transform: [{ scale: reduced ? 1 : 0.72 + burstProg.value * 0.34 }],
  }));

  const burstLines = useMemo(
    () =>
      BURST_ANGLES.map((deg, idx) => {
        const rad = (deg * Math.PI) / 180;
        const inner = idx % 2 === 0 ? 31 : 33;
        const outer = idx % 2 === 0 ? 41 : 38;
        return {
          x1: 46 + Math.cos(rad) * inner,
          y1: 46 + Math.sin(rad) * inner,
          x2: 46 + Math.cos(rad) * outer,
          y2: 46 + Math.sin(rad) * outer,
        };
      }),
    [],
  );

  if (state === 'idle') {
    return null;
  }

  const isSuccess = state === 'success';
  const isError = state === 'error';
  const borderColor = isSuccess
    ? isDark
      ? 'rgba(74, 222, 128, 0.52)'
      : palette.success
    : isError
      ? isDark
        ? 'rgba(251, 113, 133, 0.55)'
        : palette.danger
      : isDark
        ? 'rgba(255, 255, 255, 0.18)'
        : palette.borderStrong;

  const fallbackSub = isSuccess ? 'Đã hoàn tất thao tác' : isError ? 'Vui lòng kiểm tra lại' : 'Vui lòng chờ giây lát...';
  const bottomTintColor = isSuccess ? palette.success : isError ? palette.danger : palette.primary;
  const bottomGlowEnd = isSuccess ? palette.success : isError ? palette.danger : '#FFD166';

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View
        style={[styles.backdrop, { backgroundColor: palette.scrim }]}
        accessibilityViewIsModal
        accessibilityLiveRegion="polite"
      >
        <View
          style={[
            styles.box,
            {
              backgroundColor: isDark ? 'rgba(28, 29, 44, 0.92)' : palette.surface,
              borderColor,
            },
          ]}
        >
          {/* Glossy diagonal glass sheen + bottom luminous tint */}
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <LinearGradient id="hudGlassSheen" x1="0%" y1="0%" x2="85%" y2="100%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={isDark ? '0.24' : '0.35'} />
                <Stop offset="32%" stopColor="#FFFFFF" stopOpacity={isDark ? '0.07' : '0.10'} />
                <Stop offset="65%" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop
                  offset="100%"
                  stopColor={bottomTintColor}
                  stopOpacity={isDark ? '0.22' : '0.08'}
                />
              </LinearGradient>
              <LinearGradient id="hudBottomGlow" x1="50%" y1="35%" x2="50%" y2="100%">
                <Stop offset="0%" stopColor={bottomTintColor} stopOpacity="0" />
                <Stop offset="100%" stopColor={bottomGlowEnd} stopOpacity={isDark ? '0.18' : '0.08'} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width="100%" height="100%" rx={24} fill="url(#hudGlassSheen)" />
            <Rect x={0} y={0} width="100%" height="100%" rx={24} fill="url(#hudBottomGlow)" />
            <Line x1={20} y1={1} x2={194} y2={1} stroke="#FFFFFF" strokeOpacity={isDark ? 0.36 : 0.6} strokeWidth={1.2} />
          </Svg>

          <View style={styles.visualStage}>
            {isSuccess ? (
              <>
                <Animated.View style={[styles.burstWrap, burstAnim]} pointerEvents="none">
                  <Svg width={96} height={96} viewBox="0 0 96 96">
                    {burstLines.map((pt, i) => (
                      <Line
                        key={`ray-${i}`}
                        x1={pt.x1 + 2}
                        y1={pt.y1 + 2}
                        x2={pt.x2 + 2}
                        y2={pt.y2 + 2}
                        stroke={i % 3 === 0 ? '#FFD166' : palette.success}
                        strokeWidth={i % 2 === 0 ? 2.4 : 1.6}
                        strokeLinecap="round"
                      />
                    ))}
                  </Svg>
                </Animated.View>
                <Animated.View
                  style={[
                    styles.successRingWrap,
                    checkAnim,
                  ]}
                >
                  <Svg width={68} height={68} viewBox="0 0 68 68" style={StyleSheet.absoluteFill}>
                    <Circle cx={34} cy={34} r={28} stroke={palette.success} strokeOpacity={0.25} strokeWidth={10} fill="none" />
                    <Circle
                      cx={34}
                      cy={34}
                      r={28}
                      stroke={palette.success}
                      strokeWidth={3.5}
                      fill={isDark ? 'rgba(20, 48, 38, 0.85)' : palette.successSoft}
                    />
                  </Svg>
                  <Check size={28} color={palette.success} strokeWidth={3.2} />
                </Animated.View>
              </>
            ) : isError ? (
              <Animated.View style={[styles.successRingWrap, errorAnim]}>
                <Svg width={68} height={68} viewBox="0 0 68 68" style={StyleSheet.absoluteFill}>
                  <Circle cx={34} cy={34} r={28} stroke={palette.danger} strokeOpacity={0.25} strokeWidth={10} fill="none" />
                  <Circle
                    cx={34}
                    cy={34}
                    r={28}
                    stroke={palette.danger}
                    strokeWidth={3.5}
                    fill={isDark ? 'rgba(56, 27, 39, 0.88)' : palette.dangerSoft}
                  />
                </Svg>
                <X size={28} color={palette.danger} strokeWidth={3.2} />
              </Animated.View>
            ) : (
              <Animated.View style={[styles.spinnerWrap, spinAnim]}>
                <Svg width={88} height={88} viewBox="0 0 88 88">
                  <Defs>
                    <LinearGradient id="arcViolet" x1="0%" y1="100%" x2="100%" y2="0%">
                      <Stop offset="0%" stopColor={palette.primary} stopOpacity="0.2" />
                      <Stop offset="100%" stopColor={palette.primary} stopOpacity="1" />
                    </LinearGradient>
                    <LinearGradient id="arcGold" x1="0%" y1="0%" x2="100%" y2="100%">
                      <Stop offset="0%" stopColor="#FFD166" stopOpacity="1" />
                      <Stop offset="100%" stopColor="#F5B951" stopOpacity="0.25" />
                    </LinearGradient>
                  </Defs>
                  {/* Base recessed ring */}
                  <Circle
                    cx={44}
                    cy={44}
                    r={28}
                    stroke={isDark ? '#FFFFFF' : palette.textSecondary}
                    strokeOpacity={0.14}
                    strokeWidth={5}
                    fill="none"
                  />
                  {/* Soft neon halo under arcs */}
                  <Circle
                    cx={44}
                    cy={44}
                    r={28}
                    stroke={palette.primary}
                    strokeOpacity={0.22}
                    strokeWidth={11}
                    strokeLinecap="round"
                    strokeDasharray="62 114"
                    strokeDashoffset={0}
                    fill="none"
                  />
                  <Circle
                    cx={44}
                    cy={44}
                    r={28}
                    stroke="#FFD166"
                    strokeOpacity={0.2}
                    strokeWidth={11}
                    strokeLinecap="round"
                    strokeDasharray="62 114"
                    strokeDashoffset={-88}
                    fill="none"
                  />
                  {/* Crisp Violet & Gold arcs */}
                  <Circle
                    cx={44}
                    cy={44}
                    r={28}
                    stroke="url(#arcViolet)"
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeDasharray="62 114"
                    strokeDashoffset={0}
                    fill="none"
                  />
                  <Circle
                    cx={44}
                    cy={44}
                    r={28}
                    stroke="url(#arcGold)"
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeDasharray="62 114"
                    strokeDashoffset={-88}
                    fill="none"
                  />
                  {/* Outer thin orbit + glowing dots */}
                  <Circle
                    cx={44}
                    cy={44}
                    r={36}
                    stroke={palette.primary}
                    strokeOpacity={0.32}
                    strokeWidth={1.3}
                    strokeDasharray="46 180"
                    strokeDashoffset={16}
                    fill="none"
                  />
                  <Circle cx={11} cy={58} r={3.2} fill={palette.primary} />
                  <Circle cx={77} cy={30} r={3.2} fill="#FFD166" />
                </Svg>
              </Animated.View>
            )}
          </View>

          <View style={styles.textBlock}>
            <AppText variant="bodyStrong" align="center" color={palette.text} style={styles.titleText}>
              {label}
            </AppText>
            <AppText variant="caption" align="center" color={palette.textSecondary}>
              {subLabel ?? fallbackSub}
            </AppText>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/**
 * Coordinates the Center Glass HUD lifecycle for async form submissions and confirmations.
 */
export function useActionHud() {
  const [hudState, setHudState] = useState<ActionHudState>('idle');
  const [hudLabel, setHudLabel] = useState('');
  const [hudSubLabel, setHudSubLabel] = useState<string | undefined>(undefined);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    },
    [],
  );

  const startLoading = useCallback((message: string, subMessage?: string) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setHudLabel(message);
    setHudSubLabel(subMessage);
    setHudState('loading');
  }, []);

  const showSuccess = useCallback((message: string, delayMs = 780, subMessage?: string) => {
    playSound('success', 0.8);
    setHudLabel(message);
    setHudSubLabel(subMessage);
    setHudState('success');
    return new Promise<void>(resolve => {
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        setHudState('idle');
        resolve();
      }, delayMs);
    });
  }, []);

  const showError = useCallback((message: string, delayMs = 1100, subMessage?: string) => {
    playSound('mo', 0.65);
    setHudLabel(message);
    setHudSubLabel(subMessage);
    setHudState('error');
    return new Promise<void>(resolve => {
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        setHudState('idle');
        resolve();
      }, delayMs);
    });
  }, []);

  const resetHud = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setHudState('idle');
  }, []);

  return { hudState, hudLabel, hudSubLabel, startLoading, showSuccess, showError, resetHud };
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  box: {
    width: 214,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    gap: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 14,
  },
  visualStage: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinnerWrap: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstWrap: {
    position: 'absolute',
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successRingWrap: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    gap: 3,
    alignItems: 'center',
  },
  titleText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
  },
});
