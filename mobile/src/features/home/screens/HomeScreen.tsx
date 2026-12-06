import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell,
  BookOpenText,
  CalendarDays,
  ChevronRight,
  CloudSun,
  Flame,
  Heart,
  Lock,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Users,
  Volume2,
  VolumeX,
  type LucideIcon,
} from 'lucide-react-native';
import { AppText, Avatar, Card, Divider } from '../../../shared/ui';
import {
  Icon3DFamilyCalendar,
  Icon3DHolidays,
  Icon3DPersonalLock,
  Icon3DRitualBook,
} from '../../../shared/ui/family/CategoryIcons3D';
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
import type { DayMood, ThemeColors } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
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
import { TearOffSheet, SheetDay, SheetEvent } from '../components/TearOffSheet';
import { FamilyHero } from '../components/FamilyHero';
import { fetchCityWeather, type WeatherSummary } from '../../utilities/api/weatherApi';

type UpcomingScope = 'ALL' | 'FAMILY' | 'PERSONAL';

function hourVn(): number {
  return new Date(Date.now() + 7 * 3600 * 1000).getUTCHours();
}

function greeting(h: number, t: (k: import('../../../shared/theme').TranslationKey) => string): string {
  if (h < 12) {
    return t('homeGreetingMorning');
  }
  if (h < 18) {
    return t('homeGreetingAfternoon');
  }
  return t('homeGreetingEvening');
}

function moodBadgeFor(
  mood: DayMood,
  h: number,
  palette: ThemeColors,
  t: (k: import('../../../shared/theme').TranslationKey) => string,
): { icon: LucideIcon; label: string; tint: string } {
  switch (mood) {
    case 'memorial':
      return { icon: Flame, label: t('homeMoodMemorial'), tint: palette.goldText };
    case 'birthday':
      return { icon: Sparkles, label: t('homeMoodBirthday'), tint: palette.goldText };
    case 'wedding':
      return { icon: Heart, label: t('homeMoodWedding'), tint: palette.primary };
    case 'holiday':
      return { icon: Sparkles, label: t('homeMoodHoliday'), tint: palette.primary };
    default:
      if (h >= 20 || h < 5) {
        return { icon: Moon, label: t('homeMoodOrdinary'), tint: palette.goldText };
      }
      return { icon: Sun, label: t('homeMoodOrdinary'), tint: palette.goldText };
  }
}

