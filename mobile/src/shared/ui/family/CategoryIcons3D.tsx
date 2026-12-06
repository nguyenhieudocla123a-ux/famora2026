import React from 'react';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export interface CategoryIcon3DProps {
  size?: number;
}

/** 3D glossy calendar icon (Lịch cả nhà) inspired by soft clay/3D icon style. */
export function Icon3DFamilyCalendar({ size = 34 }: CategoryIcon3DProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="calBody" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="75%" stopColor="#F1F4F9" />
          <Stop offset="100%" stopColor="#DCE3EE" />
        </LinearGradient>
        <LinearGradient id="calTop" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFB649" />
          <Stop offset="100%" stopColor="#E67E22" />
        </LinearGradient>
        <LinearGradient id="calRing" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#E2E8F0" />
          <Stop offset="100%" stopColor="#94A3B8" />
        </LinearGradient>
      </Defs>
      {/* Soft shadow */}
      <Ellipse cx="24" cy="43" rx="15" ry="2.6" fill="#000000" opacity="0.24" />
      {/* 3D depth edge */}
      <Rect x="7" y="12" width="34" height="30" rx="8" fill="#CBD5E1" />
      {/* Main white card */}
      <Rect x="7" y="10" width="34" height="29" rx="8" fill="url(#calBody)" />
      {/* Top orange-amber header */}
      <Path d="M7 18 C7 13.6 10.6 10 15 10 L33 10 C37.4 10 41 13.6 41 18 L41 20 L7 20 Z" fill="url(#calTop)" />
      {/* Specular shine on header */}
      <Path d="M12 12.5 L36 12.5" stroke="#FFF3DB" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
      {/* Binding rings */}
      <Rect x="15" y="6" width="4" height="8" rx="2" fill="url(#calRing)" />
      <Rect x="29" y="6" width="4" height="8" rx="2" fill="url(#calRing)" />
      {/* Date dots */}
      <Circle cx="16" cy="26" r="2.2" fill="#94A3B8" />
      <Circle cx="24" cy="26" r="2.2" fill="#F59E0B" />
      <Circle cx="32" cy="26" r="2.2" fill="#94A3B8" />
      <Circle cx="16" cy="33" r="2.2" fill="#94A3B8" />
      <Circle cx="24" cy="33" r="2.2" fill="#94A3B8" />
      <Circle cx="32" cy="33" r="2.2" fill="#EF4444" />
    </Svg>
  );
}

/** 3D metallic amber padlock icon (Lịch cá nhân). */
export function Icon3DPersonalLock({ size = 34 }: CategoryIcon3DProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="lockBody" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFD269" />
          <Stop offset="55%" stopColor="#F59E0B" />
          <Stop offset="100%" stopColor="#C26A0A" />
        </LinearGradient>
        <LinearGradient id="lockShackle" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#F1F5F9" />
          <Stop offset="100%" stopColor="#94A3B8" />
        </LinearGradient>
      </Defs>
      <Ellipse cx="24" cy="43" rx="13" ry="2.5" fill="#000000" opacity="0.24" />
      {/* Shackle */}
      <Path
        d="M16 21 V15 C16 10.6 19.6 7 24 7 C28.4 7 32 10.6 32 15 V21"
        stroke="url(#lockShackle)"
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* 3D base edge */}
      <Rect x="10" y="21" width="28" height="21" rx="7" fill="#9A4E06" />
      {/* Main amber body */}
      <Rect x="10" y="19" width="28" height="20.5" rx="7" fill="url(#lockBody)" />
      {/* Top highlight */}
      <Path d="M15 21.5 L33 21.5" stroke="#FFF4D6" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
      {/* Keyhole */}
      <Circle cx="24" cy="28" r="2.8" fill="#4A2504" />
      <Rect x="22.6" y="29" width="2.8" height="5" rx="1.4" fill="#4A2504" />
    </Svg>
  );
}

