import { TextStyle } from 'react-native';

/**
 * Font files live in src/assets/fonts (copied to android/app/src/main/assets/fonts).
 * On Android the family name is the file name, so weights are separate families;
 * never combine these with fontWeight.
 *
 * Nunito (rounded, like the Famora wordmark) for headings and the tear-off day numeral;
 * Be Vietnam Pro for reading. Body is 16 and nothing reads below 13.5, so older family members can read it easily.
 * The system font size setting is still respected (see AppText maxFontSizeMultiplier).
 */
export const fonts = {
  display: 'Nunito_800ExtraBold',
  heading: 'Nunito_700Bold',
  sans: 'BeVietnamPro_400Regular',
  sansMedium: 'BeVietnamPro_500Medium',
  sansSemiBold: 'BeVietnamPro_600SemiBold',
} as const;

export const typography = {
  display: { fontFamily: fonts.display, fontSize: 28, lineHeight: 35 },
  title: { fontFamily: fonts.heading, fontSize: 21, lineHeight: 28 },
  heading: { fontFamily: fonts.sansSemiBold, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.sansMedium, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.sansSemiBold, fontSize: 14.5, lineHeight: 20 },
  caption: { fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 19 },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
