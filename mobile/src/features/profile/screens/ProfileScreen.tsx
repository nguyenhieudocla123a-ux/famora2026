import React, { useState } from 'react';
import { Alert, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Camera,
  FileText,
  Images,
  KeyRound,
  LogOut,
  MessageSquareHeart,
  Pencil,
  Settings,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react-native';
import { launchCamera, launchImageLibrary, type ImagePickerResponse } from 'react-native-image-picker';
import { AppText, Avatar, Button, Card, Divider, ListRow } from '../../../shared/ui';
import { APP_VERSION } from '../../../shared/config/appInfo';
import { useKeyboardHeight } from '../../../shared/ui/useKeyboardHeight';
import { iconSize, radius, spacing, usePreferences } from '../../../shared/theme';
import { avatarArt, type AvatarArt } from '../../../shared/ui/soft/art';
import { formatDate } from '../../../shared/utils/date';
import { playSound } from '../../../shared/sound/soundEngine';
import { runAction } from '../../../shared/api/runAction';
import { useSession } from '../../../app/session/SessionContext';
import type { RootStackParamList } from '../../../app/navigation/types';
import { useUpdateProfileMutation, useUploadPhotoMutation } from '../api/profileApi';

const AVATAR_PRESETS: Array<{ key: AvatarArt; label: string }> = [
  { key: 'bo', label: 'Bố' },
  { key: 'me', label: 'Mẹ' },
  { key: 'ong', label: 'Ông' },
  { key: 'ba', label: 'Bà' },
  { key: 'conTrai', label: 'Con trai' },
  { key: 'conGai', label: 'Con gái' },
];

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, families, signOut } = useSession();
  const { palette, t } = usePreferences();
  const keyboardHeight = useKeyboardHeight();
  const androidKbPad = Platform.OS === 'android' ? keyboardHeight : 0;
  const [updateProfile, { isLoading: savingAvatar }] = useUpdateProfileMutation();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [uploadPhoto, { isLoading: uploading }] = useUploadPhotoMutation();
  const busy = savingAvatar || uploading;

  if (!user) {
    return null;
  }

  const saveAvatar = async (nextUrl: string) => {
    playSound('tap');
    await runAction(async () => {
      await updateProfile({
        fullName: user.fullName,
        dateOfBirth: user.dateOfBirth,
        avatarUrl: nextUrl,
      }).unwrap();
      setPickerOpen(false);
    });
  };

  /** The picker shrinks the photo to 512 px first, so the upload is a few dozen KB. */
  const PHOTO_OPTIONS = {
    mediaType: 'photo',
    maxWidth: 512,
    maxHeight: 512,
    quality: 0.8,
    includeBase64: true,
  } as const;

  const applyPicked = async (res: ImagePickerResponse) => {
    if (res.didCancel) {
      return;
    }
    if (res.errorCode) {
      Alert.alert(
        'Không mở được',
        res.errorCode === 'camera_unavailable'
          ? 'Máy này không có camera dùng được. Bạn chọn ảnh có sẵn nhé.'
          : res.errorCode === 'permission'
            ? 'Famora chưa được phép dùng camera hoặc ảnh. Bạn bật quyền trong Cài đặt của máy nhé.'
            : 'Có lỗi khi lấy ảnh, bạn thử lại nhé.',
      );
      return;
    }
    const data = res.assets?.[0]?.base64;
    if (!data) {
      return;
    }
    playSound('tap');
    await runAction(async () => {
      await uploadPhoto({ data }).unwrap();
      setPickerOpen(false);
    });
  };

  const takePhoto = async () => applyPicked(await launchCamera({ ...PHOTO_OPTIONS, cameraType: 'front', saveToPhotos: false }));
  const choosePhoto = async () => applyPicked(await launchImageLibrary({ ...PHOTO_OPTIONS, selectionLimit: 1 }));

  const confirmSignOut = () =>
    Alert.alert(t('profileSignOutTitle'), t('profileSignOutBody'), [
      { text: t('profileSignOutStay'), style: 'cancel' },
      { text: t('profileSignOut'), style: 'destructive', onPress: signOut },
    ]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.background }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="display" color={palette.primary} accessibilityRole="header">
          {t('profileTitle')}
        </AppText>

        <Card style={styles.profile}>
          <Pressable
            onPress={() => {
              playSound('tap');
              setCustomUrl(user.avatarUrl && /^https?:\/\//i.test(user.avatarUrl) ? user.avatarUrl : '');
              setPickerOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="Đổi ảnh đại diện"
          >
            <Avatar name={user.fullName} face="bo" avatarUrl={user.avatarUrl} size={96} ring />
            <View style={[styles.camera, { backgroundColor: palette.primary, borderColor: palette.surface }]}>
              <Camera size={iconSize.sm} color={palette.textOnPrimary} />
            </View>
          </Pressable>
          <AppText variant="title" align="center">
            {user.fullName}
          </AppText>
          <AppText variant="body" color={palette.textSecondary} align="center">
            {user.email}
          </AppText>
          {user.systemRole === 'ADMIN' ? (
            <View style={[styles.roleBadge, { backgroundColor: palette.primarySoft }]}>
              <AppText variant="caption" color={palette.primary}>
                {t('profileAdminBadge')}
              </AppText>
            </View>
          ) : (
            user.dateOfBirth && (
              <AppText variant="caption" color={palette.textSecondary}>
                {t('profileBornOn')} {formatDate(user.dateOfBirth)} · {families.length} {t('profileFamiliesCount')}
              </AppText>
            )
          )}
        </Card>

        <Card style={styles.menu}>
          <ListRow
            title={t('profileEditInfo')}
            leading={<Pencil size={iconSize.md} color={palette.primary} />}
            onPress={() => navigation.navigate('EditProfile')}
          />
          {/* an account that only signs in with Google has no password to change */}
          {user?.hasPassword && (
            <>
              <Divider />
              <ListRow
                title={t('profileChangePassword')}
                leading={<KeyRound size={iconSize.md} color={palette.primary} />}
                onPress={() => navigation.navigate('ChangePassword')}
              />
            </>
          )}
          <Divider />
          <ListRow
            title={t('profileSettings')}
            subtitle={t('profileSettingsSub')}
            leading={<Settings size={iconSize.md} color={palette.primary} />}
            onPress={() => navigation.navigate('Settings')}
          />
        </Card>

        <Card style={styles.menu}>
          {user.systemRole !== 'ADMIN' && (
            <>
              <ListRow
                title={t('profileFeedback')}
                subtitle={t('profileFeedbackSub')}
                leading={<MessageSquareHeart size={iconSize.md} color={palette.primary} />}
                onPress={() => navigation.navigate('Feedback')}
              />
              <Divider />
            </>
          )}
          <ListRow
            title={t('profilePrivacy')}
            leading={<ShieldCheck size={iconSize.md} color={palette.primary} />}
            onPress={() => navigation.navigate('LegalDocument', { doc: 'privacy' })}
          />
          <Divider />
          <ListRow
            title={t('profileTerms')}
            leading={<FileText size={iconSize.md} color={palette.primary} />}
            onPress={() => navigation.navigate('LegalDocument', { doc: 'terms' })}
          />
        </Card>

        <Card style={styles.menu}>
          <ListRow
            title={t('profileSignOut')}
            danger
            showChevron={false}
            leading={<LogOut size={iconSize.md} color={palette.danger} />}
            onPress={confirmSignOut}
          />
          {user.systemRole !== 'ADMIN' && (
            <>
              <Divider />
              <ListRow
                title={t('profileDeleteAccount')}
                danger
                leading={<Trash2 size={iconSize.md} color={palette.danger} />}
                onPress={() => navigation.navigate('DeleteAccount')}
              />
            </>
          )}
        </Card>

        <AppText variant="caption" color={palette.textSecondary} align="center">
          {t('profileVersionLabel')} {APP_VERSION}
        </AppText>
      </ScrollView>

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <View
          style={[
            styles.modalBackdrop,
            { backgroundColor: palette.scrim },
            androidKbPad > 0 && { paddingBottom: androidKbPad + spacing.md },
          ]}
        >
          <Card style={{ ...styles.modalCard, borderColor: palette.borderStrong }}>
            <View style={styles.modalHead}>
              <AppText variant="title">Chọn ảnh đại diện</AppText>
              <Pressable onPress={() => setPickerOpen(false)} hitSlop={14} accessibilityLabel="Đóng">
                <X size={20} color={palette.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.sourceRow}>
              <Pressable
                disabled={busy}
                onPress={takePhoto}
                accessibilityRole="button"
                accessibilityLabel="Chụp ảnh bằng camera"
                style={({ pressed }) => [
                  styles.sourceBtn,
                  { backgroundColor: palette.primary, opacity: pressed || busy ? 0.75 : 1 },
                ]}
              >
                <Camera size={iconSize.md} color={palette.textOnPrimary} />
                <AppText variant="label" color={palette.textOnPrimary}>
                  Chụp ảnh
                </AppText>
              </Pressable>
              <Pressable
                disabled={busy}
                onPress={choosePhoto}
                accessibilityRole="button"
                accessibilityLabel="Chọn ảnh có sẵn trong máy"
                style={({ pressed }) => [
                  styles.sourceBtn,
                  {
                    backgroundColor: palette.primarySoft,
                    borderColor: palette.borderStrong,
                    borderWidth: 1,
                    opacity: pressed || busy ? 0.75 : 1,
                  },
                ]}
              >
                <Images size={iconSize.md} color={palette.primary} />
                <AppText variant="label" color={palette.primary}>
                  Ảnh có sẵn
                </AppText>
              </Pressable>
            </View>
            {uploading && (
              <AppText variant="caption" color={palette.textSecondary} accessibilityLiveRegion="polite">
                Đang tải ảnh lên…
              </AppText>
            )}

            <Divider />
            <AppText variant="caption" color={palette.textSecondary}>
              Hoặc chọn hình vẽ thành viên Famora:
            </AppText>
            <View style={styles.presetGrid}>
              {AVATAR_PRESETS.map(p => {
                const active = user.avatarUrl === `preset:${p.key}`;
                return (
                  <Pressable
                    key={p.key}
                    disabled={busy}
                    onPress={() => saveAvatar(`preset:${p.key}`)}
                    style={[
                      styles.presetItem,
                      {
                        backgroundColor: active ? palette.primarySoft : palette.surfaceSunken,
                        borderColor: active ? palette.primary : palette.border,
                      },
                    ]}
                  >
                    <Image source={avatarArt[p.key]} style={styles.presetImg} resizeMode="cover" />
                    <AppText variant="caption" color={active ? palette.primary : palette.text}>
                      {p.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <Divider />
            <AppText variant="caption" color={palette.textSecondary}>
              Hoặc dán đường dẫn ảnh (https://...):
            </AppText>
            <TextInput
              value={customUrl}
              onChangeText={setCustomUrl}
              placeholder="https://example.com/avatar.jpg"
              placeholderTextColor={palette.placeholder}
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.urlInput,
                { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSunken },
              ]}
            />
            <View style={styles.modalActions}>
              <Button
                label="Lưu ảnh URL"
                loading={savingAvatar}
                disabled={!/^https?:\/\/.+/i.test(customUrl.trim())}
                onPress={() => saveAvatar(customUrl.trim())}
                fullWidth
              />
            </View>
          </Card>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.screen, gap: spacing.lg, paddingBottom: 104 },
  profile: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xl },
  roleBadge: { marginTop: 4, paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill },
  camera: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menu: { paddingVertical: spacing.xs },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: { gap: spacing.md },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sourceRow: { flexDirection: 'row', gap: spacing.md },
  sourceBtn: {
    flex: 1,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
  },
  presetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  presetItem: {
    width: '30.5%',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  presetImg: { width: 52, height: 52, borderRadius: 26 },
  urlInput: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
  },
  modalActions: { marginTop: spacing.xs },
});
