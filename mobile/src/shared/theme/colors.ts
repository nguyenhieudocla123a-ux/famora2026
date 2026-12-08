/**
 * Famora — Dark Lacquer Glass ("Sơn Mài Đêm & Nhũ Vàng") as the default theme,
 * with light "Giấy Dó" (rice paper & lacquer red) available via PreferencesContext.
 * Text pairs are checked by __tests__/contrast.test.ts.
 */
export const darkColors = {
  background: '#131420', // deep obsidian-indigo
  surface: '#1D1E2E', // elevated midnight slate card
  surfaceSunken: '#161724', // recessed wells
  border: '#2E3047', // crisp indigo hairline
  /** Input and control outlines: at least 3:1 against surface, so a field is visible before you tap it. */
  borderStrong: '#6D7094',

  text: '#F5F6FC', // crisp ivory-white
  textSecondary: '#B2B5D0',
  /** Placeholder: clearly lighter than background yet softer than typed text. */
  placeholder: '#878AA8',
  textOnPrimary: '#0F101A',
  textInverse: '#0F101A',

  primary: '#C07DFF', // luminous orchid-violet
  primaryDeep: '#D4A3FF',
  primaryPressed: '#9E57EB',
  primarySoft: '#2A2142',
  sky: '#1F2033',
  roof: '#F472B6',

  accent: '#44D4F7', // electric sky-cyan
  accentPressed: '#25B9DE',
  accentSoft: '#152D3B',
  accentText: '#5EE0FF',

  gold: '#F5B951',
  goldBright: '#FFD166',
  goldSoft: '#2D2418',
  goldText: '#FCD377',

  coral: '#F472B6',
  leaf: '#4ADE80',

  highlight: '#44D4F7',
  highlightSoft: '#152D3B',
  highlightText: '#6CE3FF',

  ink: '#F5F6FC',
  inkRed: '#FB7185',

  success: '#4ADE80',
  successSoft: '#142D24',
  danger: '#FB7185',
  dangerSoft: '#381B27',
  dangerText: '#FDA4AF',

  sunday: '#FB7185',
  /** Soft violet-indigo ambient gradient behind main screens. */
  skyTop: '#231F3D',
  skyBottom: '#131420',
  cloud: '#C07DFF',
  scrim: 'rgba(10, 11, 20, 0.76)',
  shadow: '#07080F',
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
  { id: 'son_mai', name: 'Ánh Tím Đêm', subtitle: 'Tối · Tím neon & lam ngọc', mode: 'dark', colors: darkColors },
  { id: 'dem_huyen', name: 'Đêm Xanh', subtitle: 'Tối · Xanh than & hổ phách', mode: 'dark', colors: slateAmberColors },
  { id: 'ngoc_bich', name: 'Thanh Ngọc', subtitle: 'Sáng · Men ngọc & trắng sứ', mode: 'light', colors: emeraldJadeColors },
  { id: 'giay_do', name: 'Giấy Dó', subtitle: 'Sáng · Giấy dó & son đỏ', mode: 'light', colors: lightColors },
];
