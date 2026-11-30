import React, { useState } from 'react';
import { Alert, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, KeyRound, LogOut, Pencil, Settings, X } from 'lucide-react-native';
import { AppText, Avatar, Button, Card, Divider, ListRow } from '../../../shared/ui';
import { useKeyboardHeight } from '../../../shared/ui/useKeyboardHeight';
import { iconSize, radius, spacing, usePreferences } from '../../../shared/theme';
import { avatarArt, type AvatarArt } from '../../../shared/ui/soft/art';
import { formatDate } from '../../../shared/utils/date';
import { playSound } from '../../../shared/sound/soundEngine';
import { runAction } from '../../../shared/api/runAction';
import { useSession } from '../../../app/session/SessionContext';
import type { TabScreenProps } from '../../../app/navigation/types';
import { useUpdateProfileMutation } from '../api/profileApi';

const AVATAR_PRESETS: Array<{ key: AvatarArt; label: string }> = [
  { key: 'bo', label: 'Bố' },
  { key: 'me', label: 'Mẹ' },
  { key: 'ong', label: 'Ông' },
  { key: 'ba', label: 'Bà' },
  { key: 'conTrai', label: 'Con trai' },
  { key: 'conGai', label: 'Con gái' },
];

export function ProfileScreen({ navigation }: TabScreenProps<'Profile'>) {
  const { user, families, signOut } = useSession();
  const { palette } = usePreferences();
  const keyboardHeight = useKeyboardHeight();
  const androidKbPad = Platform.OS === 'android' ? keyboardHeight : 0;
  const [updateProfile, { isLoading: savingAvatar }] = useUpdateProfileMutation();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customUrl, setCustomUrl] = useState('');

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

  const confirmSignOut = () =>
    Alert.alert('Đăng xuất?', 'Bạn sẽ không nhận được nhắc nhở trên máy này cho đến khi đăng nhập lại.', [
      { text: 'Ở lại', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: signOut },
    ]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.background }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="display" color={palette.primary} accessibilityRole="header">
          Cá nhân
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
          {user.dateOfBirth && (
            <AppText variant="caption" color={palette.textSecondary}>
              Sinh ngày {formatDate(user.dateOfBirth)} · {families.length} gia đình
            </AppText>
          )}
        </Card>

        <Card style={styles.menu}>
          <ListRow
            title="Sửa thông tin cá nhân"
            leading={<Pencil size={iconSize.md} color={palette.primary} />}
            onPress={() => navigation.navigate('EditProfile')}
          />
          {/* an account that only signs in with Google has no password to change */}
          {user?.hasPassword && (
            <>
              <Divider />
              <ListRow
                title="Đổi mật khẩu"
                leading={<KeyRound size={iconSize.md} color={palette.primary} />}
                onPress={() => navigation.navigate('ChangePassword')}
              />
            </>
          )}
          <Divider />
          <ListRow
            title="Cài đặt"
            subtitle="Nhắc nhở, lịch, thông báo"
            leading={<Settings size={iconSize.md} color={palette.primary} />}
            onPress={() => navigation.navigate('Settings')}
          />
        </Card>

        <Card style={styles.menu}>
          <ListRow
            title="Đăng xuất"
            danger
            showChevron={false}
            leading={<LogOut size={iconSize.md} color={palette.danger} />}
            onPress={confirmSignOut}
          />
        </Card>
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
              <Pressable onPress={() => setPickerOpen(false)} hitSlop={8} accessibilityLabel="Đóng">
                <X size={20} color={palette.textSecondary} />
              </Pressable>
            </View>

            <AppText variant="caption" color={palette.textSecondary}>
              Chọn biểu tượng thành viên Famora:
            </AppText>
            <View style={styles.presetGrid}>
              {AVATAR_PRESETS.map(p => {
                const active = user.avatarUrl === `preset:${p.key}`;
                return (
                  <Pressable
                    key={p.key}
                    disabled={savingAvatar}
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
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  profile: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xl },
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
