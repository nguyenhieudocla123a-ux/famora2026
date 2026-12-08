import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import {
  AppText,
  Button,
  Card,
  Divider,
  ErrorState,
  LoadingState,
  Screen,
  SectionHeader,
  Segmented,
  SwitchRow,
} from '../../../shared/ui';
import {
  APP_THEMES,
  radius,
  spacing,
  usePreferences,
  type AppLanguage,
  type FontScale,
  type WeekStart,
} from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import { APP_VERSION } from '../../../shared/config/appInfo';
import { runAction } from '../../../shared/api/runAction';
import { useSession } from '../../../app/session/SessionContext';
import type { RootScreenProps } from '../../../app/navigation/types';
import { MySettings, useGetMySettingsQuery, useUpdateMySettingsMutation } from '../api/profileApi';

const TIMES = ['06:00', '08:00', '19:00'];

export function SettingsScreen({ navigation }: RootScreenProps<'Settings'>) {
  const { user, soundOn, toggleSound } = useSession();
  const isAdmin = user?.systemRole === 'ADMIN';
  const {
    appTheme,
    setAppTheme,
    palette,
    language,
    setLanguage,
    fontScale,
    setFontScale,
    weekStartsOn,
    setWeekStartsOn,
    effectsEnabled,
    setEffectsEnabled,
    t,
  } = usePreferences();

  const { data, isLoading, isError, refetch } = useGetMySettingsQuery(undefined, { skip: isAdmin });
  const [save, { isLoading: saving }] = useUpdateMySettingsMutation();
  const [draft, setDraft] = useState<MySettings | null>(null);

  useEffect(() => {
    if (data && !draft) {
      setDraft(data);
    }
  }, [data, draft]);

  if (!isAdmin && (isLoading || (data && !draft))) {
    return <LoadingState />;
  }
  if (!isAdmin && (isError || !draft)) {
    return <ErrorState onRetry={refetch} />;
  }

  const dirty = !isAdmin && data !== undefined && draft !== null && JSON.stringify(draft) !== JSON.stringify(data);
  const set = <K extends keyof MySettings>(key: K) => (value: MySettings[K]) => {
    if (draft) {
      setDraft({ ...draft, [key]: value });
    }
  };
  const times = draft ? (TIMES.includes(draft.remindTime) ? TIMES : [...TIMES, draft.remindTime].sort()) : TIMES;

  const onSave = async () => {
    if (!draft) {
      return;
    }
    if (await runAction(() => save(draft).unwrap().then(() => true))) {
      navigation.goBack();
    }
  };

  return (
    <Screen
      footer={dirty ? <Button label={t('settingsSave')} icon={Check} onPress={onSave} loading={saving} fullWidth /> : undefined}
    >
      <View style={styles.section}>
        <SectionHeader title={t('settingsAppearance')} />
        <Card style={styles.card}>
          <View style={styles.option}>
            <AppText variant="bodyStrong">{t('settingsLanguage')}</AppText>
            <Segmented<AppLanguage>
              accessibilityLabel={t('settingsLanguage')}
              value={language}
              onChange={setLanguage}
              options={[
                { value: 'vi', label: 'Tiếng Việt' },
                { value: 'en', label: 'English' },
              ]}
            />
          </View>
          <Divider />
          <View style={styles.option}>
            <AppText variant="bodyStrong">{t('settingsTheme')}</AppText>
            <View style={styles.themeGrid}>
              {APP_THEMES.map(item => {
                const selected = appTheme === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      playSound('tap');
                      setAppTheme(item.id);
                    }}
                    style={[
                      styles.themeCard,
                      {
                        backgroundColor: item.colors.surface,
                        borderColor: selected ? palette.primary : item.colors.border,
                      },
                      selected && styles.themeCardSelected,
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${item.name} - ${item.subtitle}`}
                  >
                    <View style={styles.swatchRow}>
                      <View style={[styles.swatchDot, { backgroundColor: item.colors.background, borderColor: item.colors.borderStrong }]} />
                      <View style={[styles.swatchDot, { backgroundColor: item.colors.primary, borderColor: item.colors.borderStrong }]} />
                      <View style={[styles.swatchDot, { backgroundColor: item.colors.gold, borderColor: item.colors.borderStrong }]} />
                      {selected && (
                        <View style={[styles.themeCheck, { backgroundColor: palette.primary }]}>
                          <Check size={11} color={palette.textOnPrimary} strokeWidth={3} />
                        </View>
                      )}
                    </View>
                    <AppText variant="bodyStrong" color={item.colors.text} numberOfLines={1}>
                      {item.name}
                    </AppText>
                    <AppText variant="caption" color={item.colors.textSecondary} numberOfLines={1}>
                      {item.subtitle}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <Divider />
          <View style={styles.option}>
            <AppText variant="bodyStrong">{t('settingsFontSize')}</AppText>
            <Segmented<FontScale>
              accessibilityLabel={t('settingsFontSize')}
              value={fontScale}
              onChange={setFontScale}
              options={[
                { value: 0.9, label: '0.9x' },
                { value: 1.0, label: '1.0x' },
                { value: 1.15, label: '1.15x' },
              ]}
            />
          </View>
          <Divider />
          <SwitchRow
            label={t('settingsEffects')}
            description={t('settingsEffectsSub')}
            value={effectsEnabled}
            onChange={setEffectsEnabled}
          />
          {isAdmin && (
            <>
              <Divider />
              <SwitchRow
                label={t('settingsSound')}
                description={t('settingsSoundSub')}
                value={soundOn}
                onChange={toggleSound}
              />
            </>
          )}
        </Card>
      </View>

      {!isAdmin && draft && (
        <View style={styles.section}>
          <SectionHeader title={t('settingsCalendar')} />
          <Card style={styles.card}>
            <View style={styles.option}>
              <AppText variant="bodyStrong">{t('settingsWeekStart')}</AppText>
              <Segmented<WeekStart>
                accessibilityLabel={t('settingsWeekStart')}
                value={weekStartsOn}
                onChange={setWeekStartsOn}
                options={[
                  { value: 'MON', label: t('settingsWeekMon') },
                  { value: 'SUN', label: t('settingsWeekSun') },
                ]}
              />
            </View>
            <Divider />
            <View style={styles.option}>
              <AppText variant="bodyStrong">{t('settingsDefaultView')}</AppText>
              <Segmented
                accessibilityLabel={t('settingsDefaultView')}
                value={draft.calendarView}
                onChange={set('calendarView')}
                options={[
                  { value: 'SOLAR', label: t('calendarSolar') },
                  { value: 'LUNAR', label: t('calendarLunar') },
                ]}
              />
            </View>
            <Divider />
            <View style={styles.option}>
              <AppText variant="bodyStrong">{t('settingsRemindTime')}</AppText>
              <Segmented
                accessibilityLabel={t('settingsRemindTime')}
                value={draft.remindTime}
                onChange={set('remindTime')}
                options={times.map(tm => ({ value: tm, label: tm.replace(/^0/, '') }))}
              />
              <AppText variant="caption" color={palette.textSecondary}>
                {t('settingsRemindTimeSub')}
              </AppText>
            </View>
            <Divider />
            <SwitchRow
              label={t('settingsDeathExtra')}
              description={t('settingsDeathExtraSub')}
              value={draft.deathAnniversaryExtra}
              onChange={set('deathAnniversaryExtra')}
            />
            <Divider />
            <SwitchRow
              label={t('settingsNewEvents')}
              description={t('settingsNewEventsSub')}
              value={draft.notifyNewEvents}
              onChange={set('notifyNewEvents')}
            />
            <Divider />
            <SwitchRow
              label={t('settingsSound')}
              description={t('settingsSoundSub')}
              value={soundOn}
              onChange={toggleSound}
            />
          </Card>
        </View>
      )}

      <AppText variant="caption" color={palette.textSecondary} align="center">
        Famora v{APP_VERSION}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  card: { paddingVertical: spacing.sm },
  option: { gap: spacing.sm, paddingVertical: spacing.sm },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  themeCard: {
    width: '48%',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
    gap: 4,
  },
  themeCardSelected: { borderWidth: 2 },
  swatchRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  swatchDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1 },
  themeCheck: {
    marginLeft: 'auto',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
