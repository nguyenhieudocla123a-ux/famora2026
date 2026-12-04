import { darkColors, emeraldJadeColors, eventTypeStyles, lightColors, moods, slateAmberColors } from '../src/shared/theme';
import type { ThemeColors } from '../src/shared/theme';

/** WCAG 2.x relative-luminance contrast ratio. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5]
      .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}


const pairsOf = (colors: ThemeColors): [string, string, string][] => [
  ['text on background', colors.text, colors.background],
  ['textSecondary on background', colors.textSecondary, colors.background],
  ['textSecondary on surface', colors.textSecondary, colors.surface],
  ['textSecondary on sunken', colors.textSecondary, colors.surfaceSunken],
  ['white on primary (buttons, today)', colors.textOnPrimary, colors.primary],
  ['primary on background', colors.primary, colors.background],
  ['primary on surface', colors.primary, colors.surface],
  ['goldText on goldSoft', colors.goldText, colors.goldSoft],
  ['goldText on background', colors.goldText, colors.background],
  ['danger on surface', colors.danger, colors.surface],
  ['dangerText on dangerSoft (form errors)', colors.dangerText, colors.dangerSoft],
  ['success on background', colors.success, colors.background],
  ['ink on surface (sheet numerals)', colors.ink, colors.surface],
  ['inkRed on surface (Sunday numerals)', colors.inkRed, colors.surface],
  ['accentText on accentSoft', colors.accentText, colors.accentSoft],
  ['badge text on accent', colors.textOnPrimary, colors.accent],
  ['placeholder on surface (>= 3)', colors.placeholder, colors.surface],
  ['primaryDeep on sky band', colors.primaryDeep, colors.sky],
];

const textPairs: [string, string, string][] = [
  ...pairsOf(darkColors).map(([n, a, b]): [string, string, string] => [`Sơn Mài: ${n}`, a, b]),
  ...pairsOf(slateAmberColors).map(([n, a, b]): [string, string, string] => [`Đêm Xanh: ${n}`, a, b]),
  ...pairsOf(emeraldJadeColors).map(([n, a, b]): [string, string, string] => [`Ngọc Bích: ${n}`, a, b]),
  ...pairsOf(lightColors).map(([n, a, b]): [string, string, string] => [`Giấy Dó: ${n}`, a, b]),
  ...Object.entries(moods).map(([k, m]): [string, string, string] => [`band text (${k})`, m.onBand, m.band]),
  ...Object.entries(moods).map(([k, m]): [string, string, string] => [`band muted text (${k})`, m.onBandMuted, m.band]),
  ...Object.entries(moods).map(([k, m]): [string, string, string] => [`binding text (${k})`, m.onBinding, m.binding]),
];

describe('color contrast (WCAG AA, 4.5:1 for text)', () => {
  test.each(textPairs)('%s', (name, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(name.includes('>= 3') ? 3 : 4.5);
  });

  test.each([
    ['Sơn Mài', darkColors],
    ['Đêm Xanh', slateAmberColors],
    ['Ngọc Bích', emeraldJadeColors],
    ['Giấy Dó', lightColors],
  ] as const)('%s: field outlines are visible (3:1 on surface)', (_n, c) => {
    expect(contrast(c.borderStrong, c.surface)).toBeGreaterThanOrEqual(3);
  });

  test.each(Object.entries(eventTypeStyles))('event type %s text on its tile', (_t, s) => {
    expect(contrast(s.color, s.soft)).toBeGreaterThanOrEqual(4.5);
  });

  test.each([
    ['Sơn Mài', darkColors],
    ['Đêm Xanh', slateAmberColors],
    ['Ngọc Bích', emeraldJadeColors],
    ['Giấy Dó', lightColors],
  ] as const)('%s: placeholder stays readable but lighter than typed text', (_n, c) => {
    expect(contrast(c.placeholder, c.surface)).toBeGreaterThanOrEqual(3);
    expect(contrast(c.placeholder, c.surface)).toBeLessThan(contrast(c.textSecondary, c.surface));
  });
});
