import React, { useState } from 'react';
import { Image, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { AppText, Avatar } from '../../../shared/ui';
import { Candle, FallingHearts } from '../../../shared/ui/family/Ambient';
import { fonts, iconSize, moods, radius, shadow, spacing, usePreferences } from '../../../shared/theme';
import type { DayMood } from '../../../shared/theme';
import type { FamilyMember } from '../../../shared/types/domain';

const HERO_DARK = require('../../../assets/brand/family-hero-dark.jpg');
const HERO_LIGHT = require('../../../assets/brand/family-hero-light.jpg');

/** Top and bottom of the hero's gradient for each kind of day. */
const SKY_DARK: Record<DayMood, [string, string]> = {
  ordinary: ['#33191F', '#241116'],
  birthday: ['#3B2814', '#26180C'],
  wedding: ['#421D24', '#291116'],
  holiday: ['#451D1B', '#2B1110'],
  memorial: ['#2B201D', '#1D1513'],
};

const SKY_LIGHT: Record<DayMood, [string, string]> = {
  ordinary: ['#FDF6EC', '#FAF1E4'],
  birthday: ['#FEF4E2', '#FBF0DA'],
  wedding: ['#FDF0F2', '#FAF3F4'],
  holiday: ['#FDF3EA', '#FAF0E4'],
  memorial: ['#F3EFEA', '#F8F5F0'],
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
 * The family card at the top of Home: uses custom dark lacquer art in Sơn Mài Đêm
 * and warm sunlit morning veranda art in Sắc Lam Ban Mai.
 */
export function FamilyHero({ mood, familyName, memberCount, members, onSwitchFamily, onOpenMembers }: Props) {
  const { effectsEnabled, palette, themeMode } = usePreferences();
  const [w, setW] = useState(360);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);
  const isLight = themeMode === 'light';
  const m = moods[mood];
  const isMemorial = mood === 'memorial';
  const ink = isLight ? '#1F2937' : m.onBand;
  const muted = isLight ? '#64594F' : m.onBandMuted;
  const [top, bottom] = (isLight ? SKY_LIGHT : SKY_DARK)[mood];
  const artH = HEIGHT - STRIP;
  const artW = isLight ? w : Math.round(w * 0.62);
  const cardBorder = isLight ? '#E6DDD0' : palette.border;
  const faces = members.slice(0, 4);

  return (
    <View
      style={[
        styles.card,
        !isLight && shadow.card,
        { backgroundColor: palette.surface, borderColor: cardBorder },
      ]}
      onLayout={onLayout}
    >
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
      {isMemorial ? (
        effectsEnabled && (
          <View style={styles.candle} pointerEvents="none">
            <Candle size={40} />
          </View>
        )
      ) : (
        <Image
          source={isLight ? HERO_LIGHT : HERO_DARK}
          style={[styles.art, { width: artW, height: artH }]}
          resizeMode="cover"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      )}

      <View style={[styles.text, { width: isMemorial ? w - 100 : Math.round(w * 0.54) }]}>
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

      {/* members strip across the bottom */}
      <Pressable
        onPress={onOpenMembers}
        accessibilityRole="button"
        accessibilityLabel={`Xem ${memberCount} thành viên`}
        style={({ pressed }) => [
          styles.strip,
          isLight ? styles.stripLight : styles.stripDark,
          pressed && styles.stripPressed,
        ]}
      >
        <View style={styles.stack}>
          {faces.map((f, i) => (
            <View key={f.id} style={[styles.face, i > 0 && styles.overlap, { zIndex: 10 - i }]}>
              <Avatar name={f.fullName} nickname={f.nickname} size={34} ring />
            </View>
          ))}
        </View>
        <AppText variant="label" color={isLight ? '#1F2937' : '#FAF2E8'} style={styles.flex}>
          {memberCount} thành viên
        </AppText>
        <ChevronRight size={iconSize.sm} color={isLight ? '#64594F' : '#E6D5C8'} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: HEIGHT,
    borderRadius: radius.xxl,
    overflow: 'hidden',
    borderWidth: 1,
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
    borderTopWidth: 1,
  },
  stripDark: {
    backgroundColor: 'rgba(18, 8, 10, 0.62)',
    borderTopColor: 'rgba(255, 235, 220, 0.1)',
  },
  stripLight: {
    backgroundColor: 'rgba(255, 252, 247, 0.93)',
    borderTopColor: '#EAE0D2',
  },
  stripPressed: { opacity: 0.8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontFamily: fonts.display, fontSize: 21, lineHeight: 27, flexShrink: 1 },
  stack: { flexDirection: 'row' },
  face: { borderRadius: 20 },
  overlap: { marginLeft: -12 },
});
