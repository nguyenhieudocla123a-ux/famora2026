import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import {
  BookOpen,
  Bug,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Lock,
  MessageSquare,
  MessageSquareWarning,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unlock,
  Users,
  X,
} from 'lucide-react-native';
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
  SectionHeader,
  Segmented,
  TextField,
} from '../../../shared/ui';
import { Appear } from '../../../shared/ui/soft/Appear';
import { useKeyboardHeight } from '../../../shared/ui/useKeyboardHeight';
import { fonts, iconSize, radius, spacing, usePreferences } from '../../../shared/theme';
import { runAction } from '../../../shared/api/runAction';
import { formatDate, todayVn } from '../../../shared/utils/date';
import { playSound } from '../../../shared/sound/soundEngine';
import { useSession } from '../../../app/session/SessionContext';
import type { FeedbackCategory } from '../../profile/api/profileApi';
import {
  type AdminFeedbackItem,
  type AdminUserItem,
  type DailyActivityPoint,
  type FeedbackStatus,
  useGetAdminOverviewQuery,
  useListAdminFeedbackQuery,
  useListAdminUsersQuery,
  useUpdateAdminFeedbackMutation,
  useUpdateAdminUserStatusMutation,
} from '../api/adminApi';
import { ActivityTrendChart, CategoryBreakdownChart, FeedbackDonutChart } from '../components/AdminCharts';

type AdminTab = 'OVERVIEW' | 'FEEDBACK' | 'USERS';
type FeedbackFilter = 'ALL' | FeedbackStatus;
type UserFilter = 'ALL' | 'ACTIVE' | 'LOCKED' | 'ADMIN';

