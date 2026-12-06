import React, { useMemo, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { CalendarDays, Lock, MessageSquareWarning, ShieldCheck, Unlock, Users, X } from 'lucide-react-native';
import {
  AppText,
  Button,
  Card,
  Chip,
  Divider,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  Segmented,
  TextField,
} from '../../../shared/ui';
import { useKeyboardHeight } from '../../../shared/ui/useKeyboardHeight';
import { iconSize, radius, spacing, usePreferences } from '../../../shared/theme';
import { runAction } from '../../../shared/api/runAction';
import { formatDate } from '../../../shared/utils/date';
import { useSession } from '../../../app/session/SessionContext';
import type { FeedbackCategory } from '../../profile/api/profileApi';
import {
  type AdminFeedbackItem,
  type AdminUserItem,
  type FeedbackStatus,
  useGetAdminOverviewQuery,
  useListAdminFeedbackQuery,
  useListAdminUsersQuery,
  useUpdateAdminFeedbackMutation,
  useUpdateAdminUserStatusMutation,
} from '../api/adminApi';

type AdminTab = 'OVERVIEW' | 'FEEDBACK' | 'USERS';
type FeedbackFilter = 'ALL' | FeedbackStatus;

const FEEDBACK_STATUSES: FeedbackStatus[] = ['NEW', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED'];

export function AdminDashboardScreen() {
  const { user } = useSession();
  const { palette, t } = usePreferences();
  const keyboardHeight = useKeyboardHeight();
  const androidKbPad = Platform.OS === 'android' ? keyboardHeight : 0;

  const [tab, setTab] = useState<AdminTab>('OVERVIEW');
  const [feedbackFilter, setFeedbackFilter] = useState<FeedbackFilter>('ALL');
  const [userQuery, setUserQuery] = useState('');

  const [editingItem, setEditingItem] = useState<AdminFeedbackItem | null>(null);
  const [draftStatus, setDraftStatus] = useState<FeedbackStatus>('IN_PROGRESS');
  const [draftNote, setDraftNote] = useState('');

  const isAdmin = user?.systemRole === 'ADMIN';
  const overview = useGetAdminOverviewQuery(undefined, { skip: !isAdmin });
  const feedbackList = useListAdminFeedbackQuery(feedbackFilter === 'ALL' ? undefined : feedbackFilter, {
    skip: !isAdmin,
  });
  const usersList = useListAdminUsersQuery(userQuery, { skip: !isAdmin });

  const [updateFeedback, { isLoading: savingFeedback }] = useUpdateAdminFeedbackMutation();
  const [updateUserStatus, { isLoading: updatingUser }] = useUpdateAdminUserStatusMutation();

  const feedbackStatusLabel = (s: FeedbackStatus) => {
    switch (s) {
      case 'NEW':
        return t('adminStatusNew');
      case 'IN_PROGRESS':
        return t('adminStatusInProgress');
      case 'RESOLVED':
        return t('adminStatusResolved');
      case 'DISMISSED':
        return t('adminStatusDismissed');
    }
  };

  const feedbackCategoryLabel = (c: FeedbackCategory) => {
    switch (c) {
      case 'BUG':
        return t('feedbackCatBug');
      case 'FEATURE':
        return t('feedbackCatFeature');
      case 'CONTENT':
        return t('feedbackCatContent');
      case 'OTHER':
        return t('feedbackCatOther');
    }
  };

  const statusTone = (s: FeedbackStatus) => {
    switch (s) {
      case 'NEW':
        return { bg: palette.accentSoft, fg: palette.accentText };
      case 'IN_PROGRESS':
        return { bg: palette.primarySoft, fg: palette.primary };
      case 'RESOLVED':
        return { bg: palette.successSoft, fg: palette.success };
      case 'DISMISSED':
        return { bg: palette.surfaceSunken, fg: palette.textSecondary };
    }
  };

  const openTriageModal = (item: AdminFeedbackItem) => {
    setEditingItem(item);
    setDraftStatus(item.status === 'NEW' ? 'IN_PROGRESS' : item.status);
    setDraftNote(item.adminNote ?? '');
  };

  const saveTriage = async () => {
    if (!editingItem) {
      return;
    }
    const res = await runAction(() =>
      updateFeedback({
        id: editingItem.id,
        status: draftStatus,
        adminNote: draftNote.trim() || undefined,
      }).unwrap(),
    );
    if (res) {
      setEditingItem(null);
    }
  };

  const confirmToggleUser = (target: AdminUserItem) => {
    const nextStatus = target.status === 'LOCKED' ? 'ACTIVE' : 'LOCKED';
    const locking = nextStatus === 'LOCKED';
    Alert.alert(
      locking ? t('adminLockUserTitle') : t('adminUnlockUserTitle'),
      locking
        ? `${t('adminLockUserBody')} (${target.email})`
        : `${t('adminUnlockUserBody')} (${target.email})`,
      [
        { text: t('commonCancel'), style: 'cancel' },
        {
          text: locking ? t('adminLockAction') : t('adminUnlockAction'),
          style: locking ? 'destructive' : 'default',
          onPress: async () => {
            await runAction(() => updateUserStatus({ id: target.id, status: nextStatus }).unwrap());
          },
        },
      ],
    );
  };

  const filteredFeedback = useMemo(() => feedbackList.data ?? [], [feedbackList.data]);
  const usersData = useMemo(() => usersList.data ?? [], [usersList.data]);

  if (!isAdmin) {
    return (
      <Screen>
        <EmptyState icon={ShieldCheck} title={t('adminNoAccessTitle')} body={t('adminNoAccessBody')} />
      </Screen>
    );
  }

  return (
    <Screen contentStyle={styles.content}>
      <Segmented<AdminTab>
        accessibilityLabel={t('navAdmin')}
        value={tab}
        onChange={setTab}
        options={[
          { value: 'OVERVIEW', label: t('adminTabOverview') },
          { value: 'FEEDBACK', label: t('adminTabFeedback') },
          { value: 'USERS', label: t('adminTabUsers') },
        ]}
      />

      {tab === 'OVERVIEW' && (
        <>
          {overview.isLoading ? (
            <LoadingState label={t('commonLoading')} />
          ) : overview.isError || !overview.data ? (
            <ErrorState onRetry={overview.refetch} />
          ) : (
            <View style={styles.overviewWrap}>
              <View style={styles.statGrid}>
                <Card style={styles.statCard}>
                  <View style={[styles.statIcon, { backgroundColor: palette.primarySoft }]}>
                    <Users size={iconSize.md} color={palette.primary} />
                  </View>
                  <AppText variant="display" color={palette.primary}>
                    {overview.data.totalUsers}
                  </AppText>
                  <AppText variant="bodyStrong">{t('adminStatUsers')}</AppText>
                  <AppText variant="caption" color={palette.textSecondary}>
                    {overview.data.activeUsers} {t('adminStatActive')} · {overview.data.lockedUsers} {t('adminStatLocked')}
                  </AppText>
                </Card>

                <Card style={styles.statCard}>
                  <View style={[styles.statIcon, { backgroundColor: palette.accentSoft }]}>
                    <MessageSquareWarning size={iconSize.md} color={palette.accentText} />
                  </View>
                  <AppText variant="display" color={palette.accentText}>
                    {overview.data.newFeedbackCount}
                  </AppText>
                  <AppText variant="bodyStrong">{t('adminStatNewFeedback')}</AppText>
                  <AppText variant="caption" color={palette.textSecondary}>
                    {overview.data.inProgressFeedbackCount} {t('adminStatusInProgress').toLowerCase()} ·{' '}
                    {overview.data.totalFeedbackCount} {t('adminStatTotal')}
                  </AppText>
                </Card>

                <Card style={styles.statCard}>
                  <View style={[styles.statIcon, { backgroundColor: palette.goldSoft }]}>
                    <ShieldCheck size={iconSize.md} color={palette.goldText} />
                  </View>
                  <AppText variant="display" color={palette.goldText}>
                    {overview.data.totalFamilies}
                  </AppText>
                  <AppText variant="bodyStrong">{t('adminStatFamilies')}</AppText>
                  <AppText variant="caption" color={palette.textSecondary}>
                    {t('adminStatSharedGroups')}
                  </AppText>
                </Card>

                <Card style={styles.statCard}>
                  <View style={[styles.statIcon, { backgroundColor: palette.successSoft }]}>
                    <CalendarDays size={iconSize.md} color={palette.success} />
                  </View>
                  <AppText variant="display" color={palette.success}>
                    {overview.data.totalEvents}
                  </AppText>
                  <AppText variant="bodyStrong">{t('adminStatEvents')}</AppText>
                  <AppText variant="caption" color={palette.textSecondary}>
                    {t('adminStatSavedEvents')}
                  </AppText>
                </Card>
              </View>

              <Button
                label={`${t('adminOpenFeedbackBtn')} (${overview.data.newFeedbackCount})`}
                variant="secondary"
                icon={MessageSquareWarning}
                onPress={() => {
                  setFeedbackFilter('NEW');
                  setTab('FEEDBACK');
                }}
                fullWidth
              />
            </View>
          )}
        </>
      )}

      {tab === 'FEEDBACK' && (
        <View style={styles.listWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <Chip
              label={t('calendarFilterAll')}
              selected={feedbackFilter === 'ALL'}
              onPress={() => setFeedbackFilter('ALL')}
            />
            {FEEDBACK_STATUSES.map(s => (
              <Chip
                key={s}
                label={feedbackStatusLabel(s)}
                selected={feedbackFilter === s}
                onPress={() => setFeedbackFilter(s)}
              />
            ))}
          </ScrollView>

          {feedbackList.isLoading ? (
            <LoadingState label={t('commonLoading')} />
          ) : feedbackList.isError ? (
            <ErrorState onRetry={feedbackList.refetch} />
          ) : filteredFeedback.length === 0 ? (
            <EmptyState
              icon={MessageSquareWarning}
              title={t('adminFeedbackEmptyTitle')}
              body={t('adminFeedbackEmptyBody')}
            />
          ) : (
            filteredFeedback.map(item => {
              const tone = statusTone(item.status);
              return (
                <Card key={item.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={[styles.badge, { backgroundColor: palette.surfaceSunken }]}>
                      <AppText variant="caption" color={palette.text}>
                        {feedbackCategoryLabel(item.category)}
                      </AppText>
                    </View>
                    <View style={[styles.badge, { backgroundColor: tone.bg }]}>
                      <AppText variant="caption" color={tone.fg}>
                        {feedbackStatusLabel(item.status)}
                      </AppText>
                    </View>
                  </View>

                  <AppText variant="body">{item.message}</AppText>

                  <View style={styles.metaWrap}>
                    <AppText variant="caption" color={palette.textSecondary}>
                      {item.userFullName} ({item.userEmail})
                    </AppText>
                    <AppText variant="caption" color={palette.textSecondary}>
                      {formatDate(item.createdAt.slice(0, 10))}
                      {item.appVersion ? ` · v${item.appVersion}` : ''}
                      {item.platform ? ` · ${item.platform}` : ''}
                    </AppText>
                  </View>

                  {item.adminNote ? (
                    <View style={[styles.noteBox, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
                      <AppText variant="caption" color={palette.textSecondary}>
                        {t('adminNoteLabel')}: {item.adminNote}
                      </AppText>
                    </View>
                  ) : null}

                  <Button
                    label={t('adminHandleFeedbackBtn')}
                    variant="secondary"
                    onPress={() => openTriageModal(item)}
                  />
                </Card>
              );
            })
          )}
        </View>
      )}

      {tab === 'USERS' && (
        <View style={styles.listWrap}>
          <TextField
            label={t('adminSearchUsersLabel')}
            placeholder={t('adminSearchUsersPlaceholder')}
            value={userQuery}
            onChangeText={setUserQuery}
            compact
          />

          {usersList.isLoading ? (
            <LoadingState label={t('commonLoading')} />
          ) : usersList.isError ? (
            <ErrorState onRetry={usersList.refetch} />
          ) : usersData.length === 0 ? (
            <EmptyState icon={Users} title={t('adminUsersEmptyTitle')} body={t('adminUsersEmptyBody')} />
          ) : (
            usersData.map(item => {
              const isSelf = String(item.id) === user.id;
              const isTargetAdmin = item.systemRole === 'ADMIN';
              const isLocked = item.status === 'LOCKED';
              return (
                <Card key={item.id} style={styles.itemCard}>
                  <View style={styles.userRow}>
                    <View style={styles.flex}>
                      <View style={styles.nameBadges}>
                        <AppText variant="bodyStrong" numberOfLines={1}>
                          {item.fullName}
                        </AppText>
                        {isTargetAdmin && (
                          <View style={[styles.badge, { backgroundColor: palette.primarySoft }]}>
                            <AppText variant="caption" color={palette.primary}>
                              ADMIN
                            </AppText>
                          </View>
                        )}
                        {isLocked && (
                          <View style={[styles.badge, { backgroundColor: palette.dangerSoft }]}>
                            <AppText variant="caption" color={palette.danger}>
                              {t('adminLockedBadge')}
                            </AppText>
                          </View>
                        )}
                      </View>
                      <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                        {item.email}
                        {item.phone ? ` · ${item.phone}` : ''}
                      </AppText>
                      <AppText variant="caption" color={palette.textSecondary}>
                        {item.familyCount} {t('profileFamiliesCount')} · {formatDate(item.createdAt.slice(0, 10))}
                      </AppText>
                    </View>

                    {!isSelf && !isTargetAdmin && (
                      <Button
                        label={isLocked ? t('adminUnlockAction') : t('adminLockAction')}
                        variant={isLocked ? 'secondary' : 'danger'}
                        icon={isLocked ? Unlock : Lock}
                        loading={updatingUser}
                        onPress={() => confirmToggleUser(item)}
                      />
                    )}
                  </View>
                </Card>
              );
            })
          )}
        </View>
      )}

      <Modal
        visible={!!editingItem}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingItem(null)}
      >
        <View
          style={[
            styles.modalBackdrop,
            { backgroundColor: palette.scrim },
            androidKbPad > 0 && { paddingBottom: androidKbPad + spacing.md },
          ]}
        >
          <Card style={{ ...styles.modalCard, borderColor: palette.borderStrong }}>
            <View style={styles.modalHead}>
              <AppText variant="title">{t('adminTriageModalTitle')}</AppText>
              <Pressable onPress={() => setEditingItem(null)} hitSlop={12} accessibilityLabel={t('commonClose')}>
                <X size={20} color={palette.textSecondary} />
              </Pressable>
            </View>

            {editingItem && (
              <AppText variant="caption" color={palette.textSecondary} numberOfLines={3}>
                {editingItem.userFullName}: “{editingItem.message}”
              </AppText>
            )}

            <Divider />
            <AppText variant="label">{t('adminStatusLabel')}</AppText>
            <View style={styles.chipGrid}>
              {FEEDBACK_STATUSES.map(s => (
                <Chip
                  key={s}
                  label={feedbackStatusLabel(s)}
                  selected={draftStatus === s}
                  onPress={() => setDraftStatus(s)}
                />
              ))}
            </View>

            <TextField
              label={t('adminNoteLabel')}
              placeholder={t('adminNotePlaceholder')}
              value={draftNote}
              onChangeText={setDraftNote}
              multiline
              maxLength={1000}
            />

            <Button label={t('commonSave')} onPress={saveTriage} loading={savingFeedback} fullWidth />
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  overviewWrap: { gap: spacing.md },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  statCard: { width: '48.5%', padding: spacing.md, gap: 4 },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  listWrap: { gap: spacing.sm },
  filterRow: { gap: spacing.xs + 2, paddingVertical: 2 },
  itemCard: { padding: spacing.md, gap: spacing.sm },
  itemTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  metaWrap: { gap: 2 },
  noteBox: { padding: spacing.sm, borderRadius: radius.md, borderWidth: 1 },
  userRow: { gap: spacing.sm },
  flex: { flex: 1, gap: 2 },
  nameBadges: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: { gap: spacing.md, padding: spacing.lg },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
});
