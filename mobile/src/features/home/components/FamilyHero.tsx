import React, { useState } from 'react';
import { Image, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { AppText, Avatar } from '../../../shared/ui';
import { Candle, FallingHearts } from '../../../shared/ui/family/Ambient';
import { colors, fonts, iconSize, moods, radius, shadow, spacing, usePreferences } from '../../../shared/theme';
import type { DayMood } from '../../../shared/theme';
import type { FamilyMember } from '../../../shared/types/domain';

const HERO_DARK = require('../../../assets/brand/family-hero-dark.jpg');

/** Top and bottom of the hero's gradient for each kind of day (Dark Lacquer Glass). */
const SKY: Record<DayMood, [string, string]> = {
  ordinary: ['#33191F', '#241116'],
  birthday: ['#3B2814', '#26180C'],
  wedding: ['#421D24', '#291116'],
  holiday: ['#451D1B', '#2B1110'],
  memorial: ['#2B201D', '#1D1513'],
};

const MOOD_LINE: Record<DayMood, string> = {
  ordinary: 'Một ngày bình yên bên nhau',
  birthday: 'Hôm nay có sinh nhật trong nhà',
  wedding: 'Hôm nay là ngày cưới của nhà mình',
  holiday: 'Hôm nay là ngày lễ',
  memorial: 'Hôm nay là ngày giỗ, cả nhà cùng nhớ',
};

interface Props {
  mood: DayMood;
  familyName: string;
  memberCount: number;
  members: FamilyMember[];
  onSwitchFamily: () => void;
  onOpenMembers: () => void;
}

/** Card height, and the members strip along its bottom. */
const HEIGHT = 214;
const STRIP = 58;

/**
 * The family card at the top of Home: the family's name and faces on the left, the brand's
 * family illustration on the right, its sky tinted by the day (hearts on festive days, a candle on a giỗ).
 */
export function FamilyHero({ mood, familyName, memberCount, members, onSwitchFamily, onOpenMembers }: Props) {
  const { effectsEnabled } = usePreferences();
  const [w, setW] = useState(360);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);
  const m = moods[mood];
  const dark = mood === 'memorial';
  const ink = m.onBand;
  const muted = m.onBandMuted;
  const [top, bottom] = SKY[mood];
  const artH = HEIGHT - STRIP;
  const artW = Math.round(w * 0.62);
  const faces = members.slice(0, 4);

  return (
    <View style={[styles.card, shadow.card]} onLayout={onLayout}>
      <Svg style={StyleSheet.absoluteFill} width={w} height={HEIGHT} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Defs>
          <LinearGradient id="hero" x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor={top} />
            <Stop offset="1" stopColor={bottom} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={w} height={HEIGHT} fill="url(#hero)" />
      </Svg>

      {effectsEnabled && m.effect === 'petals' && <FallingHearts color={m.petal} height={HEIGHT} count={6} />}
      {dark ? (
        effectsEnabled && (
          <View style={styles.candle} pointerEvents="none">
            <Candle size={40} />
          </View>
        )
      ) : (
        <Image
          source={HERO_DARK}
          style={[styles.art, { width: artW, height: artH }]}
          resizeMode="cover"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      )}

      <View style={[styles.text, { width: dark ? w - 100 : Math.round(w * 0.56) }]}>
        <Pressable onPress={onSwitchFamily} accessibilityRole="button" accessibilityLabel={`Gia đình đang xem: ${familyName}. Đổi gia đình`} hitSlop={8} style={styles.nameRow}>
          <AppText style={[styles.name, { color: ink }]} numberOfLines={2}>
            {familyName}
          </AppText>
          <ChevronDown size={iconSize.sm} color={muted} />
        </Pressable>
        <AppText variant="caption" color={muted} numberOfLines={2}>
          {MOOD_LINE[mood]}
        </AppText>
      </View>

      {/* members strip: dark frosted glass band across the bottom */}
      <Pressable
        onPress={onOpenMembers}
        accessibilityRole="button"
        accessibilityLabel={`Xem ${memberCount} thành viên`}
        style={({ pressed }) => [styles.strip, pressed && styles.stripPressed]}
      >
        <View style={styles.stack}>
          {faces.map((f, i) => (
            <View key={f.id} style={[styles.face, i > 0 && styles.overlap, { zIndex: 10 - i }]}>
              <Avatar name={f.fullName} nickname={f.nickname} size={34} ring />
            </View>
          ))}
        </View>
        <AppText variant="label" color={colors.text} style={styles.flex}>
          {memberCount} thành viên
        </AppText>
        <ChevronRight size={iconSize.sm} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: HEIGHT,
    borderRadius: radius.xxl,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  art: { position: 'absolute', right: 0, bottom: STRIP },
  candle: { position: 'absolute', right: 36, top: 36 },
  text: { height: HEIGHT - STRIP, paddingLeft: spacing.xl, paddingRight: spacing.sm, gap: spacing.xs, justifyContent: 'center' },
  flex: { flex: 1 },
  strip: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: STRIP,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: 'rgba(18, 8, 10, 0.62)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 235, 220, 0.1)',
  },
  stripPressed: { opacity: 0.8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontFamily: fonts.display, fontSize: 21, lineHeight: 27, flexShrink: 1 },
  stack: { flexDirection: 'row' },
  face: { borderRadius: 20 },
  overlap: { marginLeft: -12 },
});
