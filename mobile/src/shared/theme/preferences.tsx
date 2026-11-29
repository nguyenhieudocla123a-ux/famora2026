import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { darkColors, lightColors, type ThemeColors } from './colors';
import { translations, type AppLanguage, type TranslationKey } from './i18n';

export type ThemeMode = 'dark' | 'light';
export type FontScale = 0.9 | 1.0 | 1.15;
export type WeekStart = 'MON' | 'SUN';

export interface SpecialReminderPrefs {
  lunarFirst: boolean;
  lunarFull: boolean;
  tet: boolean;
  hungKing: boolean;
  vuLan: boolean;
  midAutumn: boolean;
  kitchenGod: boolean;
}

const DEFAULT_SPECIAL_REMINDERS: SpecialReminderPrefs = {
  lunarFirst: true,
  lunarFull: true,
  tet: true,
  hungKing: true,
  vuLan: true,
  midAutumn: true,
  kitchenGod: true,
};

interface PreferencesValue {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  palette: ThemeColors;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  weekStartsOn: WeekStart;
  setWeekStartsOn: (start: WeekStart) => void;
  effectsEnabled: boolean;
  setEffectsEnabled: (enabled: boolean) => void;
  specialReminders: SpecialReminderPrefs;
  toggleSpecialReminder: (key: keyof SpecialReminderPrefs) => void;
  setAllSpecialReminders: (enabled: boolean) => void;
  t: (key: TranslationKey) => string;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [language, setLanguage] = useState<AppLanguage>('vi');
  const [fontScale, setFontScale] = useState<FontScale>(1.0);
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStart>('MON');
  const [effectsEnabled, setEffectsEnabled] = useState(true);
  const [specialReminders, setSpecialReminders] = useState<SpecialReminderPrefs>(DEFAULT_SPECIAL_REMINDERS);

  const toggleSpecialReminder = useCallback((key: keyof SpecialReminderPrefs) => {
    setSpecialReminders(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const setAllSpecialReminders = useCallback((enabled: boolean) => {
    setSpecialReminders({
      lunarFirst: enabled,
      lunarFull: enabled,
      tet: enabled,
      hungKing: enabled,
      vuLan: enabled,
      midAutumn: enabled,
      kitchenGod: enabled,
    });
  }, []);

  const t = useCallback((key: TranslationKey) => translations[language][key], [language]);

  const value = useMemo<PreferencesValue>(
    () => ({
      themeMode,
      setThemeMode,
      palette: themeMode === 'dark' ? darkColors : lightColors,
      language,
      setLanguage,
      fontScale,
      setFontScale,
      weekStartsOn,
      setWeekStartsOn,
      effectsEnabled,
      setEffectsEnabled,
      specialReminders,
      toggleSpecialReminder,
      setAllSpecialReminders,
      t,
    }),
    [
      themeMode,
      language,
      fontScale,
      weekStartsOn,
      effectsEnabled,
      specialReminders,
      toggleSpecialReminder,
      setAllSpecialReminders,
      t,
    ],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

const FALLBACK_VALUE: PreferencesValue = {
  themeMode: 'dark',
  setThemeMode: () => {},
  palette: darkColors,
  language: 'vi',
  setLanguage: () => {},
  fontScale: 1.0,
  setFontScale: () => {},
  weekStartsOn: 'MON',
  setWeekStartsOn: () => {},
  effectsEnabled: true,
  setEffectsEnabled: () => {},
  specialReminders: DEFAULT_SPECIAL_REMINDERS,
  toggleSpecialReminder: () => {},
  setAllSpecialReminders: () => {},
  t: key => translations.vi[key],
};

export function usePreferences(): PreferencesValue {
  return useContext(PreferencesContext) ?? FALLBACK_VALUE;
}
