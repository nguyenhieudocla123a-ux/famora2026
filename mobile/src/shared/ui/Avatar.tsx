import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { usePreferences } from '../theme';
import { avatarArt, avatarFor, type AvatarArt } from './soft/art';

interface Props {
  name: string;
  /** Family nickname ("Bố", "Bà nội"), used to pick the right face. */
  nickname?: string;
  /** Force a face, e.g. for the signed-in user. */
  face?: AvatarArt;
  /** Saved avatarUrl from backend: supports "preset:<key>" or "https://..." URLs. */
  avatarUrl?: string | null;
  size?: number;
  /** White ring, for avatars that overlap in a stack. */
  ring?: boolean;
}

function resolvePreset(avatarUrl?: string | null): AvatarArt | undefined {
  if (!avatarUrl || !avatarUrl.startsWith('preset:')) return undefined;
  const key = avatarUrl.slice('preset:'.length) as AvatarArt;
  return key in avatarArt ? key : undefined;
}

/** Illustrated family face or user-chosen avatar URL. */
export function Avatar({ name, nickname, face, avatarUrl, size = 44, ring = false }: Props) {
  const { palette } = usePreferences();
  const [remoteFailed, setRemoteFailed] = useState(false);
  const preset = resolvePreset(avatarUrl);
  const isRemote = !!avatarUrl && /^https?:\/\//i.test(avatarUrl) && !remoteFailed;
  const fallbackSrc = avatarArt[preset ?? face ?? avatarFor(name, nickname)];
  const src = isRemote ? { uri: avatarUrl! } : fallbackSrc;
  const box = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View
      style={[
        styles.base,
        { backgroundColor: palette.primarySoft },
        box,
        ring && [styles.ring, { borderColor: palette.surface }],
      ]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Image source={src} style={box} resizeMode="cover" onError={() => setRemoteFailed(true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden' },
  ring: { borderWidth: 2.5 },
});