const FEEDBACK_STATUSES: FeedbackStatus[] = ['NEW', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED'];

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'U';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function buildLast7Days(baseIso: string): string[] {
  const [y, m, d] = baseIso.split('-').map(Number);
  const anchor = new Date(Date.UTC(y, m - 1, d));
  const days: string[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dt = new Date(anchor.getTime() - offset * 86_400_000);
    const yyyy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    days.push(`${yyyy}-${mm}-${dd}`);
  }
  return days;
}

interface AdminDashboardProps {
  fixedTab?: AdminTab;
  onOpenFeedback?: () => void;
  onOpenUsers?: () => void;
}

export function AdminDashboardScreen({ fixedTab, onOpenFeedback, onOpenUsers }: AdminDashboardProps = {}) {
  const { user } = useSession();
  const { palette, themeMode, t } = usePreferences();
  const isDark = themeMode === 'dark';
  const reduced = useReducedMotion();
  const keyboardHeight = useKeyboardHeight();
  const androidKbPad = Platform.OS === 'android' ? keyboardHeight : 0;

  const livePulse = useSharedValue(0);
  useEffect(() => {
    if (reduced) {
      return;
    }
    livePulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [livePulse, reduced]);

  const livePulseStyle = useAnimatedStyle(() => ({
    opacity: reduced ? 1 : 0.45 + livePulse.value * 0.55,
    transform: [{ scale: reduced ? 1 : 0.92 + livePulse.value * 0.14 }],
  }));

  const [innerTab, setInnerTab] = useState<AdminTab>('OVERVIEW');
  const tab = fixedTab ?? innerTab;
  const [feedbackFilter, setFeedbackFilter] = useState<FeedbackFilter>('ALL');
  const [userFilter, setUserFilter] = useState<UserFilter>('ALL');
  const [userQuery, setUserQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [editingItem, setEditingItem] = useState<AdminFeedbackItem | null>(null);
  const [draftStatus, setDraftStatus] = useState<FeedbackStatus>('IN_PROGRESS');
  const [draftNote, setDraftNote] = useState('');

  const isAdmin = user?.systemRole === 'ADMIN';
  const overview = useGetAdminOverviewQuery(undefined, { skip: !isAdmin });
  const allFeedback = useListAdminFeedbackQuery(undefined, { skip: !isAdmin });
  const usersList = useListAdminUsersQuery(userQuery, { skip: !isAdmin });

  const [updateFeedback, { isLoading: savingFeedback }] = useUpdateAdminFeedbackMutation();
  const [updateUserStatus, { isLoading: updatingUser }] = useUpdateAdminUserStatusMutation();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    playSound('tap', 0.5);
    await Promise.all([overview.refetch(), allFeedback.refetch(), usersList.refetch()]);
    setRefreshing(false);
  }, [overview, allFeedback, usersList]);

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

  const categoryIcon = (c: FeedbackCategory) => {
    switch (c) {
      case 'BUG':
        return Bug;
      case 'FEATURE':
        return Sparkles;
      case 'CONTENT':
        return BookOpen;
      case 'OTHER':
        return MessageSquare;
    }
  };

  const statusTone = (s: FeedbackStatus) => {
    switch (s) {
      case 'NEW':
        return { bg: palette.accentSoft, fg: palette.accentText, stripe: palette.accent };
      case 'IN_PROGRESS':
        return { bg: palette.primarySoft, fg: palette.primary, stripe: palette.primary };
      case 'RESOLVED':
        return { bg: palette.successSoft, fg: palette.success, stripe: palette.success };
      case 'DISMISSED':
        return { bg: palette.surfaceSunken, fg: palette.textSecondary, stripe: palette.borderStrong };
    }
  };

  const openTriageModal = (item: AdminFeedbackItem) => {
    playSound('tap', 0.6);
    setEditingItem(item);
    setDraftStatus(item.status === 'NEW' ? 'IN_PROGRESS' : item.status);
    setDraftNote(item.adminNote ?? '');
  };

  const quickResolve = async (item: AdminFeedbackItem) => {
    playSound('tap', 0.65);
    await runAction(() =>
      updateFeedback({
        id: item.id,
        status: 'RESOLVED',
        adminNote: item.adminNote,
      }).unwrap(),
    );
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

  const allFeedbackItems = useMemo(() => allFeedback.data ?? [], [allFeedback.data]);
  const filteredFeedback = useMemo(
    () =>
      feedbackFilter === 'ALL'
        ? allFeedbackItems
        : allFeedbackItems.filter(item => item.status === feedbackFilter),
    [allFeedbackItems, feedbackFilter],
  );

  const rawUsers = useMemo(() => usersList.data ?? [], [usersList.data]);
  const filteredUsers = useMemo(() => {
    if (userFilter === 'ACTIVE') {
      return rawUsers.filter(u => u.status === 'ACTIVE');
    }
    if (userFilter === 'LOCKED') {
      return rawUsers.filter(u => u.status === 'LOCKED');
    }
    if (userFilter === 'ADMIN') {
      return rawUsers.filter(u => u.systemRole === 'ADMIN');
    }
    return rawUsers;
  }, [rawUsers, userFilter]);

  const statusCounts = useMemo<Record<FeedbackStatus, number>>(() => {
    if (
      overview.data &&
      typeof overview.data.resolvedFeedbackCount === 'number' &&
      typeof overview.data.dismissedFeedbackCount === 'number'
    ) {
      return {
        NEW: overview.data.newFeedbackCount,
        IN_PROGRESS: overview.data.inProgressFeedbackCount,
        RESOLVED: overview.data.resolvedFeedbackCount,
        DISMISSED: overview.data.dismissedFeedbackCount,
      };
    }
    const base: Record<FeedbackStatus, number> = { NEW: 0, IN_PROGRESS: 0, RESOLVED: 0, DISMISSED: 0 };
    for (const item of allFeedbackItems) {
      base[item.status] = (base[item.status] ?? 0) + 1;
    }
    return base;
  }, [overview.data, allFeedbackItems]);

  const categoryCounts = useMemo<Record<FeedbackCategory, number>>(() => {
    if (overview.data?.feedbackByCategory) {
      return {
        BUG: overview.data.feedbackByCategory.BUG ?? 0,
        FEATURE: overview.data.feedbackByCategory.FEATURE ?? 0,
        CONTENT: overview.data.feedbackByCategory.CONTENT ?? 0,
        OTHER: overview.data.feedbackByCategory.OTHER ?? 0,
      };
    }
    const base: Record<FeedbackCategory, number> = { BUG: 0, FEATURE: 0, CONTENT: 0, OTHER: 0 };
    for (const item of allFeedbackItems) {
      base[item.category] = (base[item.category] ?? 0) + 1;
    }
    return base;
  }, [overview.data, allFeedbackItems]);

  const trendPoints = useMemo<DailyActivityPoint[]>(() => {
    if (overview.data?.dailyActivity && overview.data.dailyActivity.length > 0) {
      return overview.data.dailyActivity;
    }
    const days = buildLast7Days(todayVn());
    const signupsByDay = new Map<string, number>();
    const feedbackByDay = new Map<string, number>();
    for (const u of rawUsers) {
      const d = u.createdAt.slice(0, 10);
      signupsByDay.set(d, (signupsByDay.get(d) ?? 0) + 1);
    }
    for (const f of allFeedbackItems) {
      const d = f.createdAt.slice(0, 10);
      feedbackByDay.set(d, (feedbackByDay.get(d) ?? 0) + 1);
    }
    return days.map(date => ({
      date,
      signups: signupsByDay.get(date) ?? 0,
      feedback: feedbackByDay.get(date) ?? 0,
      events: 0,
    }));
  }, [overview.data, rawUsers, allFeedbackItems]);

  if (!isAdmin) {
    return (
      <Screen>
        <EmptyState icon={ShieldCheck} title={t('adminNoAccessTitle')} body={t('adminNoAccessBody')} />
      </Screen>
    );
  }

  const tabHeading =
    tab === 'OVERVIEW'
      ? t('adminTabOverview')
      : tab === 'FEEDBACK'
        ? t('adminTabFeedback')
        : t('adminTabUsers');

  const pendingCount = (overview.data?.newFeedbackCount ?? 0) + (overview.data?.inProgressFeedbackCount ?? 0);
  const totalFeedback = overview.data?.totalFeedbackCount ?? 0;
  const resolvedCount = Math.max(0, totalFeedback - pendingCount);
  const resolveRate = totalFeedback > 0 ? Math.round((resolvedCount / totalFeedback) * 100) : 100;
  const totalUsers = overview.data?.totalUsers ?? 0;
  const activeUsers = overview.data?.activeUsers ?? 0;
  const activeRate = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 100;

  return (
    <Screen
      edges={fixedTab ? ['top', 'left', 'right'] : ['left', 'right', 'bottom']}
      contentStyle={[styles.content, fixedTab && styles.tabContent]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.primary} />
      }
    >
      {fixedTab ? (
        <View style={styles.headerBlock}>
          <View style={styles.headerTopRow}>
            <View style={styles.headerSpacer} />
            <View
              style={[
                styles.livePill,
                {
                  backgroundColor: isDark ? 'rgba(20, 45, 36, 0.72)' : palette.successSoft,
                  borderColor: isDark ? 'rgba(74, 222, 128, 0.42)' : palette.success,
                },
              ]}
            >
              <Animated.View style={livePulseStyle}>
                <Radio size={12} color={palette.success} />
              </Animated.View>
              <AppText variant="caption" color={palette.success} style={styles.livePillText}>
                {t('adminLiveBadge').toUpperCase()}
              </AppText>
            </View>
            <Pressable
              onPress={onRefresh}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('adminRefreshLabel')}
              style={({ pressed }) => [
                styles.refreshBtn,
                { backgroundColor: palette.surface, borderColor: palette.border },
                pressed && styles.pressed,
              ]}
            >
              <RefreshCw size={15} color={palette.textSecondary} />
            </Pressable>
          </View>
          <AppText variant="display" color={palette.text} accessibilityRole="header" style={styles.upperTitle}>
            {tabHeading.toUpperCase()}
          </AppText>
          {tab === 'USERS' && (
            <AppText variant="caption" color={palette.textSecondary}>
              {t('adminSearchUsersLabel')} · {rawUsers.length} {t('adminUsersCountSuffix')}
            </AppText>
          )}
        </View>
      ) : (
        <Segmented<AdminTab>
          accessibilityLabel={t('navAdmin')}
          value={tab}
          onChange={setInnerTab}
          options={[
            { value: 'OVERVIEW', label: t('adminTabOverview') },
            { value: 'FEEDBACK', label: t('adminTabFeedback') },
            { value: 'USERS', label: t('adminTabUsers') },
          ]}
        />
      )}

      {tab === 'OVERVIEW' && (
        <>
          {overview.isLoading ? (
            <LoadingState label={t('commonLoading')} />
          ) : overview.isError || !overview.data ? (
            <ErrorState onRetry={overview.refetch} />
          ) : (
            <View style={styles.overviewWrap}>
              <Appear index={0}>
                <Pressable
                  onPress={() => {
                    playSound('tap', 0.7);
                    setFeedbackFilter(overview.data!.newFeedbackCount > 0 ? 'NEW' : 'ALL');
                    if (onOpenFeedback) {
                      onOpenFeedback();
                    } else {
                      setInnerTab('FEEDBACK');
                    }
                  }}
                  style={({ pressed }) => [
                    styles.heroBanner,
                    {
                      backgroundColor:
                        pendingCount > 0
                          ? isDark
                            ? 'rgba(45, 36, 24, 0.72)'
                            : palette.goldSoft
                          : isDark
                            ? 'rgba(20, 45, 36, 0.65)'
                            : palette.successSoft,
                      borderColor:
                        pendingCount > 0
                          ? isDark
                            ? 'rgba(245, 185, 81, 0.5)'
                            : palette.gold
                          : isDark
                            ? 'rgba(74, 222, 128, 0.45)'
                            : palette.success,
                    },
                    pressed && styles.cardPressed,
                  ]}
                >
                  <View style={styles.heroLeft}>
                    <View
                      style={[
                        styles.heroIconWrap,
                        {
                          backgroundColor: pendingCount > 0 ? palette.goldSoft : palette.successSoft,
                          borderColor:
                            pendingCount > 0
                              ? isDark
                                ? 'rgba(245, 185, 81, 0.45)'
                                : palette.gold
                              : isDark
                                ? 'rgba(74, 222, 128, 0.45)'
                                : palette.success,
                        },
                      ]}
                    >
                      {pendingCount > 0 ? (
                        <MessageSquareWarning size={20} color={palette.goldText} />
                      ) : (
                        <CheckCircle2 size={20} color={palette.success} />
                      )}
                    </View>
                    <View style={styles.flexBox}>
                      <AppText variant="title" color={palette.text}>
                        {pendingCount > 0 ? `${pendingCount} ${t('adminHeroPending')}` : t('adminHeroAllClear')}
                      </AppText>
                      <AppText variant="caption" color={palette.textSecondary}>
                        {t('adminHeroSub')}
                      </AppText>
                    </View>
                  </View>
                  <ChevronRight
                    size={20}
                    color={pendingCount > 0 ? palette.goldText : palette.success}
                    style={styles.noShrink}
                  />
                </Pressable>
              </Appear>

              <View style={styles.statGrid}>
                <Appear index={1} style={styles.statGridItem}>
                  <Pressable
                    onPress={() => {
                      playSound('tap', 0.65);
                      setUserFilter('ALL');
                      if (onOpenUsers) {
                        onOpenUsers();
                      } else {
                        setInnerTab('USERS');
                      }
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.glassStatCard,
                      {
                        backgroundColor: isDark ? 'rgba(192, 125, 255, 0.11)' : palette.surface,
                        borderColor: isDark ? 'rgba(192, 125, 255, 0.34)' : palette.borderStrong,
                      },
                      pressed && styles.cardPressed,
                    ]}
                  >
                    <View style={styles.statTitleRow}>
                      <Users size={15} color={palette.primary} />
                      <AppText variant="bodyStrong" numberOfLines={1} style={styles.statTitleTxt}>
                        {t('adminStatUsers')}
                      </AppText>
                      <ChevronRight size={14} color={palette.primary} />
                    </View>
                    <View style={styles.statValueRow}>
                      <AppText style={[styles.statValue, { color: palette.primary }]}>
                        {String(overview.data.totalUsers).padStart(2, '0')}
                      </AppText>
                      <View style={[styles.miniPctPill, { backgroundColor: palette.primarySoft }]}>
                        <AppText variant="caption" color={palette.primary} style={styles.miniPillTxt}>
                          {activeRate}% ACTIVE
                        </AppText>
                      </View>
                    </View>
                    <AppText variant="caption" color={palette.textSecondary} numberOfLines={2}>
                      {overview.data.activeUsers} {t('adminUsersCountSuffix')}
                    </AppText>
                  </Pressable>
                </Appear>

                <Appear index={2} style={styles.statGridItem}>
                  <Pressable
                    onPress={() => {
                      playSound('tap', 0.65);
                      setFeedbackFilter(overview.data!.newFeedbackCount > 0 ? 'NEW' : 'ALL');
                      if (onOpenFeedback) {
                        onOpenFeedback();
                      } else {
                        setInnerTab('FEEDBACK');
                      }
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.glassStatCard,
                      {
                        backgroundColor: isDark ? 'rgba(68, 212, 247, 0.10)' : palette.surface,
                        borderColor: isDark ? 'rgba(68, 212, 247, 0.32)' : palette.borderStrong,
                      },
                      pressed && styles.cardPressed,
                    ]}
                  >
                    <View style={styles.statTitleRow}>
                      <MessageSquareWarning size={15} color={palette.accentText} />
                      <AppText variant="bodyStrong" numberOfLines={1} style={styles.statTitleTxt}>
                        {t('adminStatNewFeedback')}
                      </AppText>
                      <ChevronRight size={14} color={palette.accentText} />
                    </View>
                    <View style={styles.statValueRow}>
                      <AppText style={[styles.statValue, { color: palette.accentText }]}>
                        {String(overview.data.newFeedbackCount).padStart(2, '0')}
                      </AppText>
                      <View style={[styles.miniPctPill, { backgroundColor: palette.accentSoft }]}>
                        <AppText variant="caption" color={palette.accentText} style={styles.miniPillTxt}>
                          CHỜ XỬ LÝ
                        </AppText>
                      </View>
                    </View>
                    <AppText variant="caption" color={palette.textSecondary} numberOfLines={2}>
                      {overview.data.totalFeedbackCount} {t('adminStatTotal')}
                    </AppText>
                  </Pressable>
                </Appear>

                <Appear index={3} style={styles.statGridItem}>
                  <Pressable
                    onPress={() => {
                      playSound('tap', 0.65);
                      setUserFilter('ACTIVE');
                      if (onOpenUsers) {
                        onOpenUsers();
                      } else {
                        setInnerTab('USERS');
                      }
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.glassStatCard,
                      {
                        backgroundColor: isDark ? 'rgba(245, 185, 81, 0.10)' : palette.surface,
                        borderColor: isDark ? 'rgba(245, 185, 81, 0.32)' : palette.borderStrong,
                      },
                      pressed && styles.cardPressed,
                    ]}
                  >
                    <View style={styles.statTitleRow}>
                      <ShieldCheck size={15} color={palette.goldText} />
                      <AppText variant="bodyStrong" numberOfLines={1} style={styles.statTitleTxt}>
                        {t('adminStatFamilies')}
                      </AppText>
                      <ChevronRight size={14} color={palette.goldText} />
                    </View>
                    <View style={styles.statValueRow}>
                      <AppText style={[styles.statValue, { color: palette.goldText }]}>
                        {String(overview.data.totalFamilies).padStart(2, '0')}
                      </AppText>
                      <View style={[styles.miniPctPill, { backgroundColor: palette.goldSoft }]}>
                        <AppText variant="caption" color={palette.goldText} style={styles.miniPillTxt}>
                          HOẠT ĐỘNG
                        </AppText>
                      </View>
                    </View>
                    <AppText variant="caption" color={palette.textSecondary} numberOfLines={2}>
                      {t('adminStatSharedGroups')}
                    </AppText>
                  </Pressable>
                </Appear>

                <Appear index={4} style={styles.statGridItem}>
                  <Pressable
                    onPress={() => {
                      playSound('tap', 0.65);
                      setFeedbackFilter('ALL');
                      if (onOpenFeedback) {
                        onOpenFeedback();
                      } else {
                        setInnerTab('FEEDBACK');
                      }
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.glassStatCard,
                      {
                        backgroundColor: isDark ? 'rgba(74, 222, 128, 0.10)' : palette.surface,
                        borderColor: isDark ? 'rgba(74, 222, 128, 0.32)' : palette.borderStrong,
                      },
                      pressed && styles.cardPressed,
                    ]}
                  >
                    <View style={styles.statTitleRow}>
                      <CalendarDays size={15} color={palette.success} />
                      <AppText variant="bodyStrong" numberOfLines={1} style={styles.statTitleTxt}>
                        {t('adminStatEvents')}
                      </AppText>
                      <ChevronRight size={14} color={palette.success} />
                    </View>
                    <View style={styles.statValueRow}>
                      <AppText style={[styles.statValue, { color: palette.success }]}>
                        {String(overview.data.totalEvents).padStart(2, '0')}
                      </AppText>
                      <View style={[styles.miniPctPill, { backgroundColor: palette.successSoft }]}>
                        <AppText variant="caption" color={palette.success} style={styles.miniPillTxt}>
                          HỆ THỐNG
                        </AppText>
                      </View>
                    </View>
                    <AppText variant="caption" color={palette.textSecondary} numberOfLines={2}>
                      {t('adminStatSavedEvents')}
                    </AppText>
                  </Pressable>
                </Appear>
              </View>

              <Appear index={5} style={styles.sectionBlock}>
                <SectionHeader title={t('adminHealthTitle')} />
                <Card style={styles.healthCard}>
                  <View style={styles.metricBlock}>
                    <View style={styles.metricTop}>
                      <AppText variant="body" color={palette.text}>
                        {t('adminHealthActiveRate')} →
                      </AppText>
                      <AppText variant="bodyStrong" color={palette.success}>
                        {overview.data.activeUsers}/{overview.data.totalUsers} ({activeRate}%)
                      </AppText>
                    </View>
                    <View style={styles.segTrackRow}>
                      {Array.from({ length: 10 }, (_, idx) => {
                        const filled = idx < Math.round(activeRate / 10);
                        return (
                          <View
                            key={`act-seg-${idx}`}
                            style={[
                              styles.segPill,
                              { backgroundColor: filled ? palette.success : palette.surfaceSunken },
                            ]}
                          />
                        );
                      })}
                    </View>
                  </View>

                  <Divider />

                  <View style={styles.metricBlock}>
                    <View style={styles.metricTop}>
                      <AppText variant="body" color={palette.text}>
                        {t('adminHealthResolveRate')} →
                      </AppText>
                      <AppText variant="bodyStrong" color={palette.accentText}>
                        {resolvedCount}/{totalFeedback} ({resolveRate}%)
                      </AppText>
                    </View>
                    <View style={styles.segTrackRow}>
                      {Array.from({ length: 10 }, (_, idx) => {
                        const filled = idx < Math.round(resolveRate / 10);
                        return (
                          <View
                            key={`res-seg-${idx}`}
                            style={[
                              styles.segPill,
                              { backgroundColor: filled ? palette.accentText : palette.surfaceSunken },
                            ]}
                          />
                        );
                      })}
                    </View>
                  </View>
                </Card>
              </Appear>

              <View style={styles.sectionBlock}>
                <SectionHeader title={t('adminChartTrendTitle')} />
                <ActivityTrendChart points={trendPoints} />
              </View>

              <View style={styles.sectionBlock}>
                <SectionHeader title={t('adminChartStatusTitle')} />
                <FeedbackDonutChart
                  counts={statusCounts}
                  onSelectStatus={st => {
                    setFeedbackFilter(st);
                    if (onOpenFeedback) {
                      onOpenFeedback();
                    } else {
                      setInnerTab('FEEDBACK');
                    }
                  }}
                />
              </View>

              <View style={styles.sectionBlock}>
                <SectionHeader title={t('adminChartCategoryTitle')} />
                <CategoryBreakdownChart byCategory={categoryCounts} />
              </View>

              {/* Charts section */}
            </View>
          )}
        </>
      )}

      {tab === 'FEEDBACK' && (
        <View style={styles.listWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <Chip
              label={`${t('calendarFilterAll')} (${allFeedbackItems.length})`}
              selected={feedbackFilter === 'ALL'}
              onPress={() => setFeedbackFilter('ALL')}
            />
            {FEEDBACK_STATUSES.map(s => (
              <Chip
                key={s}
                label={`${feedbackStatusLabel(s)} (${statusCounts[s] ?? 0})`}
                selected={feedbackFilter === s}
                onPress={() => setFeedbackFilter(s)}
              />
            ))}
          </ScrollView>

          {allFeedback.isLoading ? (
            <LoadingState label={t('commonLoading')} />
          ) : allFeedback.isError ? (
            <ErrorState onRetry={allFeedback.refetch} />
          ) : filteredFeedback.length === 0 ? (
            <EmptyState
              icon={MessageSquareWarning}
              title={t('adminFeedbackEmptyTitle')}
              body={t('adminFeedbackEmptyBody')}
            />
          ) : (
            filteredFeedback.map(item => {
              const tone = statusTone(item.status);
              const CatIcon = categoryIcon(item.category);
              return (
                <Card key={item.id} style={styles.feedbackCard}>
                  <View style={[styles.stripe, { backgroundColor: tone.stripe }]} />
                  <View style={styles.feedbackInner}>
                    <View style={styles.itemTop}>
                      <View style={[styles.catBadge, { backgroundColor: palette.surfaceSunken }]}>
                        <CatIcon size={13} color={palette.primary} />
                        <AppText variant="caption" color={palette.text} numberOfLines={1}>
                          {feedbackCategoryLabel(item.category)}
                        </AppText>
                      </View>
                      <View style={[styles.pillTag, styles.noShrink, { backgroundColor: tone.bg }]}>
                        <AppText variant="caption" color={tone.fg} numberOfLines={1}>
                          {feedbackStatusLabel(item.status)}
                        </AppText>
                      </View>
                    </View>

                    <AppText variant="body" style={styles.msgText}>
                      {item.message}
                    </AppText>

                    <View style={styles.senderRow}>
                      <View style={[styles.initialsCircle, styles.noShrink, { backgroundColor: palette.primarySoft }]}>
                        <AppText style={[styles.initialsText, { color: palette.primary }]}>
                          {initialsOf(item.userFullName)}
                        </AppText>
                      </View>
                      <View style={styles.flexBox}>
                        <AppText variant="bodyStrong" numberOfLines={1}>
                          {item.userFullName}
                        </AppText>
                        <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                          {item.userEmail}
                        </AppText>
                      </View>
                      <View style={styles.metaRight}>
                        <AppText variant="caption" color={palette.textSecondary}>
                          {formatDate(item.createdAt.slice(0, 10))}
                        </AppText>
                        {(item.appVersion || item.platform) && (
                          <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                            {item.appVersion ? `v${item.appVersion}` : ''}
                            {item.appVersion && item.platform ? ' · ' : ''}
                            {item.platform ?? ''}
                          </AppText>
                        )}
                      </View>
                    </View>

                    {item.adminNote ? (
                      <View
                        style={[
                          styles.noteBox,
                          { backgroundColor: palette.surfaceSunken, borderColor: palette.border },
                        ]}
                      >
                        <AppText variant="caption" color={palette.textSecondary}>
                          {t('adminNoteLabel')}: {item.adminNote}
                        </AppText>
                      </View>
                    ) : null}

                    <View style={styles.actionRow}>
                      <View style={styles.flexBtn}>
                        <Button
                          label={t('adminHandleFeedbackBtn')}
                          variant="secondary"
                          onPress={() => openTriageModal(item)}
                          fullWidth
                        />
                      </View>
                      {item.status !== 'RESOLVED' && (
                        <View style={styles.flexBtn}>
                          <Button
                            label={t('adminQuickResolveBtn')}
                            variant="primary"
                            icon={Check}
                            loading={savingFeedback}
                            onPress={() => quickResolve(item)}
                            fullWidth
                          />
                        </View>
                      )}
                    </View>
                  </View>
                </Card>
              );
            })
          )}
        </View>
      )}

      {tab === 'USERS' && (
        <View style={styles.listWrap}>
          <TextField
            label={`${t('adminSearchUsersLabel')} (${filteredUsers.length} ${t('adminUsersCountSuffix')})`}
            placeholder={t('adminSearchUsersPlaceholder')}
            value={userQuery}
            onChangeText={setUserQuery}
            compact
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <Chip
              label={`${t('calendarFilterAll')} (${rawUsers.length})`}
              selected={userFilter === 'ALL'}
              onPress={() => setUserFilter('ALL')}
            />
            <Chip
              label={`${t('adminUserFilterActive')} (${rawUsers.filter(u => u.status === 'ACTIVE').length})`}
              selected={userFilter === 'ACTIVE'}
              onPress={() => setUserFilter('ACTIVE')}
            />
            <Chip
              label={`${t('adminUserFilterLocked')} (${rawUsers.filter(u => u.status === 'LOCKED').length})`}
              selected={userFilter === 'LOCKED'}
              onPress={() => setUserFilter('LOCKED')}
            />
            <Chip
              label={`${t('adminUserFilterAdmin')} (${rawUsers.filter(u => u.systemRole === 'ADMIN').length})`}
              selected={userFilter === 'ADMIN'}
              onPress={() => setUserFilter('ADMIN')}
            />
          </ScrollView>

          {usersList.isLoading ? (
            <LoadingState label={t('commonLoading')} />
          ) : usersList.isError ? (
            <ErrorState onRetry={usersList.refetch} />
          ) : filteredUsers.length === 0 ? (
            <EmptyState icon={Users} title={t('adminUsersEmptyTitle')} body={t('adminUsersEmptyBody')} />
          ) : (
            filteredUsers.map(item => {
              const isSelf = String(item.id) === user.id;
              const isTargetAdmin = item.systemRole === 'ADMIN';
              const isLocked = item.status === 'LOCKED';
              return (
                <Card key={item.id} style={styles.userCard}>
                  <View style={styles.userTopRow}>
                    <View
                      style={[
                        styles.userAvatarCircle,
                        styles.noShrink,
                        {
                          backgroundColor: isLocked
                            ? palette.dangerSoft
                            : isTargetAdmin
                              ? palette.primarySoft
                              : palette.surfaceSunken,
                          borderColor: isLocked ? palette.danger : palette.border,
                        },
                      ]}
                    >
                      <AppText
                        style={[
                          styles.userAvatarText,
                          { color: isLocked ? palette.danger : palette.primary },
                        ]}
                      >
                        {initialsOf(item.fullName)}
                      </AppText>
                    </View>
                    <View style={styles.flexBox}>
                      <View style={styles.nameBadges}>
                        <AppText variant="bodyStrong" numberOfLines={1} style={styles.userNameFlex}>
                          {item.fullName}
                        </AppText>
                        {isTargetAdmin ? (
                          <View style={[styles.pillTag, styles.noShrink, { backgroundColor: palette.primarySoft }]}>
                            <AppText variant="caption" color={palette.primary}>
                              ADMIN
                            </AppText>
                          </View>
                        ) : isLocked ? (
                          <View style={[styles.pillTag, styles.noShrink, { backgroundColor: palette.dangerSoft }]}>
                            <AppText variant="caption" color={palette.danger}>
                              {t('adminLockedBadge')}
                            </AppText>
                          </View>
                        ) : (
                          <View style={[styles.pillTag, styles.noShrink, { backgroundColor: palette.successSoft }]}>
                            <AppText variant="caption" color={palette.success}>
                              {t('adminActiveBadge')}
                            </AppText>
                          </View>
                        )}
                      </View>
                      <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                        {item.email}
                        {item.phone ? ` · ${item.phone}` : ''}
                      </AppText>
                      <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                        {item.familyCount} {t('profileFamiliesCount')} · {formatDate(item.createdAt.slice(0, 10))}
                      </AppText>
                    </View>
                  </View>

                  {!isSelf && !isTargetAdmin && (
                    <Button
                      label={isLocked ? t('adminUnlockAction') : t('adminLockAction')}
                      variant={isLocked ? 'secondary' : 'danger'}
                      icon={isLocked ? Unlock : Lock}
                      loading={updatingUser}
                      onPress={() => confirmToggleUser(item)}
                      fullWidth
                    />
                  )}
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
              <AppText variant="title" style={styles.healthLabelText}>
                {t('adminTriageModalTitle')}
              </AppText>
              <Pressable onPress={() => setEditingItem(null)} hitSlop={12} accessibilityLabel={t('commonClose')}>
                <X size={20} color={palette.textSecondary} />
              </Pressable>
            </View>

            {editingItem && (
              <View style={[styles.quoteBox, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
                <AppText variant="caption" color={palette.textSecondary} numberOfLines={3}>
                  {editingItem.userFullName}: “{editingItem.message}”
                </AppText>
              </View>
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
  tabContent: { paddingBottom: 112 },
  headerBlock: { gap: spacing.xs },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  headerSpacer: { width: 36 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  livePillText: { fontSize: 11, fontFamily: fonts.sansSemiBold, letterSpacing: 0.6 },
  upperTitle: { letterSpacing: 0.6, marginTop: 2 },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.78 },
  cardPressed: { opacity: 0.86, transform: [{ scale: 0.97 }] },
  noShrink: { flexShrink: 0 },
  flexBox: { flex: 1, minWidth: 0, gap: 2 },
  overviewWrap: { gap: spacing.md },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: spacing.sm,
  },
  heroLeft: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  heroIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  statGridItem: { width: '48.5%' },
  glassStatCard: {
    width: '100%',
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: 6,
  },
  statTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statTitleTxt: { flex: 1 },
  statValueRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  miniPctPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.pill },
  miniPillTxt: { fontSize: 10, fontFamily: fonts.sansSemiBold, letterSpacing: 0.3 },
  statValue: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34 },
  sectionBlock: { gap: spacing.sm, marginTop: spacing.xs },
  healthCard: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  metricBlock: { paddingVertical: spacing.sm, gap: spacing.xs + 2 },
  metricTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  segTrackRow: { flexDirection: 'row', gap: 5 },
  segPill: { flex: 1, height: 6, borderRadius: 3 },
  healthLabelText: { flex: 1, flexShrink: 1 },
  pillTag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  listWrap: { gap: spacing.sm },
  filterRow: { gap: spacing.xs + 2, paddingVertical: 2 },
  feedbackCard: { flexDirection: 'row', padding: 0, overflow: 'hidden' },
  stripe: { width: 4 },
  feedbackInner: { flex: 1, minWidth: 0, padding: spacing.md, gap: spacing.sm },
  itemTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs },
  catBadge: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  msgText: { lineHeight: 21 },
  senderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: 2 },
  initialsCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: { fontFamily: fonts.sansSemiBold, fontSize: 12 },
  metaRight: { alignItems: 'flex-end', gap: 1, maxWidth: '42%', flexShrink: 0 },
  noteBox: { padding: spacing.sm, borderRadius: radius.md, borderWidth: 1 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  flexBtn: { flex: 1, minWidth: 130 },
  userCard: { padding: spacing.md, gap: spacing.md },
  userTopRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  userAvatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: { fontFamily: fonts.sansSemiBold, fontSize: 14 },
  nameBadges: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs },
  userNameFlex: { flex: 1, flexShrink: 1 },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: { gap: spacing.md, padding: spacing.lg },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  quoteBox: { padding: spacing.sm, borderRadius: radius.md, borderWidth: 1 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
});
