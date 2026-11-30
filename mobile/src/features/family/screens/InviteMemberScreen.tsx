import React, { useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, View } from 'react-native';
import { Check, Copy, KeyRound, Share2, XCircle } from 'lucide-react-native';
import { AppText, Button, Card, Divider, ErrorState, LoadingState, Screen, SectionHeader, Segmented } from '../../../shared/ui';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { Invitation } from '../../../shared/types/domain';
import { formatDate } from '../../../shared/utils/date';
import { copyToClipboard } from '../../../shared/utils/clipboard';
import { playSound } from '../../../shared/sound/soundEngine';
import { runAction } from '../../../shared/api/runAction';
import { useSession } from '../../../app/session/SessionContext';
import type { RootScreenProps } from '../../../app/navigation/types';
import { useCreateInvitationMutation, useGetInvitationsQuery, useRevokeInvitationMutation } from '../api/familyApi';
import { can } from '../permissions';

export function InviteMemberScreen({ route }: RootScreenProps<'InviteMember'>) {
  const { palette } = usePreferences();
  const { familyId } = route.params;
  const { families } = useSession();
  const family = families.find(f => f.id === familyId);
  const [role, setRole] = useState<Invitation['role']>('MEMBER');
  const [days, setDays] = useState(7);
  const [maxUses, setMaxUses] = useState(5);
  const invitationsQuery = useGetInvitationsQuery(familyId);
  const [createInvitation] = useCreateInvitationMutation();
  const [revokeInvitation] = useRevokeInvitationMutation();
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const isOwner = !!family && can.changeRoles(family.myRole);

  const copyCode = async (inv: Invitation) => {
    playSound('tap');
    await copyToClipboard(inv.code);
    setCopiedId(inv.id);
    setTimeout(() => setCopiedId(prev => (prev === inv.id ? null : prev)), 2000);
  };

  const create = async () => {
    setCreating(true);
    // only the OWNER may hand out ADMIN codes; the backend checks it again
    await runAction(() => createInvitation({ familyId, role: isOwner ? role : 'MEMBER', maxUses, validDays: days }).unwrap());
    setCreating(false);
  };

  if (invitationsQuery.isLoading) {
    return <LoadingState />;
  }
  if (invitationsQuery.isError || !invitationsQuery.data) {
    return <ErrorState onRetry={invitationsQuery.refetch} />;
  }
  const invitations = invitationsQuery.data;

  const share = (inv: Invitation) =>
    Share.share({
      message: `Mời bạn vào "${family?.name}" trên Famora. Mở ứng dụng, chọn Gia đình > Có mã mời và nhập mã ${inv.code} (dùng được đến ${formatDate(inv.expiresAt)}).`,
    });

  const revoke = (inv: Invitation) =>
    Alert.alert('Thu hồi mã mời?', `Mã ${inv.code} sẽ không dùng được nữa. Người đã tham gia vẫn ở lại gia đình.`, [
      { text: 'Giữ mã', style: 'cancel' },
      { text: 'Thu hồi', style: 'destructive', onPress: () => runAction(() => revokeInvitation({ familyId, invitationId: inv.id }).unwrap()) },
    ]);

  return (
    <Screen>
      <AppText variant="body" color={palette.textSecondary}>
        Gửi mã cho người thân qua Zalo, Messenger hoặc tin nhắn. Họ nhập mã trong mục Gia đình để tham gia.
      </AppText>

      {invitations.map(inv => {
        const copied = copiedId === inv.id;
        return (
          <Card key={inv.id} tone="highlight" style={styles.codeCard}>
            <View style={styles.codeHeaderRow}>
              <AppText variant="label" color={palette.highlightText}>
                Mã đang dùng
              </AppText>
              {copied && (
                <AppText variant="caption" color={palette.primary}>
                  Đã sao chép!
                </AppText>
              )}
            </View>
            <View style={[styles.codeBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <AppText
                style={styles.code}
                color={palette.primary}
                accessibilityLabel={`Mã mời ${inv.code.split('').join(' ')}`}
                numberOfLines={1}
                adjustsFontSizeToFit
                selectable
              >
                {inv.code}
              </AppText>
              <Pressable
                onPress={() => copyCode(inv)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Sao chép mã ${inv.code}`}
                style={({ pressed }) => [
                  styles.copyMiniBtn,
                  { backgroundColor: copied ? palette.primary : palette.primarySoft },
                  pressed && styles.copyMiniPressed,
                ]}
              >
                {copied ? (
                  <Check size={16} color={palette.textOnPrimary} strokeWidth={2.5} />
                ) : (
                  <Copy size={16} color={palette.primary} strokeWidth={2.2} />
                )}
              </Pressable>
            </View>
            <AppText variant="caption" color={palette.text}>
              Vai trò khi vào: {inv.role === 'ADMIN' ? 'Quản trị' : 'Thành viên'} · Đã dùng {inv.usedCount}/{inv.maxUses} lượt · Hết hạn{' '}
              {formatDate(inv.expiresAt)}
            </AppText>
            <View style={styles.actions}>
              <Button label="Gửi mã" icon={Share2} onPress={() => share(inv)} style={styles.flex} />
              <Button label="Thu hồi" icon={XCircle} variant="danger" onPress={() => revoke(inv)} />
            </View>
          </Card>
        );
      })}

      <View style={styles.section}>
        <SectionHeader title="Tạo mã mới" icon={KeyRound} />
        <Card style={styles.form}>
          {isOwner && (
            <>
              <Option label="Vai trò khi tham gia">
                <Segmented
                  accessibilityLabel="Vai trò khi tham gia"
                  value={role}
                  onChange={setRole}
                  options={[
                    { value: 'MEMBER', label: 'Thành viên' },
                    { value: 'ADMIN', label: 'Quản trị' },
                  ]}
                />
              </Option>
              <Divider />
            </>
          )}
          <Option label="Dùng được trong">
            <Segmented
              accessibilityLabel="Thời hạn mã mời"
              value={days}
              onChange={setDays}
              options={[
                { value: 1, label: '1 ngày' },
                { value: 7, label: '7 ngày' },
                { value: 30, label: '30 ngày' },
              ]}
            />
          </Option>
          <Divider />
          <Option label="Số người dùng tối đa">
            <Segmented
              accessibilityLabel="Số lượt dùng"
              value={maxUses}
              onChange={setMaxUses}
              options={[
                { value: 1, label: '1 người' },
                { value: 5, label: '5 người' },
                { value: 20, label: '20 người' },
              ]}
            />
          </Option>
          <Button label="Tạo mã mời" onPress={create} loading={creating} />
        </Card>
      </View>
    </Screen>
  );
}

function Option({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.option}>
      <AppText variant="label">{label}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  codeCard: { gap: spacing.sm, alignItems: 'stretch' },
  codeHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  code: {
    flex: 1,
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: 4,
    textAlign: 'center',
  },
  copyMiniBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyMiniPressed: { opacity: 0.8 },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xs },
  flex: { flex: 1 },
  section: { gap: spacing.sm },
  form: { gap: spacing.md },
  option: { gap: spacing.sm },
});