export function HomeScreen({ navigation }: TabScreenProps<'Home'>) {
  const insets = useSafeAreaInsets();
  const { effectsEnabled, palette, weatherCity, t } = usePreferences();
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
  const personalId = personalCalendar?.id ?? '';
  const firstName = useMemo(
    () => user?.fullName.split(' ').pop() ?? '',
    [user],
  );
  const { data: members = [] } = useGetMembersQuery(familyId, {
    skip: !familyId,
  });
  const noFamily = !familiesLoading && !activeFamily;

  const { data: soon = [] } = useGetUpcomingQuery({ familyId, days: 120 }, { skip: !familyId });
  const { data: personalSoon = [] } = useGetUpcomingQuery(
    { familyId: personalId, days: 120 },
    { skip: !personalId },
  );

  const [sheetDate, setSheetDate] = useState(today);
  const [upcomingScope, setUpcomingScope] = useState<UpcomingScope>('ALL');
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

  const familyScoped = useMemo<SheetEvent[]>(
    () => soon.map(e => ({ ...e, isPersonal: false, targetFamilyId: familyId })),
    [soon, familyId],
  );
  const personalScoped = useMemo<SheetEvent[]>(
    () => personalSoon.map(e => ({ ...e, isPersonal: true, targetFamilyId: personalId })),
    [personalSoon, personalId],
  );

  const getDay = useCallback(
    (date: IsoDate): SheetDay => ({
      date,
      lunar: lunarOf(date),
      events: [
        ...familyScoped.filter(e => e.date === date),
        ...personalScoped.filter(e => e.date === date),
      ],
    }),
    [lunarOf, familyScoped, personalScoped],
  );

  const todayMoodTypes = [
    ...familyScoped.filter(e => e.date === today).map(e => e.type),
    ...personalScoped.filter(e => e.date === today).map(e => e.type),
  ];
  const mood = moodOf(todayMoodTypes);
  const moodBadge = moodBadgeFor(mood, h, palette, t);
  const nextMemorial = familyScoped.find(e => e.type === 'DEATH_ANNIVERSARY');

  const in30 = addDays(today, 30);
  const familyUpcoming = useMemo(
    () =>
      familyScoped.filter(
        e =>
          e.date <= in30 &&
          !(nextMemorial && e.eventId === nextMemorial.eventId && e.date === nextMemorial.date),
      ),
    [familyScoped, in30, nextMemorial],
  );
  const personalUpcoming = useMemo(
    () => personalScoped.filter(e => e.date <= in30),
    [personalScoped, in30],
  );
  const allUpcoming = useMemo(
    () =>
      [...familyUpcoming, ...personalUpcoming].sort(
        (a, b) =>
          a.date.localeCompare(b.date) || (a.startTime ?? '').localeCompare(b.startTime ?? ''),
      ),
    [familyUpcoming, personalUpcoming],
  );

  const effectiveScope: UpcomingScope = noFamily ? 'PERSONAL' : upcomingScope;
  const visibleUpcoming = useMemo(() => {
    const src =
      effectiveScope === 'FAMILY'
        ? familyUpcoming
        : effectiveScope === 'PERSONAL'
          ? personalUpcoming
          : allUpcoming;
    return src.slice(0, 4);
  }, [effectiveScope, familyUpcoming, personalUpcoming, allUpcoming]);

  const open = (e: SheetEvent) =>
    navigation.navigate('EventDetail', {
      eventId: e.eventId,
      date: e.date,
      familyId: e.targetFamilyId || undefined,
    });

  const actions: QuickActionProps[] = [
    ...(noFamily
      ? []
      : [
          {
            icon: CalendarDays,
            graphic: <Icon3DFamilyCalendar size={34} />,
            label: t('homeQuickFamilyCal'),
            tint: palette.primary,
            soft: palette.primarySoft,
            onPress: () => navigation.navigate('Calendar', { tab: 'MONTH', scope: 'FAMILY' }),
          },
        ]),
    {
      icon: Lock,
      graphic: <Icon3DPersonalLock size={34} />,
      label: t('homeQuickPersonalCal'),
      tint: palette.goldText,
      soft: palette.goldSoft,
      onPress: () => navigation.navigate('Calendar', { tab: 'MONTH', scope: 'PERSONAL' }),
    },
    {
      icon: BookOpenText,
      graphic: <Icon3DRitualBook size={34} />,
      label: t('homeQuickRituals'),
      tint: palette.leaf,
      soft: palette.successSoft,
      onPress: () => navigation.navigate('Utilities', { section: 'RITUALS' }),
    },
    {
      icon: Sparkles,
      graphic: <Icon3DHolidays size={34} />,
      label: t('homeQuickHolidays'),
      tint: palette.danger,
      soft: palette.dangerSoft,
      onPress: () => navigation.navigate('Calendar', { tab: 'HOLIDAYS' }),
    },
  ];

  const handleQuickCreate = () => {
    const targetId =
      effectiveScope === 'PERSONAL'
        ? personalId || undefined
        : familyId || personalId || undefined;
    navigation.navigate('CreateEvent', { date: today, familyId: targetId });
  };

  const emptyMessage =
    effectiveScope === 'PERSONAL'
      ? t('homeEmptyPersonal')
      : effectiveScope === 'FAMILY'
        ? t('homeEmptyFamily')
        : t('homeEmptyAll');

  const scopeTabs: Array<{
    key: UpcomingScope;
    label: string;
    count: number;
    icon?: LucideIcon;
  }> = [
    { key: 'ALL', label: t('homeScopeAll'), count: allUpcoming.length },
    { key: 'FAMILY', label: t('homeScopeFamily'), count: familyUpcoming.length, icon: Users },
    { key: 'PERSONAL', label: t('homeScopePersonal'), count: personalUpcoming.length, icon: Lock },
  ];

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <SkyBackground height={460 + insets.top} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.md,
            paddingLeft: spacing.screen + insets.left,
            paddingRight: spacing.screen + insets.right,
            paddingBottom: 110 + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Appear style={styles.header}>
          <Avatar name={user?.fullName ?? ''} face="bo" size={52} ring />
          <View style={styles.flex}>
            <AppText variant="caption" color={palette.textSecondary}>
              {greeting(h, t)},
            </AppText>
            <AppText
              color={palette.text}
              style={styles.name}
              accessibilityRole="header"
              numberOfLines={1}
            >
              {firstName}
            </AppText>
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

        <Appear index={1} style={styles.sectionHead}>
          <View style={styles.flex}>
            <AppText variant="title" accessibilityRole="header">
              {t('homeTodaySheet')}
            </AppText>
            <AppText variant="caption" color={palette.textSecondary}>
              {t('homeTearHint')}
            </AppText>
          </View>
          {effectsEnabled && (
            <View style={[styles.moodChip, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <moodBadge.icon size={15} color={moodBadge.tint} />
              <AppText style={[styles.moodChipText, { color: moodBadge.tint }]}>{moodBadge.label}</AppText>
            </View>
          )}
        </Appear>
        <Appear index={2} style={styles.sheet}>
          <TearOffSheet startDate={today} getDay={getDay} onChange={setSheetDate} onEventPress={open} />
        </Appear>

        <Appear index={3} style={styles.actions}>
          {actions.map(a => (
            <QuickAction key={a.label} {...a} />
          ))}
        </Appear>

        {noFamily ? (
          <Appear index={4}>
            <WelcomeCard
              onCreate={() => navigation.navigate('CreateFamily')}
              onJoin={() => navigation.navigate('Main', { screen: 'Families' })}
            />
          </Appear>
        ) : (
          <Appear index={4}>
            <FamilyHero
              mood={mood}
              familyName={activeFamily?.name ?? ''}
              familyAvatarUrl={activeFamily?.avatarUrl}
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
        )}

        {nextMemorial && (
          <Appear index={5}>
            <MemorialCard
              event={nextMemorial}
              today={today}
              onPress={() => open(nextMemorial)}
            />
          </Appear>
        )}

        <Appear index={6} style={styles.upcomingGroup}>
          <View style={styles.upcomingHead}>
            <AppText
              variant="title"
              accessibilityRole="header"
              style={styles.flex}
            >
              {t('homeUpcoming')}
            </AppText>
            <PressScale
              onPress={() =>
                navigation.navigate('Calendar', {
                  tab: 'MONTH',
                  scope: effectiveScope === 'PERSONAL' ? 'PERSONAL' : 'FAMILY',
                })
              }
              accessibilityRole="link"
              hitSlop={10}
              style={styles.link}
            >
              <AppText variant="label" color={palette.primary}>
                {t('homeSeeAll')}
              </AppText>
              <ChevronRight size={iconSize.sm} color={palette.primary} />
            </PressScale>
          </View>

          {!noFamily && (
            <View
              style={[
                styles.scopeSwitch,
                { backgroundColor: palette.surfaceSunken, borderColor: palette.border },
              ]}
              accessibilityRole="tablist"
            >
              {scopeTabs.map(tab => {
                const active = effectiveScope === tab.key;
                const TabIcon = tab.icon;
                const fg = active ? palette.textOnPrimary : palette.textSecondary;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => {
                      playSound('tap', 0.72);
                      setUpcomingScope(tab.key);
                    }}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.scopePill,
                      active && { backgroundColor: palette.primary },
                    ]}
                  >
                    {TabIcon && <TabIcon size={12} color={fg} />}
                    <AppText
                      style={[styles.scopePillLabel, { color: fg }]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.15}
                    >
                      {tab.label}
                    </AppText>
                    {tab.count > 0 && (
                      <View
                        style={[
                          styles.scopeCount,
                          active
                            ? styles.scopeCountActive
                            : { backgroundColor: palette.surface },
                        ]}
                      >
                        <AppText
                          style={[
                            styles.scopeCountText,
                            { color: active ? palette.textOnPrimary : palette.text },
                          ]}
                          maxFontSizeMultiplier={1.1}
                        >
                          {tab.count}
                        </AppText>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}

          <Card style={styles.list}>
            {visibleUpcoming.length === 0 ? (
              <View style={styles.emptyWrap}>
                <AppText variant="body" color={palette.textSecondary}>
                  {emptyMessage}
                </AppText>
                <PressScale
                  onPress={handleQuickCreate}
                  style={[
                    styles.addInlineBtn,
                    { backgroundColor: palette.primarySoft, borderColor: palette.border },
                  ]}
                  accessibilityRole="button"
                >
                  <Plus size={15} color={palette.primary} />
                  <AppText variant="label" color={palette.primary}>
                    {effectiveScope === 'PERSONAL' ? 'Thêm việc cá nhân' : 'Thêm sự kiện'}
                  </AppText>
                </PressScale>
              </View>
            ) : (
              visibleUpcoming.map((e, i) => (
                <View key={`${e.isPersonal ? 'p' : 'f'}-${e.eventId}-${e.date}`}>
                  {i > 0 && <Divider />}
                  <EventRow
                    event={e}
                    today={today}
                    isPersonal={e.isPersonal}
                    onPress={() => open(e)}
                  />
                </View>
              ))
            )}
          </Card>
        </Appear>
      </ScrollView>
    </View>
  );
}

interface QuickActionProps {
  icon: LucideIcon;
  graphic?: React.ReactNode;
  label: string;
  tint: string;
  soft: string;
  onPress: () => void;
}

/** One of the four shortcuts under the family card. */
function QuickAction({
  icon: Icon,
  graphic,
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
      {graphic ? (
        <View style={styles.actionGraphic}>{graphic}</View>
      ) : (
        <View style={[styles.actionIcon, { backgroundColor: soft }]}>
          <Icon size={22} color={tint} strokeWidth={2.2} />
        </View>
      )}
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
  icon,
  label,
  onPress,
  badge = 0,
  muted,
}: RoundIconProps) {
  const { palette } = usePreferences();
  const Icon = icon;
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
  const { t } = usePreferences();
  const days = diffDays(today, event.date);
  return (
    <PressScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('homeMemorialNext')}: ${event.title}, ${days} ${t('homeDaysLeft')}`}
      style={styles.memorial}
    >
      <View style={styles.candle}>
        <Candle size={26} />
      </View>
      <View style={styles.flex}>
        <AppText variant="caption" color={moods.memorial.onBandMuted}>
          {t('homeMemorialNext')}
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
        <AppText style={styles.countLbl}>{t('homeDaysLeft')}</AppText>
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingBottom: 110,
    gap: spacing.xl,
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
  actionGraphic: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 13.5,
    lineHeight: 18,
    textAlign: 'center',
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: -spacing.sm,
  },
  moodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  moodChipText: { fontFamily: fonts.sansSemiBold, fontSize: 13 },
  sheet: {},
  upcomingGroup: { gap: spacing.md, marginTop: spacing.sm },
  upcomingHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  link: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 40 },
  scopeSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    gap: 4,
  },
  scopePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 40,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
  },
  scopePillLabel: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13.5,
    lineHeight: 18,
  },
  scopeCount: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scopeCountActive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  scopeCountText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 10.5,
    lineHeight: 13,
  },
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
    color: '#2A1810',
  },
  countLbl: { fontFamily: fonts.sansMedium, fontSize: 11, color: '#2A1810' },
  list: { paddingVertical: spacing.xs },
  emptyWrap: {
    paddingVertical: spacing.md,
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  addInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    minHeight: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  weatherCornerPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginTop: spacing.xs,
  },
  weatherCornerCity: { maxWidth: 160 },
});
