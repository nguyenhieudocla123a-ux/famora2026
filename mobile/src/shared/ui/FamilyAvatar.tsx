import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { usePreferences } from '../theme';
import { API_BASE_URL } from '../api/config';
import { tokenStore } from '../api/tokenStore';
import { AppText } from './AppText';

interface Props {
  name: string;
  /** The family's photo ("/api/families/3/photo?v=..."), or nothing for the first letter of the name. */
  avatarUrl?: string | null;
  size?: number;
  /** Ring in the surface colour, for an avatar that sits on artwork or a photo. */
  ring?: boolean;
}

/** First letter of the family's name ("Nhà họ Nguyễn" → "N"), keeping Vietnamese marks ("Ánh" → "Á"). */
function initial(name: string): string {
  const first = [...name.trim()][0];
  return first ? first.toLocaleUpperCase('vi') : '?';
}

/**
 * The family's own photo, or its first letter on the theme's soft wash when there is none (or it fails to load).
 * The photo is only for members, so it is fetched with the person's own sign-in, like a member's photo in Avatar.
 */
export function FamilyAvatar({ name, avatarUrl, size = 44, ring = false }: Props) {
  const { palette } = usePreferences();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = !!avatarUrl && avatarUrl.startsWith('/api/') && failedUrl !== avatarUrl;
  const token = tokenStore.getAccess();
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
      {showPhoto ? (
        <Image
          source={{ uri: API_BASE_URL + avatarUrl, headers: token ? { Authorization: `Bearer ${token}` } : undefined }}
          style={box}
          resizeMode="cover"
          onError={() => setFailedUrl(avatarUrl ?? null)}
        />
      ) : (
        <AppText
          variant="bodyStrong"
          color={palette.primary}
          style={{ fontSize: Math.round(size * 0.42), lineHeight: Math.round(size * 0.52) }}
        >
          {initial(name)}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  ring: { borderWidth: 2.5 },
});
