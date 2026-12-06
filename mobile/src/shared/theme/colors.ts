/**
 * Famora — Dark Lacquer Glass ("Sơn Mài Đêm & Nhũ Vàng") as the default theme,
 * with light "Giấy Dó" (rice paper & lacquer red) available via PreferencesContext.
 * Text pairs are checked by __tests__/contrast.test.ts.
 */
export const darkColors = {
  background: '#120809', // deep calm burgundy lacquer (darker, so cards stand off it)
  surface: '#2B171C', // warm dark glass surface, a clear step above the background
  surfaceSunken: '#1C0E11', // recessed wells, darker than surface
  border: '#563A3F', // hairlines visible on surface (~1.7:1)
  /** Input and control outlines: at least 3:1 against surface, so a field is visible before you tap it. */
  borderStrong: '#86686A',

  text: '#F7EFE6', // warm ivory
  textSecondary: '#CDBBB1',
  /** Placeholder: clearly lighter than background yet softer than typed text. */
  placeholder: '#A28C81',
  textOnPrimary: '#120809',
  textInverse: '#120809',

  primary: '#D4A85E', // soft champagne-bronze gold
  primaryDeep: '#DFBA78',
  primaryPressed: '#A8803F',
  primarySoft: '#4A3519', // gold wash that reads against surface and sunken wells
  sky: '#2D171C',
  roof: '#D97268',

  accent: '#E0A458', // warm amber lantern (badges carry dark text)
  accentPressed: '#C98C40',
  accentSoft: '#342214',
  accentText: '#D4A85C',

  gold: '#D4A85E',
  goldBright: '#DFBA78',
  goldSoft: '#4A3519',
  goldText: '#DEC084',

  coral: '#E58A80',
  leaf: '#6BC482',

  highlight: '#E58A80',
  highlightSoft: '#4A3519',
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
  background: '#FAF6EF', // giấy dó, warm rice paper
  surface: '#FFFDF9',
  surfaceSunken: '#F3ECE1',
  border: '#E6DCCD',
  /** Input and control outlines: at least 3:1 against surface. */
  borderStrong: '#9C8A78',

  text: '#2B1D17', // ink brown
  textSecondary: '#6A574C',
  placeholder: '#7E6B5F',
  textOnPrimary: '#FFFFFF',
  textInverse: '#FFFFFF',

  primary: '#9C2A22', // son đỏ, lacquer red seal
  primaryDeep: '#7E1F19',
  primaryPressed: '#6E1A15',
  primarySoft: '#F8E6E2',
  sky: '#F3E7D3',
  roof: '#B5483C',

  accent: '#A4560F', // burnt amber (badges carry white text)
  accentPressed: '#87460B',
  accentSoft: '#FBEBD9',
  accentText: '#8A4B0F',

  gold: '#8A6420',
  goldBright: '#C08A2E',
  goldSoft: '#F6EBD3',
  goldText: '#74521A',

  coral: '#C8574A',
  leaf: '#2F7A4E',

  highlight: '#9C2A22',
  highlightSoft: '#F6EBD3',
  highlightText: '#74521A',

  ink: '#2B1D17',
  inkRed: '#B3261E',

  success: '#2F7A4E',
  successSoft: '#E3F1E8',
  danger: '#B3261E',
  dangerSoft: '#FBE4E1',
  dangerText: '#8C1D18',

  sunday: '#B3261E',
  skyTop: '#F4EADB',
  skyBottom: '#FAF6EF',
  cloud: '#FFFFFF',
  scrim: 'rgba(43, 29, 23, 0.5)',
  shadow: '#3A2A20',
} as const;

