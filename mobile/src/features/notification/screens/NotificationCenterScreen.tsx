import React, { useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Bell, BellRing, CalendarPlus, CheckCheck, EyeOff } from 'lucide-react-native';
import { AppText, Button, EmptyState, ErrorState, LoadingState } from '../../../shared/ui';
import { fonts, iconSize, radius, spacing, usePreferences, type SpecialReminderPrefs } from '../../../shared/theme';
import { AppNotification } from '../../../shared/types/domain';
import { useSession } from '../../../app/session/SessionContext';
import type { RootScreenProps } from '../../../app/navigation/types';
import { useGetNotificationsQuery, useMarkAllReadMutation, useMarkReadMutation } from '../api/notificationApi';

type TabKey = 'INBOX' | 'REMINDERS';

function timeAgo(iso: string): string {
  const diffMin = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 1) {
    return 'Vừa xong';
  }
  if (diffMin < 60) {
    return `${diffMin} phút trước`;
  }
  const h = Math.round(diffMin / 60);
  if (h < 24) {
    return `${h} giờ trước`;
  }
  const d = Math.round(h / 24);
  return d === 1 ? 'Hôm qua' : `${d} ngày trước`;
}

/** Header action; shown only while something is unread. */
function MarkAllReadButton() {
  const { unreadCount } = useSession();
  const [markAllRead] = useMarkAllReadMutation();
  if (unreadCount === 0) {
    return null;
  }
  return <Button label="Đọc hết" variant="ghost" onPress={() => markAllRead()} style={styles.headerBtn} />;
}

export const renderMarkAllRead = () => <MarkAllReadButton />;

const IMPORTANT_LUNAR: { key: keyof SpecialReminderPrefs; title: string; sub: string; time: string }[] = [
  { key: 'lunarFirst', title: 'Mùng 1 âm lịch', sub: '1 Âm lịch hàng tháng', time: '07:00' },
  { key: 'lunarFull', title: 'Ngày Rằm', sub: '15 Âm lịch hàng tháng', time: '07:00' },
];

const TRADITIONAL_HOLIDAYS: { key: keyof SpecialReminderPrefs; title: string; sub: string; time: string }[] = [
  { key: 'tet', title: 'Tết Nguyên Đán (Mùng 1–3)', sub: '01–03/01 Âm lịch', time: '07:00' },
  { key: 'hungKing', title: 'Giỗ Tổ Hùng Vương', sub: '10/03 Âm lịch', time: '07:00' },
  { key: 'vuLan', title: 'Lễ Vu Lan', sub: '15/07 Âm lịch', time: '07:00' },
  { key: 'midAutumn', title: 'Tết Trung Thu', sub: '15/08 Âm lịch', time: '07:00' },
  { key: 'kitchenGod', title: 'Ông Công Ông Táo', sub: '23/12 Âm lịch', time: '07:00' },
];

