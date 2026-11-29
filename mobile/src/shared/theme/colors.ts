/**
 * Famora — Dark Lacquer Glass ("Sơn Mài Đêm & Nhũ Vàng") as the default theme,
 * with light Heritage ("Giấy Dó Sáng") available via PreferencesContext.
 * Text pairs are checked by __tests__/contrast.test.ts.
 */
export const darkColors = {
  background: '#1A0D10', // deep burgundy lacquer
  surface: '#2B161B', // warm dark glass surface
  surfaceSunken: '#221014',
  border: '#4D2C33',
  borderStrong: '#6E414A',

  text: '#FAF2E8', // warm ivory
  textSecondary: '#CBB8AD',
  /** Placeholder: clearly lighter than background yet softer than typed text. */
  placeholder: '#947E74',
  textOnPrimary: '#1A0D10',
  textInverse: '#1A0D10',

  primary: '#E5A93B', // antique gold leaf
  primaryDeep: '#F7CE76',
  primaryPressed: '#C98E26',
  primarySoft: '#3D2B12',
  sky: '#33191F',
  roof: '#E86F64',

  accent: '#8C4B06', // deep amber
  accentPressed: '#733D04',
  accentSoft: '#3B2412',
  accentText: '#F5B841',

  gold: '#E5A93B',
  goldBright: '#F5C251',
  goldSoft: '#3B2912',
  goldText: '#F5C251',

  coral: '#F08A80',
  leaf: '#6FD188',

  highlight: '#F08A80',
  highlightSoft: '#3B2912',
  highlightText: '#F5C251',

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
  background: '#FBF6EC',
  surface: '#FFFDF8',
  surfaceSunken: '#F3EAD8',
  border: '#E7DAC3',
  borderStrong: '#CEBCA0',

  text: '#2B1D14',
  textSecondary: '#6A5649',
  placeholder: '#8C786B',
  textOnPrimary: '#FFFFFF',
  textInverse: '#FFFFFF',

  primary: '#B5382C',
  primaryDeep: '#7D241C',
  primaryPressed: '#942C22',
  primarySoft: '#FCE9E6',
  sky: '#F5E9D3',
  roof: '#C9483B',

  accent: '#F29F3D',
  accentPressed: '#D98624',
  accentSoft: '#FFF0D9',
  accentText: '#8C4B00',

  gold: '#E5A93B',
  goldBright: '#F5B841',
  goldSoft: '#FFF2D2',
  goldText: '#7A4E00',

  coral: '#E87A70',
  leaf: '#6BAE6E',

  highlight: '#B5382C',
  highlightSoft: '#FFF2D2',
  highlightText: '#7A4E00',

  ink: '#2B1D14',
  inkRed: '#B5382C',

  success: '#2E6F40',
  successSoft: '#E4F2E7',
  danger: '#B5382C',
  dangerSoft: '#FDE8E5',
  dangerText: '#8F261C',

  sunday: '#B5382C',
  skyTop: '#F3E3C7',
  skyBottom: '#FBF6EC',
  cloud: '#FFFDF8',
  scrim: 'rgba(43, 29, 20, 0.5)',
  shadow: '#4A2E1B',
} as const;

export const colors = darkColors;

export type ThemeColors = { [K in keyof typeof darkColors]: string };
export type ColorToken = keyof typeof colors;
