import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { usePreferences } from '../theme';
import { avatarArt, avatarFor, type AvatarArt } from './soft/art';
import { API_BASE_URL } from '../api/config';
import { tokenStore } from '../api/tokenStore';

interface Props {
  name: string;
  /** Family nickname ("Bố", "Bà nội"), used to pick the right face. */
  nickname?: string;
  /** Force a face, e.g. for the signed-in user. */
  face?: AvatarArt;
  /** Saved avatarUrl: "preset:<key>", an uploaded photo ("/api/users/7/photo?v=...") or an "https://..." URL. */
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
  const isPhoto = !!avatarUrl && avatarUrl.startsWith('/api/') && !remoteFailed;
  const isRemote = !!avatarUrl && /^https?:\/\//i.test(avatarUrl) && !remoteFailed;
  const fallbackSrc = avatarArt[preset ?? face ?? avatarFor(name, nickname)];
  const token = tokenStore.getAccess();
  // an uploaded photo is only for the family: it is fetched with the person's own sign-in
  const src = isPhoto
    ? { uri: API_BASE_URL + avatarUrl, headers: token ? { Authorization: `Bearer ${token}` } : undefined }
    : isRemote
      ? { uri: avatarUrl! }
      : fallbackSrc;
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
