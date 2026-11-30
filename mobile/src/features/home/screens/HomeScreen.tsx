import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell,
  BookOpenText,
  CalendarDays,
  CalendarPlus,
  ChevronRight,
  CloudSun,
  Flame,
  Heart,
  Lock,
  Moon,
  Sparkles,
  Sun,
  Users,
  Volume2,
  VolumeX,
  type LucideIcon,
} from 'lucide-react-native';
import { AppText, Avatar, Card, Divider } from '../../../shared/ui';
import { Candle } from '../../../shared/ui/family/Ambient';
import { SkyBackground } from '../../../shared/ui/soft/SkyBackground';
import { Appear } from '../../../shared/ui/soft/Appear';
import { PressScale } from '../../../shared/ui/soft/PressScale';
import {
  colors,
  fonts,
  iconSize,
  moodOf,
  moods,
  radius,
  shadow,
  spacing,
  usePreferences,
} from '../../../shared/theme';
import type { DayMood } from '../../../shared/theme';
import { EventOccurrence, IsoDate } from '../../../shared/types/domain';
import { addDays, diffDays, formatDayMonth, todayVn } from '../../../shared/utils/date';
import { useSession } from '../../../app/session/SessionContext';
import type { TabScreenProps } from '../../../app/navigation/types';
import { formatLunar } from '../../../shared/utils/lunarFormat';
import { useGetUpcomingQuery } from '../../calendar/api/calendarApi';
import { useLunarDays } from '../../calendar/useLunarDays';
import { useGetMembersQuery } from '../../family/api/familyApi';
import { WelcomeCard } from '../components/WelcomeCard';
import { EventRow } from '../../calendar/components/EventRow';
import { TearOffSheet, SheetDay } from '../components/TearOffSheet';
import { FamilyHero } from '../components/FamilyHero';
import { fetchCityWeather, type WeatherSummary } from '../../utilities/api/weatherApi';

function hourVn(): number {
  return new Date(Date.now() + 7 * 3600 * 1000).getUTCHours();
}

function greeting(h: number): string {
  if (h < 11) {
    return 'Chào buổi sáng';
  }
  if (h < 14) {
    return 'Chào buổi trưa';
  }
  if (h < 18) {
    return 'Chào buổi chiều';
  }
  return 'Chào buổi tối';
}

function moodBadgeFor(mood: DayMood, h: number): { icon: LucideIcon; label: string; tint: string } {
  switch (mood) {
    case 'memorial':
      return { icon: Flame, label: 'Tưởng nhớ', tint: colors.goldText };
    case 'birthday':
      return { icon: Sparkles, label: 'Sinh nhật', tint: colors.goldText };
    case 'wedding':
      return { icon: Heart, label: 'Kỷ niệm', tint: colors.primary };
    case 'holiday':
      return { icon: Sparkles, label: 'Ngày lễ', tint: colors.primary };
    default:
      if (h >= 20 || h < 5) {
        return { icon: Moon, label: 'Bình an', tint: colors.goldText };
      }
      return { icon: Sun, label: 'Ấm áp', tint: colors.goldText };
  }
}

