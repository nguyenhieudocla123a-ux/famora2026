import type { IsoDate } from '../types/domain';
import { julianDay } from './canChi';
import { addDays, toIso } from './date';

/**
 * Pure TypeScript port of backend `LunarCalendar.java` (Hồ Ngọc Đức's astronomical algorithm,
 * UTC+7 Vietnam time zone, range 1900..2100) for instant offline multi-year Lunar -> Solar lookup.
 */
const TIME_ZONE = 7.0;
const SYNODIC_MONTH = 29.530588853;
const NEW_MOON_1900 = 2415021.076998695;
const EPOCH_JDN = 2440588; // 1970-01-01

function fromJdn(jdn: number): IsoDate {
  return addDays('1970-01-01', jdn - EPOCH_JDN);
}

function newMoon(k: number): number {
  const t = k / 1236.85;
  const t2 = t * t;
  const t3 = t2 * t;
  const dr = Math.PI / 180;
  let jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * t2 - 0.000000155 * t3;
  jd1 += 0.00033 * Math.sin((166.56 + 132.87 * t - 0.009173 * t2) * dr);
  const m = 359.2242 + 29.10535608 * k - 0.0000333 * t2 - 0.00000347 * t3;
  const mpr = 306.0253 + 385.81691806 * k + 0.0107306 * t2 + 0.00001236 * t3;
  const f = 21.2964 + 390.67050646 * k - 0.0016528 * t2 - 0.00000239 * t3;
  let c1 = (0.1734 - 0.000393 * t) * Math.sin(m * dr) + 0.0021 * Math.sin(2 * dr * m);
  c1 = c1 - 0.4068 * Math.sin(mpr * dr) + 0.0161 * Math.sin(dr * 2 * mpr);
  c1 = c1 - 0.0004 * Math.sin(dr * 3 * mpr);
  c1 = c1 + 0.0104 * Math.sin(dr * 2 * f) - 0.0051 * Math.sin(dr * (m + mpr));
  c1 = c1 - 0.0074 * Math.sin(dr * (m - mpr)) + 0.0004 * Math.sin(dr * (2 * f + m));
  c1 = c1 - 0.0004 * Math.sin(dr * (2 * f - m)) - 0.0006 * Math.sin(dr * (2 * f + mpr));
  c1 = c1 + 0.001 * Math.sin(dr * (2 * f - mpr)) + 0.0005 * Math.sin(dr * (2 * mpr + m));
  const deltaT =
    t < -11
      ? 0.001 + 0.000839 * t + 0.0002261 * t2 - 0.00000845 * t3 - 0.000000081 * t * t3
      : -0.000278 + 0.000265 * t + 0.000262 * t2;
  return jd1 + c1 - deltaT;
}

function newMoonDay(k: number): number {
  return Math.floor(newMoon(k) + 0.5 + TIME_ZONE / 24.0);
}

function sunLongitude(jdn: number): number {
  const t = (jdn - 2451545.0) / 36525;
  const t2 = t * t;
  const dr = Math.PI / 180;
  const m = 357.5291 + 35999.0503 * t - 0.0001559 * t2 - 0.00000048 * t * t2;
  const l0 = 280.46645 + 36000.76983 * t + 0.0003032 * t2;
  let dl = (1.9146 - 0.004817 * t - 0.000014 * t2) * Math.sin(dr * m);
  dl = dl + (0.019993 - 0.000101 * t) * Math.sin(dr * 2 * m) + 0.00029 * Math.sin(dr * 3 * m);
  const l = (l0 + dl) * dr;
  return l - Math.PI * 2 * Math.floor(l / (Math.PI * 2));
}

function sunSector(dayNumber: number): number {
  return Math.floor((sunLongitude(dayNumber - 0.5 - TIME_ZONE / 24.0) / Math.PI) * 6);
}

function lunarMonth11(yy: number): number {
  const off = julianDay(toIso({ y: yy, m: 12, d: 31 })) - 2415021;
  const k = Math.floor(off / SYNODIC_MONTH);
  let nm = newMoonDay(k);
  if (sunSector(nm) >= 9) {
    nm = newMoonDay(k - 1);
  }
  return nm;
}

function leapMonthOffset(a11: number): number {
  const k = Math.floor((a11 - NEW_MOON_1900) / SYNODIC_MONTH + 0.5);
  let last = 0;
  let i = 1;
  let arc = sunSector(newMoonDay(k + i));
  do {
    last = arc;
    i++;
    arc = sunSector(newMoonDay(k + i));
  } while (arc !== last && i < 14);
  return i - 1;
}

/**
 * Converts a Vietnamese Lunar date `(day, month, lunarYear)` to its Gregorian `IsoDate`.
 * If `clampDay30` is true (used for Giao thừa 30 Tết in 29-day tháng Chạp), clamps day 30 to 29.
 */
export function lunarToSolarIso(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  leap = false,
  clampDay30 = true,
): IsoDate | undefined {
  if (lunarYear < 1900 || lunarYear > 2100) {
    return undefined;
  }
  let a11: number;
  let b11: number;
  if (lunarMonth < 11) {
    a11 = lunarMonth11(lunarYear - 1);
    b11 = lunarMonth11(lunarYear);
  } else {
    a11 = lunarMonth11(lunarYear);
    b11 = lunarMonth11(lunarYear + 1);
  }
  const k = Math.floor(0.5 + (a11 - NEW_MOON_1900) / SYNODIC_MONTH);
  let off = lunarMonth - 11;
  if (off < 0) {
    off += 12;
  }
  if (b11 - a11 > 365) {
    const leapOff = leapMonthOffset(a11);
    let leapM = leapOff - 2;
    if (leapM < 0) {
      leapM += 12;
    }
    if (leap && lunarMonth !== leapM) {
      return undefined;
    }
    if (leap || off >= leapOff) {
      off += 1;
    }
  } else if (leap) {
    return undefined;
  }
  const start = newMoonDay(k + off);
  const next = newMoonDay(k + off + 1);
  const length = next - start;
  const effectiveDay = clampDay30 ? Math.min(lunarDay, length) : lunarDay;
  if (effectiveDay < 1 || effectiveDay > length) {
    return undefined;
  }
  return fromJdn(start + effectiveDay - 1);
}
