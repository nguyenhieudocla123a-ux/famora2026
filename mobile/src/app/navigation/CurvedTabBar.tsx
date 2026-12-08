import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import type { LucideIcon } from 'lucide-react-native';
import { AppText } from '../../shared/ui';
import { fonts, spacing, usePreferences } from '../../shared/theme';
import { playSound } from '../../shared/sound/soundEngine';

export interface CurvedTabItemConfig {
  key: string;
  routeName: string;
  label: string;
  icon: LucideIcon;
  badgeCount?: number;
}

interface CurvedTabBarProps {
  items: CurvedTabItemConfig[];
  activeIndex: number;
  bottomInset: number;
  onSelect: (index: number) => void;
}

/**
 * Exact tangent-circle geometry (matching the liquid pill reference):
 * - Pill height = 58, full capsule radius = 29
 * - Floating orb diameter = 44 (R_b = 22), centered at cy = 2px below top edge (top = -20)
 * - Concentric cradle radius R_c = 27.5 (uniform 5.5px airy gap around the orb)
 * - Top shoulder convex fillet radius R_s = 11 (C^1-tangent to both y=0 and the R_c cradle!)
 */
const BAR_H = 58;
const BAR_RADIUS = 29;
const MARGIN_H = 18;
const PAD_X = 20;

const ORB_SIZE = 44;
const ORB_R = ORB_SIZE / 2; // 22
const ORB_CY = 2; // center Y relative to bar top (y = 0)
const ORB_TOP = ORB_CY - ORB_R; // -20 (half floating above, half nested in cradle)

const CRADLE_GAP = 5.5;
const R_C = ORB_R + CRADLE_GAP; // 27.5
const R_S = 11; // smooth convex shoulder radius

// Exact analytical tangent coordinates between shoulder circle (radius R_S) and cradle circle (radius R_C):
const DY = R_S - ORB_CY; // 9
const DIST = R_C + R_S; // 38.5
const DX = Math.sqrt(DIST * DIST - DY * DY); // ~37.433
const RATIO = R_C / DIST;
const TX = DX * RATIO; // ~26.738
const TY = ORB_CY + DY * RATIO; // ~8.429

const f = (n: number) => n.toFixed(2);

/**
 * Soft, fluid curved-cutout floating pill navigation bar with exact tangent circular shoulders,
 * zero harsh wire borders, soft diffused under-glow, and buoyant spring physics.
 */