/** 3D ritual prayer book + golden star badge (Văn khấn). */
export function Icon3DRitualBook({ size = 34 }: CategoryIcon3DProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="bookPage" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor="#E2E8F0" />
        </LinearGradient>
        <LinearGradient id="bookCover" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#34D399" />
          <Stop offset="100%" stopColor="#059669" />
        </LinearGradient>
        <LinearGradient id="badgeGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFE066" />
          <Stop offset="100%" stopColor="#EA8C00" />
        </LinearGradient>
      </Defs>
      <Ellipse cx="23" cy="43" rx="14" ry="2.4" fill="#000000" opacity="0.24" />
      {/* Back cover depth */}
      <Rect x="10" y="9" width="25" height="32" rx="5" fill="#047857" />
      {/* Cover */}
      <Rect x="10" y="7" width="25" height="31.5" rx="5" fill="url(#bookCover)" />
      {/* Ivory sheet */}
      <Rect x="14" y="10" width="18" height="25" rx="3" fill="url(#bookPage)" />
      {/* Text lines */}
      <Rect x="17" y="15" width="12" height="2.4" rx="1.2" fill="#94A3B8" />
      <Rect x="17" y="20" width="9" height="2.4" rx="1.2" fill="#CBD5E1" />
      <Rect x="17" y="25" width="10" height="2.4" rx="1.2" fill="#CBD5E1" />
      {/* 3D golden badge */}
      <Circle cx="34" cy="33" r="8" fill="#B45309" />
      <Circle cx="34" cy="32" r="8" fill="url(#badgeGold)" />
      <Path
        d="M34 27.5 L35.3 30.3 L38.4 30.7 L36.1 32.8 L36.7 35.8 L34 34.3 L31.3 35.8 L31.9 32.8 L29.6 30.7 L32.7 30.3 Z"
        fill="#FFFFFF"
      />
    </Svg>
  );
}

/** 3D festive gift box icon with golden ribbon (Ngày lễ). */
export function Icon3DHolidays({ size = 34 }: CategoryIcon3DProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="giftBox" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FF7566" />
          <Stop offset="55%" stopColor="#E11D48" />
          <Stop offset="100%" stopColor="#9F1239" />
        </LinearGradient>
        <LinearGradient id="giftLid" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FF8A7A" />
          <Stop offset="100%" stopColor="#BE123C" />
        </LinearGradient>
        <LinearGradient id="giftRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFE57F" />
          <Stop offset="100%" stopColor="#D97706" />
        </LinearGradient>
      </Defs>
      {/* Soft shadow */}
      <Ellipse cx="24" cy="43.5" rx="14" ry="2.4" fill="#000000" opacity="0.24" />
      {/* Box body */}
      <Rect x="10" y="21" width="28" height="20" rx="5" fill="#881337" />
      <Rect x="10" y="19.5" width="28" height="20" rx="5" fill="url(#giftBox)" />
      {/* Lid */}
      <Rect x="7.5" y="14.5" width="33" height="7.5" rx="3.2" fill="#9F1239" />
      <Rect x="7.5" y="13.5" width="33" height="7" rx="3.2" fill="url(#giftLid)" />
      {/* Specular shine on lid */}
      <Path d="M11 15.5 L37 15.5" stroke="#FFD5CF" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
      {/* Vertical golden ribbon */}
      <Rect x="21.2" y="13.5" width="5.6" height="26" rx="1" fill="url(#giftRibbon)" />
      {/* Bow loops */}
      <Path
        d="M24 13.5 C20.5 7 14 7.5 14.5 11.5 C15 14 20 14 24 13.5 Z"
        fill="url(#giftRibbon)"
      />
      <Path
        d="M24 13.5 C27.5 7 34 7.5 33.5 11.5 C33 14 28 14 24 13.5 Z"
        fill="url(#giftRibbon)"
      />
      <Circle cx="24" cy="13" r="2.6" fill="#FDE047" />
    </Svg>
  );
}
