import React from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { launchCamera, launchImageLibrary, type ImagePickerResponse } from 'react-native-image-picker';
import { CalendarDays, Camera, GitBranch, LogOut, Pencil, Trash2, UserPlus, Users } from 'lucide-react-native';
import { AppText, Button, Card, Divider, EmptyState, FamilyAvatar, ListRow, RoleBadge, Screen, SectionHeader } from '../../../shared/ui';
import { iconSize, spacing, usePreferences } from '../../../shared/theme';
import { todayVn } from '../../../shared/utils/date';
import { runAction } from '../../../shared/api/runAction';
import {
  useDissolveFamilyMutation,
  useLeaveFamilyMutation,
  useRemoveFamilyPhotoMutation,
  useUploadFamilyPhotoMutation,
} from '../api/familyApi';
import { useSession } from '../../../app/session/SessionContext';
import type { RootScreenProps } from '../../../app/navigation/types';
import { EventRow } from '../../calendar/components/EventRow';
import { useGetUpcomingQuery } from '../../calendar/api/calendarApi';
import { can } from '../permissions';

/** The picker shrinks the photo to 512 px first, so the upload is a few dozen KB (as for a person's photo). */
const PHOTO_OPTIONS = {
  mediaType: 'photo',
  maxWidth: 512,
  maxHeight: 512,
  quality: 0.8,
  includeBase64: true,
} as const;