export function CurvedTabBar({ items, activeIndex, bottomInset, onSelect }: CurvedTabBarProps) {
  const { width: screenW } = useWindowDimensions();
  const { palette, themeMode, appTheme } = usePreferences();
  const reduceMotion = useReducedMotion();

  const barWidth = Math.max(250, screenW - MARGIN_H * 2);
  const trackWidth = Math.max(170, barWidth - PAD_X * 2);
  const tabCount = Math.max(1, items.length);
  const slotW = trackWidth / tabCount;

  const centerFor = (index: number) => PAD_X + index * slotW + slotW / 2;

  const activeX = useSharedValue(centerFor(activeIndex));
  const orbScale = useSharedValue(1);
  const orbLift = useSharedValue(0);

  useEffect(() => {
    const target = centerFor(activeIndex);
    if (reduceMotion) {
      activeX.value = target;
      orbScale.value = 1;
      orbLift.value = 0;
    } else {
      activeX.value = withSpring(target, { damping: 22, stiffness: 185, mass: 0.88 });
      orbScale.value = withSequence(
        withTiming(0.9, { duration: 90 }),
        withSpring(1, { damping: 13, stiffness: 220 }),
      );
      orbLift.value = withSequence(
        withTiming(3, { duration: 85 }),
        withSpring(0, { damping: 12, stiffness: 200 }),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, barWidth, tabCount, reduceMotion]);

  const stripW = barWidth * 3;
  const cx = stripW / 2;

  // True C^1-continuous tangent circular-arc cutout path (no sharp Bezier kinks)
  const fillPath = [
    `M 0 0`,
    `L ${f(cx - DX)} 0`,
    `A ${R_S} ${R_S} 0 0 1 ${f(cx - TX)} ${f(TY)}`,
    `A ${R_C} ${R_C} 0 0 0 ${f(cx + TX)} ${f(TY)}`,
    `A ${R_S} ${R_S} 0 0 1 ${f(cx + DX)} 0`,
    `L ${f(stripW)} 0`,
    `L ${f(stripW)} ${BAR_H}`,
    `L 0 ${BAR_H}`,
    `Z`,
  ].join(' ');

  // Soft elevated pill surface (no harsh outline wire)
  const barBg =
    appTheme === 'dem_huyen'
      ? '#1A2434'
      : appTheme === 'ngoc_bich'
        ? '#172A24'
        : themeMode === 'dark'
          ? '#1E1F2E'
          : '#FFFFFF';

  // Luminous 3D orb gradient colors (Violet-to-Cyan glow on dark obsidian, crisp primary on light)
  const orbTopLeft =
    appTheme === 'son_mai' ? palette.primary : themeMode === 'dark' ? palette.goldBright : palette.primary;
  const orbMid =
    appTheme === 'son_mai' ? '#8E9BFF' : palette.primary;
  const orbBottomRight =
    appTheme === 'son_mai' ? palette.accent : themeMode === 'dark' ? palette.primaryPressed : palette.primaryDeep;

  const stripAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: activeX.value - cx }],
  }));

  const glowAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: activeX.value - 36 }],
  }));

  const orbAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: activeX.value - ORB_R },
      { translateY: orbLift.value },
      { scale: orbScale.value },
    ],
  }));

  const safeActive = items[Math.min(Math.max(0, activeIndex), items.length - 1)];
  const ActiveIcon = safeActive?.icon;
  const activeBadge = safeActive?.badgeCount ?? 0;

  return (
    <View
      style={[
        styles.outerWrap,
        { paddingBottom: Math.max(bottomInset, spacing.sm) + 4 },
      ]}
      pointerEvents="box-none"
    >
      <View style={[styles.barContainer, { width: barWidth }]}>
        {/* Clipped pill body with true circular-fillet liquid cradle */}
        <View
          style={[
            styles.pillClip,
            {
              width: barWidth,
              shadowOpacity: themeMode === 'dark' ? 0.38 : 0.12,
            },
          ]}
        >
          <Animated.View style={[styles.svgStrip, { width: stripW }, stripAnimStyle]} pointerEvents="none">
            <Svg width={stripW} height={BAR_H}>
              <Path d={fillPath} fill={barBg} />
            </Svg>
          </Animated.View>

          {/* Subtle delicate home-bar indicator */}
          <View
            pointerEvents="none"
            style={[
              styles.bottomGrip,
              {
                backgroundColor:
                  themeMode === 'dark' ? 'rgba(255, 245, 235, 0.11)' : 'rgba(43, 29, 23, 0.10)',
              },
            ]}
          />

          {/* Interactive tab slots */}
          <View style={[styles.slotsRow, { paddingHorizontal: PAD_X }]}>
            {items.map((item, idx) => {
              const focused = idx === activeIndex;
              const Icon = item.icon;
              const badge = item.badgeCount ?? 0;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => {
                    playSound('tab', 0.75);
                    onSelect(idx);
                  }}
                  style={styles.slot}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: focused }}
                  accessibilityLabel={item.label}
                >
                  {!focused && (
                    <View style={styles.inactiveIconWrap}>
                      <Icon color={palette.textSecondary} size={20} strokeWidth={1.85} />
                      {badge > 0 && (
                        <View style={[styles.badge, { backgroundColor: palette.accent }]}>
                          <AppText style={[styles.badgeText, { color: palette.textOnPrimary }]} maxFontSizeMultiplier={1}>
                            {badge > 9 ? '9+' : String(badge)}
                          </AppText>
                        </View>
                      )}
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Soft diffused ambient bloom right under the floating orb */}
        <Animated.View pointerEvents="none" style={[styles.orbBloom, glowAnimStyle]}>
          <Svg width={72} height={72}>
            <Defs>
              <RadialGradient id="orbAmbient" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={palette.primary} stopOpacity={themeMode === 'dark' ? '0.32' : '0.28'} />
                <Stop offset="55%" stopColor={palette.primary} stopOpacity={themeMode === 'dark' ? '0.11' : '0.10'} />
                <Stop offset="100%" stopColor={palette.primary} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx={36} cy={36} r={36} fill="url(#orbAmbient)" />
          </Svg>
        </Animated.View>

        {/* Luminous 3D floating orb nested concentrically inside the cradle */}
        {ActiveIcon && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.floatingOrb,
              { shadowColor: palette.primary },
              orbAnimStyle,
            ]}
          >
            <Svg width={ORB_SIZE} height={ORB_SIZE} style={StyleSheet.absoluteFill}>
              <Defs>
                <LinearGradient id="orbGrad" x1="15%" y1="10%" x2="85%" y2="92%">
                  <Stop offset="0%" stopColor={orbTopLeft} />
                  <Stop offset="52%" stopColor={orbMid} />
                  <Stop offset="100%" stopColor={orbBottomRight} />
                </LinearGradient>
              </Defs>
              <Circle cx={ORB_R} cy={ORB_R} r={ORB_R} fill="url(#orbGrad)" />
              {/* Delicate inner top-left specular rim so the orb feels tactile & soft */}
              <Circle
                cx={ORB_R}
                cy={ORB_R}
                r={ORB_R - 0.75}
                fill="none"
                stroke="rgba(255, 255, 255, 0.28)"
                strokeWidth={1}
              />
            </Svg>
            <ActiveIcon color={palette.textOnPrimary} size={20} strokeWidth={2.2} />
            {activeBadge > 0 && (
              <View style={[styles.activeBadge, { backgroundColor: palette.danger, borderColor: barBg }]}>
                <AppText style={[styles.badgeText, { color: palette.textOnPrimary }]} maxFontSizeMultiplier={1}>
                  {activeBadge > 9 ? '9+' : String(activeBadge)}
                </AppText>
              </View>
            )}
          </Animated.View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  barContainer: {
    height: BAR_H,
    position: 'relative',
  },
  pillClip: {
    height: BAR_H,
    borderRadius: BAR_RADIUS,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#000',
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  svgStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: BAR_H,
  },
  slotsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 4,
  },
  slot: {
    flex: 1,
    height: BAR_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveIconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbBloom: {
    position: 'absolute',
    top: ORB_CY - 36 + 7,
    left: 0,
    width: 72,
    height: 72,
  },
  floatingOrb: {
    position: 'absolute',
    top: ORB_TOP,
    left: 0,
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_R,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 14,
    shadowOpacity: 0.42,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  bottomGrip: {
    position: 'absolute',
    bottom: 6,
    alignSelf: 'center',
    width: 64,
    height: 3,
    borderRadius: 2,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 15,
    height: 15,
    paddingHorizontal: 3.5,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBadge: {
    position: 'absolute',
    top: -2,
    right: -3,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 9,
    lineHeight: 11,
  },
});