export function HomeScreen({ navigation }: TabScreenProps<'Home'>) {
  const insets = useSafeAreaInsets();
  const { effectsEnabled, palette, weatherCity } = usePreferences();
  const {
    user,
    activeFamily,
    personalCalendar,
    familiesLoading,
    unreadCount,
    soundOn,
    toggleSound,
  } = useSession();
  const today = todayVn();
  const h = hourVn();
  const familyId = activeFamily?.id ?? '';
  const firstName = useMemo(
    () => user?.fullName.split(' ').pop() ?? '',
    [user],
  );
  const { data: members = [] } = useGetMembersQuery(familyId, {
    skip: !familyId,
  });
  // a brand-new account belongs to no family yet: welcome them instead of showing an empty family card
  const noFamily = !familiesLoading && !activeFamily;

  // one request for the next 120 days feeds the sheet, the memorial card and the "upcoming" list
  const { data: soon = [] } = useGetUpcomingQuery({ familyId, days: 120 }, { skip: !familyId });
  const { data: personalSoon = [] } = useGetUpcomingQuery(
    { familyId: personalCalendar?.id ?? '', days: 30 },
    { skip: !personalCalendar?.id },
  );
  // lunar dates come from the server, for the month on the sheet and the next one
  const [sheetDate, setSheetDate] = useState(today);
  const { lunarOf } = useLunarDays(sheetDate);
  const [myWeather, setMyWeather] = useState<WeatherSummary | null>(null);

  useEffect(() => {
    let active = true;
    fetchCityWeather(weatherCity)
      .then(res => {
        if (active) setMyWeather(res);
      })
      .catch(() => {
        // Weather is optional on Home; ignore offline failure
      });
    return () => {
      active = false;
    };
  }, [weatherCity]);

  const getDay = useCallback(
    (date: IsoDate): SheetDay => ({
      date,
      lunar: lunarOf(date),
      events: soon.filter(e => e.date === date),
    }),
    [lunarOf, soon],
  );
  const mood = moodOf(soon.filter(e => e.date === today).map(e => e.type));
  const moodBadge = moodBadgeFor(mood, h);
  const nextMemorial = soon.find(e => e.type === 'DEATH_ANNIVERSARY');
  const in30 = addDays(today, 30);
  const others = soon
    .filter(e => e.type !== 'DEATH_ANNIVERSARY' && e.date <= in30)
    .slice(0, 3);
  const open = (e: EventOccurrence) =>
    navigation.navigate('EventDetail', { eventId: e.eventId, date: e.date });

  const actions: QuickActionProps[] = [
    {
      icon: CalendarDays,
      label: 'Lịch\ncả nhà',
      tint: palette.primary,
      soft: palette.primarySoft,
      onPress: () => navigation.navigate('Calendar'),
    },
    {
      icon: Users,
      label: 'Thành\nviên',
      tint: palette.leaf,
      soft: palette.successSoft,
      onPress: () => navigation.navigate('FamilyMembers', { familyId }),
    },
    {
      icon: Bell,
      label: 'Nhắc\nnhở',
      tint: palette.goldText,
      soft: palette.goldSoft,
      onPress: () => navigation.navigate('Notifications'),
    },
    {
      icon: CalendarPlus,
      label: 'Thêm\nsự kiện',
      tint: palette.danger,
      soft: palette.dangerSoft,
      onPress: () => navigation.navigate('CreateEvent', { date: today }),
    },
  ];

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <SkyBackground height={460 + insets.top} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.md,
            paddingLeft: spacing.md + insets.left,
            paddingRight: spacing.md + insets.right,
            paddingBottom: 110 + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {myWeather ? (
          <PressScale
            onPress={() => navigation.navigate('Utilities', { section: 'WEATHER' })}
            style={[
              styles.weatherCornerPill,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
            accessibilityLabel={`Thời tiết ${myWeather.city.name} ${myWeather.currentTemp} độ`}
          >
            <CloudSun size={14} color={palette.primary} />
            <AppText
              variant="caption"
              color={palette.textSecondary}
              numberOfLines={1}
              style={styles.weatherCornerCity}
            >
              {myWeather.city.addressDetail ?? myWeather.city.name}
            </AppText>
            <AppText variant="label" color={palette.primary}>
              {myWeather.currentTemp}°
            </AppText>
          </PressScale>
        ) : null}

        <Appear style={styles.header}>
          <Avatar name={user?.fullName ?? ''} face="bo" size={52} ring />
          <View style={styles.flex}>
            <AppText variant="caption" color={palette.textSecondary}>
              {greeting(h)},
            </AppText>
            <AppText
              color={palette.text}
              style={styles.name}
              accessibilityRole="header"
              numberOfLines={1}
            >
              {firstName}
            </AppText>
          </View>
          <RoundIcon
            icon={soundOn ? Volume2 : VolumeX}
            label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
            onPress={toggleSound}
            muted={!soundOn}
          />
          <RoundIcon
            icon={Bell}
            label="Thông báo"
            onPress={() => navigation.navigate('Notifications')}
            badge={unreadCount}
          />
        </Appear>

        {noFamily ? (
          <Appear index={1}>
            <WelcomeCard
              onCreate={() => navigation.navigate('CreateFamily')}
              onJoin={() => navigation.navigate('Main', { screen: 'Families' })}
            />
          </Appear>
        ) : (
          <>
            <Appear index={1}>
              <FamilyHero
                mood={mood}
                familyName={activeFamily?.name ?? ''}
                memberCount={activeFamily?.memberCount ?? members.length}
                members={members}
                onSwitchFamily={() =>
                  navigation.navigate('Main', { screen: 'Families' })
                }
                onOpenMembers={() =>
                  navigation.navigate('FamilyMembers', { familyId })
                }
              />
            </Appear>

            <Appear index={2} style={styles.actions}>
              {actions.map(a => (
                <QuickAction key={a.label} {...a} />
              ))}
            </Appear>
          </>
        )}

        {personalCalendar ? (
          <Appear index={3}>
            <Card
              onPress={() => navigation.navigate('Calendar', { scope: 'PERSONAL' })}
              style={{ ...styles.personalHomeCard, borderColor: palette.borderStrong }}
              accessibilityLabel="Mở lịch cá nhân"
            >
              <View style={styles.personalHomeHead}>
                <View style={styles.personalBadge}>
                  <Lock size={13} color={palette.goldText} />
                  <AppText variant="caption" color={palette.goldText}>
                    Lịch cá nhân · Riêng tư
                  </AppText>
                </View>
                <View style={styles.personalOpenRow}>
                  <AppText variant="caption" color={palette.primary}>
                    Mở lịch
                  </AppText>
                  <ChevronRight size={14} color={palette.primary} />
                </View>
              </View>
              {personalSoon[0] ? (
                <View style={styles.personalEventRow}>
                  <AppText variant="bodyStrong" color={palette.text} numberOfLines={1} style={styles.flex}>
                    {personalSoon[0].title}
                  </AppText>
                  <AppText variant="caption" color={palette.primary}>
                    {formatDayMonth(personalSoon[0].date)}
                  </AppText>
                </View>
              ) : (
                <View style={styles.personalEventRow}>
                  <AppText variant="caption" color={palette.textSecondary} style={styles.flex}>
                    Chưa có việc cá nhân sắp tới
                  </AppText>
                  <PressScale
                    onPress={() =>
                      navigation.navigate('CreateEvent', {
                        date: today,
                        familyId: personalCalendar.id,
                      })
                    }
                    hitSlop={8}
                  >
                    <AppText variant="label" color={palette.primary}>
                      + Thêm ngay
                    </AppText>
                  </PressScale>
                </View>
              )}
            </Card>
          </Appear>
        ) : null}

        <Appear index={3} style={styles.sectionHead}>
          <View style={styles.flex}>
            <AppText variant="title" accessibilityRole="header">
              Tờ lịch hôm nay
            </AppText>
            <AppText variant="caption" color={palette.textSecondary}>
              Vuốt lên để xé sang ngày mai
            </AppText>
          </View>
          {effectsEnabled && (
            <View style={[styles.moodChip, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <moodBadge.icon size={15} color={moodBadge.tint} />
              <AppText style={[styles.moodChipText, { color: moodBadge.tint }]}>{moodBadge.label}</AppText>
            </View>
          )}
        </Appear>
        <Appear index={4} style={styles.sheet}>
          <TearOffSheet startDate={today} getDay={getDay} onChange={setSheetDate} onEventPress={open} />
        </Appear>

        {nextMemorial && (
          <Appear index={5}>
            <MemorialCard
              event={nextMemorial}
              today={today}
              onPress={() => open(nextMemorial)}
            />
          </Appear>
        )}

        <Appear index={6} style={styles.sectionHead}>
          <AppText
            variant="title"
            accessibilityRole="header"
            style={styles.flex}
          >
            Sắp tới trong nhà
          </AppText>
          <PressScale
            onPress={() => navigation.navigate('Calendar')}
            accessibilityRole="link"
            hitSlop={10}
            style={styles.link}
          >
            <AppText variant="label" color={palette.primary}>
              Mở lịch
            </AppText>
            <ChevronRight size={iconSize.sm} color={palette.primary} />
          </PressScale>
        </Appear>
        <Appear index={7}>
          <Card style={styles.list}>
            {others.length === 0 ? (
              <AppText
                variant="body"
                color={palette.textSecondary}
                style={styles.empty}
              >
                Không có sự kiện nào trong 30 ngày tới.
              </AppText>
            ) : (
              others.map((e, i) => (
                <View key={`${e.eventId}-${e.date}`}>
                  {i > 0 && <Divider />}
                  <EventRow event={e} today={today} onPress={() => open(e)} />
                </View>
              ))
            )}
          </Card>
        </Appear>

        <Appear index={8} style={styles.sectionHead}>
          <AppText variant="title" accessibilityRole="header" style={styles.flex}>
            Cẩm nang & Tiện ích
          </AppText>
        </Appear>
        <Appear index={9} style={styles.utilityRow}>
          <PressScale
            style={[styles.utilityCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
            onPress={() => navigation.navigate('Utilities', { section: 'WEATHER' })}
          >
            <CloudSun size={20} color={palette.primary} />
            <AppText variant="label" numberOfLines={1}>
              Thời tiết
            </AppText>
          </PressScale>
          <PressScale
            style={[styles.utilityCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
            onPress={() => navigation.navigate('Utilities', { section: 'RITUALS' })}
          >
            <BookOpenText size={20} color={palette.primary} />
            <AppText variant="label" numberOfLines={1}>
              Văn khấn
            </AppText>
          </PressScale>
          <PressScale
            style={[styles.utilityCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
            onPress={() => navigation.navigate('Calendar', { tab: 'HOLIDAYS' })}
          >
            <Sparkles size={20} color={palette.primary} />
            <AppText variant="label" numberOfLines={1}>
              Ngày lễ
            </AppText>
          </PressScale>
        </Appear>
      </ScrollView>
    </View>
  );
}

interface QuickActionProps {
  icon: LucideIcon;
  label: string;
  tint: string;
  soft: string;
  onPress: () => void;
}

/** One of the four shortcuts under the family card. */
function QuickAction({
  icon: Icon,
  label,
  tint,
  soft,
  onPress,
}: QuickActionProps) {
  const { palette } = usePreferences();
  return (
    <PressScale
      onPress={onPress}
      depth={0.93}
      accessibilityRole="button"
      accessibilityLabel={label.replace('\n', ' ')}
      style={[styles.action, { backgroundColor: palette.surface, borderColor: palette.border }]}
    >
      <View style={[styles.actionIcon, { backgroundColor: soft }]}>
        <Icon size={22} color={tint} strokeWidth={2.2} />
      </View>
      <AppText style={[styles.actionLabel, { color: palette.text }]} numberOfLines={2}>
        {label}
      </AppText>
    </PressScale>
  );
}

interface RoundIconProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  badge?: number;
  muted?: boolean;
}

/** A round button for the header; 48 dp, with a badge for unread counts. */
function RoundIcon({
  icon: Icon,
  label,
  onPress,
  badge = 0,
  muted,
}: RoundIconProps) {
  const { palette } = usePreferences();
  const has = badge > 0;
  return (
    <PressScale
      onPress={onPress}
      depth={0.9}
      accessibilityRole="button"
      accessibilityLabel={has ? `${label}, ${badge} chưa đọc` : label}
      style={[styles.round, { backgroundColor: palette.surface, borderColor: palette.border }]}
    >
      <Icon
        size={iconSize.md}
        color={muted ? palette.textSecondary : palette.primary}
        strokeWidth={2}
      />
      {has && (
        <View
          style={[styles.badge, { backgroundColor: palette.accent }]}
          importantForAccessibility="no-hide-descendants"
        >
          <AppText style={[styles.badgeText, { color: palette.textOnPrimary }]}>
            {badge > 9 ? '9+' : String(badge)}
          </AppText>
        </View>
      )}
    </PressScale>
  );
}

/** A calm slate card with a candle: the next ngày giỗ. */
function MemorialCard({
  event,
  today,
  onPress,
}: {
  event: EventOccurrence;
  today: IsoDate;
  onPress: () => void;
}) {
  const days = diffDays(today, event.date);
  return (
    <PressScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ngày giỗ sắp tới: ${event.title}, còn ${days} ngày`}
      style={styles.memorial}
    >
      <View style={styles.candle}>
        <Candle size={26} />
      </View>
      <View style={styles.flex}>
        <AppText variant="caption" color={moods.memorial.onBandMuted}>
          Ngày giỗ sắp tới
        </AppText>
        <AppText style={styles.memorialTitle}>{event.title}</AppText>
        <AppText variant="caption" color={moods.memorial.onBandMuted}>
          {`${event.lunar ? formatLunar(event.lunar) : ''} · ${formatDayMonth(
            event.date,
          )}${event.startTime ? ` · ${event.startTime}` : ''}`}
        </AppText>
      </View>
      <View style={styles.countdown}>
        <AppText style={styles.countNum}>{days}</AppText>
        <AppText style={styles.countLbl}>ngày</AppText>
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 110,
    gap: spacing.lg,
  },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 32,
  },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 11,
    lineHeight: 14,
  },
  actions: { flexDirection: 'row', gap: spacing.md },
  action: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    lineHeight: 17,
    textAlign: 'center',
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  moodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 245, 235, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 235, 220, 0.14)',
  },
  moodChipText: { fontFamily: fonts.sansSemiBold, fontSize: 12 },
  sheet: { marginHorizontal: spacing.xs },
  link: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44 },
  memorial: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    backgroundColor: moods.memorial.band,
    ...shadow.card,
  },
  candle: { width: 40, alignItems: 'center' },
  memorialTitle: {
    fontFamily: fonts.display,
    fontSize: 21,
    lineHeight: 27,
    color: moods.memorial.onBand,
  },
  countdown: {
    alignItems: 'center',
    minWidth: 56,
    backgroundColor: colors.gold,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  countNum: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 26,
    color: colors.text,
  },
  countLbl: { fontFamily: fonts.sansMedium, fontSize: 11, color: colors.text },
  list: { paddingVertical: spacing.xs },
  empty: { paddingVertical: spacing.md },
  utilityRow: { flexDirection: 'row', gap: spacing.sm },
  utilityCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  weatherCornerPill: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginBottom: -spacing.xs,
  },
  weatherCornerCity: { maxWidth: 160 },
  personalHomeCard: { gap: spacing.xs, paddingVertical: spacing.md },
  personalHomeHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  personalBadge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  personalOpenRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  personalEventRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