export const slateAmberColors = {
  background: '#0F141C', // deep midnight slate navy
  surface: '#18202C', // elevated slate card
  surfaceSunken: '#121822',
  border: '#273244',
  borderStrong: '#5E6E87',

  text: '#F4F7FB', // crisp cool white
  textSecondary: '#A8B5C8',
  placeholder: '#8494AB',
  textOnPrimary: '#0F141C',
  textInverse: '#0F141C',

  primary: '#F3A23B', // warm amber orange
  primaryDeep: '#FFB95C',
  primaryPressed: '#D48520',
  primarySoft: '#2E2215',
  sky: '#182230',
  roof: '#E8836B',

  accent: '#F59E0B',
  accentPressed: '#D97706',
  accentSoft: '#2D2112',
  accentText: '#F6B148',

  gold: '#E5A93B',
  goldBright: '#FFC15E',
  goldSoft: '#2A2114',
  goldText: '#F4BE61',

  coral: '#F08076',
  leaf: '#4ADE80',

  highlight: '#F3A23B',
  highlightSoft: '#2A2114',
  highlightText: '#F4BE61',

  ink: '#F4F7FB',
  inkRed: '#F87171',

  success: '#4ADE80',
  successSoft: '#142B20',
  danger: '#F87171',
  dangerSoft: '#351B20',
  dangerText: '#FCA5A5',

  sunday: '#F87171',
  skyTop: '#161F2D',
  skyBottom: '#0F141C',
  cloud: '#F59E0B',
  scrim: 'rgba(8, 11, 16, 0.76)',
  shadow: '#05080D',
} as const;

export const emeraldJadeColors = {
  background: '#F2F8F5', // airy celadon / porcelain jade
  surface: '#FFFFFF',
  surfaceSunken: '#E6F1EC',
  border: '#D2E4DC',
  borderStrong: '#6E9083',

  text: '#102A22', // deep jade ink
  textSecondary: '#3E5D53',
  placeholder: '#628075',
  textOnPrimary: '#FFFFFF',
  textInverse: '#FFFFFF',

  primary: '#0C775C', // emerald jade
  primaryDeep: '#095C47',
  primaryPressed: '#085441',
  primarySoft: '#DFF2EB',
  sky: '#DFF0E8',
  roof: '#C25243',

  accent: '#A45A0B', // warm amber
  accentPressed: '#844708',
  accentSoft: '#FBF0DC',
  accentText: '#854708',

  gold: '#8C6214',
  goldBright: '#C98E26',
  goldSoft: '#F7EED6',
  goldText: '#6E4C0E',

  coral: '#C8574A',
  leaf: '#1A7A4C',

  highlight: '#0C775C',
  highlightSoft: '#DFF2EB',
  highlightText: '#095C47',

  ink: '#102A22',
  inkRed: '#B3261E',

  success: '#1A7A4C',
  successSoft: '#DFF2E8',
  danger: '#B3261E',
  dangerSoft: '#FBE4E1',
  dangerText: '#8C1D18',

  sunday: '#B3261E',
  skyTop: '#E2F1EA',
  skyBottom: '#F2F8F5',
  cloud: '#FFFFFF',
  scrim: 'rgba(16, 42, 34, 0.45)',
  shadow: '#18382E',
} as const;

export const colors = darkColors;

export type ThemeColors = { [K in keyof typeof darkColors]: string };
export type ColorToken = keyof typeof colors;
export type AppThemeId = 'son_mai' | 'dem_huyen' | 'ngoc_bich' | 'giay_do';

export interface AppThemeOption {
  id: AppThemeId;
  name: string;
  subtitle: string;
  mode: 'dark' | 'light';
  colors: ThemeColors;
}

export const APP_THEMES: AppThemeOption[] = [
  { id: 'son_mai', name: 'Sơn Mài Đêm', subtitle: 'Tối · Đỏ trầm & nhũ vàng', mode: 'dark', colors: darkColors },
  { id: 'dem_huyen', name: 'Đêm Xanh', subtitle: 'Tối · Xanh than & hổ phách', mode: 'dark', colors: slateAmberColors },
  { id: 'ngoc_bich', name: 'Thanh Ngọc', subtitle: 'Sáng · Men ngọc & trắng sứ', mode: 'light', colors: emeraldJadeColors },
  { id: 'giay_do', name: 'Giấy Dó', subtitle: 'Sáng · Giấy dó & son đỏ', mode: 'light', colors: lightColors },
];
