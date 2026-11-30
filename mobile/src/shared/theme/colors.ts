/**
 * Famora — Dark Lacquer Glass ("Sơn Mài Đêm & Nhũ Vàng") as the default theme,
 * with light Heritage ("Giấy Dó Sáng") available via PreferencesContext.
 * Text pairs are checked by __tests__/contrast.test.ts.
 */
export const darkColors = {
  background: '#170C0F', // deep calm burgundy lacquer
  surface: '#241418', // warm dark glass surface
  surfaceSunken: '#1E1014',
  border: '#3D2429',
  borderStrong: '#5A3A40',

  text: '#F7EFE6', // warm ivory
  textSecondary: '#C5B2A8',
  /** Placeholder: clearly lighter than background yet softer than typed text. */
  placeholder: '#947E74',
  textOnPrimary: '#170C0F',
  textInverse: '#170C0F',

  primary: '#C99D54', // soft champagne-bronze gold
  primaryDeep: '#DFBA78',
  primaryPressed: '#A8803F',
  primarySoft: '#2E2216',
  sky: '#2D171C',
  roof: '#D97268',

  accent: '#8C4B06', // deep amber
  accentPressed: '#733D04',
  accentSoft: '#342214',
  accentText: '#D4A85C',

  gold: '#C99D54',
  goldBright: '#DFBA78',
  goldSoft: '#2E2216',
  goldText: '#DEC084',

  coral: '#E58A80',
  leaf: '#6BC482',

  highlight: '#E58A80',
  highlightSoft: '#2E2216',
  highlightText: '#DEC084',

  ink: '#FAF2E8',
  inkRed: '#F08A80',

  success: '#6FD188',
  successSoft: '#1B3624',
  danger: '#F08A80',
  dangerSoft: '#471D20',
  dangerText: '#F7A69E',

  sunday: '#F08A80',
  /** Warm burgundy-amber ambient gradient behind main screens. */
  skyTop: '#38171D',
  skyBottom: '#1A0D10',
  cloud: '#F29F3D',
  scrim: 'rgba(12, 5, 7, 0.72)',
  shadow: '#090305',
} as const;

export const lightColors = {
  background: '#F7F8FB',
  surface: '#FFFFFF',
  surfaceSunken: '#EFF2F7',
  border: '#DEE5EF',
  borderStrong: '#C3CFDF',

  text: '#142235',
  textSecondary: '#526176',
  placeholder: '#8593A6',
  textOnPrimary: '#FFFFFF',
  textInverse: '#FFFFFF',

  primary: '#2563EB',
  primaryDeep: '#1D4ED8',
  primaryPressed: '#1E40AF',
  primarySoft: '#EBF2FF',
  sky: '#E6EFFD',
  roof: '#E0644E',

  accent: '#EA7A24',
  accentPressed: '#C96316',
  accentSoft: '#FFF2E6',
  accentText: '#B45309',

  gold: '#E0941B',
  goldBright: '#F59E0B',
  goldSoft: '#FEF4DC',
  goldText: '#9A5804',

  coral: '#EC7363',
  leaf: '#169C6C',

  highlight: '#2563EB',
  highlightSoft: '#FEF4DC',
  highlightText: '#9A5804',

  ink: '#142235',
  inkRed: '#E11D48',

  success: '#12845A',
  successSoft: '#E5F6EE',
  danger: '#E11D48',
  dangerSoft: '#FFE6EA',
  dangerText: '#9F1239',

  sunday: '#E11D48',
  skyTop: '#EEF4FC',
  skyBottom: '#F7F8FB',
  cloud: '#FFFFFF',
  scrim: 'rgba(20, 34, 53, 0.46)',
  shadow: '#1E2D42',
} as const;

export const colors = darkColors;

export type ThemeColors = { [K in keyof typeof darkColors]: string };
export type ColorToken = keyof typeof colors;
export type AppThemeId = 'son_mai' | 'giay_do';

export interface AppThemeOption {
  id: AppThemeId;
  name: string;
  subtitle: string;
  mode: 'dark' | 'light';
  colors: ThemeColors;
}

export const APP_THEMES: AppThemeOption[] = [
  { id: 'son_mai', name: 'Sơn Mài Đêm', subtitle: 'Tối · Đỏ trầm & nhũ vàng', mode: 'dark', colors: darkColors },
  { id: 'giay_do', name: 'Sắc Lam Ban Mai', subtitle: 'Sáng · Xanh dương thanh mát', mode: 'light', colors: lightColors },
];
