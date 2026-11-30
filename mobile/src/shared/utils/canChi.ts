import { IsoDate } from '../types/domain';
import { parseIso } from './date';

/**
 * Can chi (sexagenary) names as printed on Vietnamese tear-off calendars.
 * Formulas from Hồ Ngọc Đức's lunar calendar notes:
 *   day:   can = (JDN + 9) mod 10, chi = (JDN + 1) mod 12
 *   month: chi = (lunarMonth + 1) mod 12, can = (lunarYear * 12 + lunarMonth + 3) mod 10
 *   year:  can = (year + 6) mod 10, chi = (year + 8) mod 12
 * The lunar month/year come from the backend's conversion; only the arithmetic lives here.
 */
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

/** Julian day number of a Gregorian date. */
export function julianDay(iso: IsoDate): number {
  const { y, m, d } = parseIso(iso);
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}

export function canChiDay(iso: IsoDate): string {
  const jd = julianDay(iso);
  return `${CAN[(jd + 9) % 10]} ${CHI[(jd + 1) % 12]}`;
}

export function canChiMonth(lunarMonth: number, lunarYear: number): string {
  return `${CAN[(lunarYear * 12 + lunarMonth + 3) % 10]} ${CHI[(lunarMonth + 1) % 12]}`;
}

export function canChiYear(lunarYear: number): string {
  return `${CAN[(lunarYear + 6) % 10]} ${CHI[(lunarYear + 8) % 12]}`;
}

export interface ZodiacHour {
  chi: string;
  range: string;
  auspicious: boolean;
}

const HOUR_RANGES = [
  '23-1',
  '1-3',
  '3-5',
  '5-7',
  '7-9',
  '9-11',
  '11-13',
  '13-15',
  '15-17',
  '17-19',
  '19-21',
  '21-23',
];

/**
 * Classic Ngọc Hạp Thông Thư table: auspicious hours (Giờ Hoàng Đạo)
 * keyed by the day's Địa Chi index (0 = Tý .. 11 = Hợi), paired mod 6.
 */
const AUSPICIOUS_BY_DAY_CHI_MOD6: ReadonlyArray<ReadonlySet<number>> = [
  new Set([0, 1, 3, 6, 8, 9]), // Tý / Ngọ
  new Set([2, 3, 5, 8, 10, 11]), // Sửu / Mùi
  new Set([0, 1, 4, 5, 7, 10]), // Dần / Thân
  new Set([0, 2, 3, 6, 7, 9]), // Mão / Dậu
  new Set([2, 4, 5, 8, 9, 11]), // Thìn / Tuất
  new Set([1, 4, 6, 7, 10, 11]), // Tỵ / Hợi
];

export function auspiciousHours(iso: IsoDate): ZodiacHour[] {
  const jd = julianDay(iso);
  const dayChiIdx = (jd + 1) % 12;
  const goodSet = AUSPICIOUS_BY_DAY_CHI_MOD6[dayChiIdx % 6];
  return CHI.map((chi, idx) => ({
    chi,
    range: HOUR_RANGES[idx],
    auspicious: goodSet.has(idx),
  }));
}