export function FamilyDetailScreen({ route, navigation }: RootScreenProps<'FamilyDetail'>) {
  const { palette, t } = usePreferences();
  const { families, setActiveFamily } = useSession();
  const family = families.find(f => f.id === route.params.familyId);
  const { data: events = [] } = useGetUpcomingQuery(
    { familyId: route.params.familyId, days: 30 },
    { skip: !family },
  );
  const [leaveFamily] = useLeaveFamilyMutation();
  const [dissolveFamily] = useDissolveFamilyMutation();
  const [uploadPhoto, { isLoading: uploading }] = useUploadFamilyPhotoMutation();
  const [removePhoto, { isLoading: removing }] = useRemoveFamilyPhotoMutation();

  if (!family) {
    return (
      <Screen scroll={false}>
        <EmptyState
          icon={Users}
          title="Không xem được gia đình này"
          body="Gia đình có thể đã giải tán, hoặc bạn không còn là thành viên."
          actionLabel="Quay lại"
          onAction={() => navigation.goBack()}
        />
      </Screen>
    );
  }

  const today = todayVn();
  const role = family.myRole;

  const openCalendar = () => {
    setActiveFamily(family.id);
    navigation.navigate('Main', { screen: 'Calendar' });
  };

  // after leaving or dissolving, the family list reloads (cache tag) and we go back to it
  const leave = async () => {
    if (await runAction(() => leaveFamily(family.id).unwrap().then(() => true))) {
      navigation.navigate('Main', { screen: 'Families' });
    }
  };
  const dissolve = async () => {
    if (await runAction(() => dissolveFamily(family.id).unwrap().then(() => true))) {
      navigation.navigate('Main', { screen: 'Families' });
    }
  };

  // the family photo: owner or admin only (the server checks again)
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
    if (data) {
      await runAction(() => uploadPhoto({ familyId: family.id, data }).unwrap());
    }
  };
  const choosePhoto = async () => applyPicked(await launchImageLibrary({ ...PHOTO_OPTIONS, selectionLimit: 1 }));
  const takePhoto = async () => applyPicked(await launchCamera({ ...PHOTO_OPTIONS, saveToPhotos: false }));
  const changePhoto = () =>
    Alert.alert('Ảnh đại diện gia đình', undefined, [
      { text: 'Chọn từ thư viện', onPress: choosePhoto },
      { text: 'Chụp ảnh', onPress: takePhoto },
      ...(family.avatarUrl
        ? [
            {
              text: 'Xoá ảnh',
              style: 'destructive' as const,
              onPress: () => runAction(() => removePhoto(family.id).unwrap()),
            },
          ]
        : []),
      { text: 'Huỷ', style: 'cancel' as const },
    ]);

  const confirmLeave = () =>
    Alert.alert('Rời gia đình?', `Bạn sẽ không còn thấy lịch và nhận nhắc nhở của ${family.name}.`, [
      { text: 'Ở lại', style: 'cancel' },
      { text: 'Rời gia đình', style: 'destructive', onPress: leave },
    ]);

  const confirmDisband = () =>
    Alert.alert(
      'Giải tán gia đình?',
      `Mọi thành viên sẽ mất quyền xem lịch của ${family.name}. Lịch sử vẫn được lưu trên máy chủ.`,
      [
        { text: 'Giữ gia đình', style: 'cancel' },
        { text: 'Giải tán', style: 'destructive', onPress: dissolve },
      ],
    );

  return (
    <Screen>
      <Card>
        <View style={styles.titleRow}>
          {can.editFamily(role) ? (
            <Pressable
              onPress={changePhoto}
              disabled={uploading || removing}
              accessibilityRole="button"
              accessibilityLabel="Đổi ảnh đại diện gia đình"
            >
              <FamilyAvatar name={family.name} avatarUrl={family.avatarUrl} size={64} />
              <View style={[styles.camera, { backgroundColor: palette.primary, borderColor: palette.surface }]}>
                <Camera size={14} color={palette.textOnPrimary} />
              </View>
            </Pressable>
          ) : (
            <FamilyAvatar name={family.name} avatarUrl={family.avatarUrl} size={64} />
          )}
          <AppText variant="display" color={palette.primary} style={styles.flex} accessibilityRole="header">
            {family.name}
          </AppText>
          <RoleBadge role={role} />
        </View>
        {family.description && (
          <AppText variant="body" color={palette.textSecondary}>
            {family.description}
          </AppText>
        )}
        <View style={styles.stats}>
          <Stat value={family.memberCount} label={t('homeMembersCount')} />
          <Stat value={events.length} label={t('familyEvents30Days')} />
        </View>
      </Card>

      <Card style={styles.menu}>
        <ListRow
          title={t('familyTree')}
          subtitle={t('familyTreeSub')}
          leading={<GitBranch size={iconSize.md} color={palette.goldText} />}
          onPress={() => navigation.navigate('FamilyTree', { familyId: family.id })}
        />
        <Divider />
        <ListRow
          title={t('familyCalendar')}
          leading={<CalendarDays size={iconSize.md} color={palette.primary} />}
          onPress={openCalendar}
        />
        <Divider />
        <ListRow
          title={t('familyMembersAndRelatives')}
          subtitle={`${family.memberCount} ${t('homeMembersCount')}`}
          leading={<Users size={iconSize.md} color={palette.primary} />}
          onPress={() => navigation.navigate('FamilyMembers', { familyId: family.id })}
        />
        {can.invite(role) && (
          <>
            <Divider />
            <ListRow
              title={t('familyInviteRelatives')}
              subtitle={t('familyInviteRelativesSub')}
              leading={<UserPlus size={iconSize.md} color={palette.primary} />}
              onPress={() => navigation.navigate('InviteMember', { familyId: family.id })}
            />
          </>
        )}
        {can.editFamily(role) && (
          <>
            <Divider />
            <ListRow
              title={t('familyEditInfo')}
              leading={<Pencil size={iconSize.md} color={palette.primary} />}
              onPress={() => navigation.navigate('CreateFamily', { familyId: family.id })}
            />
          </>
        )}
      </Card>

      <View style={styles.section}>
        <SectionHeader title={t('familyNext30Days')} />
        <Card style={styles.listCard}>
          {events.length === 0 ? (
            <AppText variant="body" color={palette.textSecondary} style={styles.emptyLine}>
              {t('homeEmptyFamily')}
            </AppText>
          ) : (
            events.map((e, i) => (
              <View key={`${e.eventId}-${e.date}`}>
                {i > 0 && <Divider />}
                <EventRow event={e} today={today} onPress={() => navigation.navigate('EventDetail', { eventId: e.eventId, date: e.date })} />
              </View>
            ))
          )}
        </Card>
      </View>

      {can.leave(role) && <Button label={t('familyLeave')} icon={LogOut} variant="danger" onPress={confirmLeave} />}
      {can.disband(role) && (
        <>
          <Button label="Giải tán gia đình" icon={Trash2} variant="danger" onPress={confirmDisband} />
          <AppText variant="caption" color={palette.textSecondary} align="center">
            Chủ nhà muốn rời gia đình cần chuyển quyền chủ nhà cho người khác trước.
          </AppText>
        </>
      )}
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const { palette, t } = usePreferences();
  return (
    <View style={styles.stat}>
      <AppText variant="display" color={palette.accent}>
        {value}
      </AppText>
      <AppText variant="caption" color={palette.textSecondary}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  camera: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  stats: { flexDirection: 'row', gap: spacing.xl, marginTop: spacing.md },
  stat: { gap: 0 },
  menu: { paddingVertical: spacing.xs },
  section: { gap: spacing.sm },
  listCard: { paddingVertical: spacing.xs },
  emptyLine: { paddingVertical: spacing.md },
});