export function NotificationCenterScreen({ navigation }: RootScreenProps<'Notifications'>) {
  const { families, activeFamily, setActiveFamily } = useSession();
  const { palette, t, specialReminders, toggleSpecialReminder, setAllSpecialReminders } = usePreferences();
  const [tab, setTab] = useState<TabKey>('INBOX');
  const { data, isLoading, isError, refetch, isFetching } = useGetNotificationsQuery();
  const [markRead] = useMarkReadMutation();
  const notifications = data?.items ?? [];

  const open = (n: AppNotification) => {
    if (!n.read) {
      markRead(n.id);
    }
    if (!n.eventId || !n.eventDate) {
      return;
    }
    if (n.familyId && n.familyId !== activeFamily?.id) {
      if (!families.some(f => f.id === n.familyId)) {
        return;
      }
      setActiveFamily(n.familyId);
    }
    navigation.navigate('EventDetail', { eventId: n.eventId, date: n.eventDate });
  };

  if (isLoading && tab === 'INBOX') {
    return <LoadingState />;
  }
  if (isError && !data && tab === 'INBOX') {
    return <ErrorState onRetry={refetch} />;
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={[styles.tabRow, { borderBottomColor: palette.border }]}>
        <Pressable
          onPress={() => setTab('INBOX')}
          style={[styles.tabBtn, tab === 'INBOX' && { borderBottomColor: palette.primary }]}
        >
          <AppText
            style={[
              styles.tabText,
              { color: tab === 'INBOX' ? palette.primary : palette.textSecondary },
              tab === 'INBOX' && styles.tabTextActive,
            ]}
          >
            {t('notifTabInbox')}
          </AppText>
        </Pressable>
        <Pressable
          onPress={() => setTab('REMINDERS')}
          style={[styles.tabBtn, tab === 'REMINDERS' && { borderBottomColor: palette.primary }]}
        >
          <AppText
            style={[
              styles.tabText,
              { color: tab === 'REMINDERS' ? palette.primary : palette.textSecondary },
              tab === 'REMINDERS' && styles.tabTextActive,
            ]}
          >
            {t('notifTabSettings')}
          </AppText>
        </Pressable>
      </View>

      {tab === 'INBOX' ? (
        <FlatList
          style={styles.flex}
          refreshControl={
            <RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => { refetch(); }} colors={[palette.primary]} />
          }
          contentContainerStyle={notifications.length === 0 ? styles.emptyContent : styles.content}
          data={notifications}
          keyExtractor={n => n.id}
          ItemSeparatorComponent={Separator}
          ListEmptyComponent={
            <EmptyState
              icon={Bell}
              title={t('notifEmpty')}
              body="Khi sắp đến ngày giỗ, sinh nhật hay buổi họp mặt, nhắc nhở sẽ hiện ở đây."
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => open(item)}
              accessibilityRole="button"
              accessibilityLabel={`${item.read ? '' : 'Chưa đọc. '}${item.title}. ${item.body}`}
              style={({ pressed }) => [
                styles.item,
                { backgroundColor: palette.surface, borderColor: palette.border },
                !item.read && { borderColor: palette.primary, backgroundColor: palette.primarySoft },
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.icon, { backgroundColor: item.read ? palette.surfaceSunken : palette.surface }]}>
                {item.type === 'NEW_EVENT' ? (
                  <CalendarPlus size={iconSize.md} color={item.read ? palette.textSecondary : palette.primary} />
                ) : (
                  <BellRing size={iconSize.md} color={item.read ? palette.textSecondary : palette.goldText} />
                )}
              </View>
              <View style={styles.text}>
                <AppText variant={item.read ? 'body' : 'bodyStrong'}>{item.title}</AppText>
                <AppText variant="caption" color={palette.textSecondary}>
                  {item.body}
                </AppText>
                <AppText variant="caption" color={palette.textSecondary}>
                  {timeAgo(item.createdAt)}
                </AppText>
              </View>
              {!item.read && <View style={[styles.dot, { backgroundColor: palette.primary }]} />}
            </Pressable>
          )}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.bulkRow}>
            <Pressable onPress={() => setAllSpecialReminders(false)} style={styles.bulkBtn}>
              <EyeOff size={15} color={palette.textSecondary} />
              <AppText variant="caption" color={palette.textSecondary}>
                {t('notifDisableAll')}
              </AppText>
            </Pressable>
            <Pressable onPress={() => setAllSpecialReminders(true)} style={styles.bulkBtn}>
              <CheckCheck size={15} color={palette.primary} />
              <AppText variant="caption" color={palette.primary}>
                {t('notifEnableAll')}
              </AppText>
            </Pressable>
          </View>

          <AppText style={[styles.sectionKicker, { color: palette.primary }]}>{t('notifImportantLunar')}</AppText>
          {IMPORTANT_LUNAR.map(item => (
            <ReminderToggleRow
              key={item.key}
              title={item.title}
              sub={item.sub}
              time={item.time}
              value={specialReminders[item.key]}
              onToggle={() => toggleSpecialReminder(item.key)}
            />
          ))}

          <AppText style={[styles.sectionKicker, styles.sectionSpaced, { color: palette.primary }]}>{t('notifTraditional')}</AppText>
          {TRADITIONAL_HOLIDAYS.map(item => (
            <ReminderToggleRow
              key={item.key}
              title={item.title}
              sub={item.sub}
              time={item.time}
              value={specialReminders[item.key]}
              onToggle={() => toggleSpecialReminder(item.key)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function ReminderToggleRow({
  title,
  sub,
  time,
  value,
  onToggle,
}: {
  title: string;
  sub: string;
  time: string;
  value: boolean;
  onToggle: () => void;
}) {
  const { palette } = usePreferences();
  return (
    <View style={[styles.remRow, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" color={palette.textSecondary}>
          ({sub})
        </AppText>
        <View style={[styles.timeBadge, { backgroundColor: palette.surfaceSunken }]}>
          <AppText style={[styles.timeText, { color: palette.textSecondary }]}>{time}</AppText>
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: palette.border, true: palette.primary }}
        thumbColor={value ? palette.textOnPrimary : palette.textSecondary}
      />
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    paddingHorizontal: spacing.lg,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: { fontFamily: fonts.sansMedium, fontSize: 15 },
  tabTextActive: { fontFamily: fonts.sansSemiBold },
  content: { padding: spacing.lg, gap: spacing.sm },
  emptyContent: { flexGrow: 1 },
  headerBtn: { minHeight: 40, paddingHorizontal: spacing.sm },
  item: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  pressed: { opacity: 0.75 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  separator: { height: spacing.sm },
  bulkRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.lg, paddingBottom: spacing.xs },
  bulkBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sectionKicker: { fontFamily: fonts.sansSemiBold, fontSize: 12, letterSpacing: 1.2 },
  sectionSpaced: { marginTop: spacing.md },
  remRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  timeBadge: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  timeText: { fontFamily: fonts.sansMedium, fontSize: 12 },
});
