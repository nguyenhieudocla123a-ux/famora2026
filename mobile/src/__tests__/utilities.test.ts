import { auspiciousHours, canChiDay } from '../shared/utils/canChi';
import {
  findHolidayInfo,
  getHolidayTimelineYears,
  HOLIDAYS_CATALOG,
  resolveHolidayTiming,
} from '../features/utilities/data/holidaysCatalog';
import { findRitualById, RITUALS_CATALOG } from '../features/utilities/data/ritualsCatalog';

describe('utilities data & auspicious hours', () => {
  it('computes 12 zodiac hours with 6 auspicious hours for any date', () => {
    const hours = auspiciousHours('2026-11-30');
    expect(hours).toHaveLength(12);
    expect(hours.filter(h => h.auspicious)).toHaveLength(6);
    expect(canChiDay('2026-11-30')).toBeTruthy();
  });

  it('finds holidays by exact key and links valid ritualIds', () => {
    expect(HOLIDAYS_CATALOG.length).toBeGreaterThanOrEqual(15);
    const giangSinh = findHolidayInfo('Lễ Giáng sinh');
    expect(giangSinh).toBeDefined();
    expect(giangSinh?.images.length).toBeGreaterThan(0);
    expect(giangSinh?.timeline.length).toBeGreaterThan(0);

    for (const holiday of HOLIDAYS_CATALOG) {
      expect(holiday.images.length).toBeGreaterThanOrEqual(4);
      if (holiday.ritualId) {
        expect(findRitualById(holiday.ritualId)).toBeDefined();
      }
    }
  });

  it('resolves upcoming countdown and past days for solar and lunar holidays', () => {
    const noel = findHolidayInfo('Lễ Giáng sinh')!;
    const noelTiming = resolveHolidayTiming(noel, '2026-11-30');
    expect(noelTiming.nextDate).toBe('2026-12-25');
    expect(noelTiming.daysUntilNext).toBe(25);

    const tet = findHolidayInfo('Tết Nguyên Đán')!;
    const tetTiming = resolveHolidayTiming(tet, '2026-11-30');
    expect(tetTiming.lastPastDate).toBe('2026-02-17');
    expect(tetTiming.nextDate).toBe('2027-02-06');
    expect(tetTiming.daysUntilNext).toBeGreaterThan(0);
    expect(tetTiming.daysSincePast).toBeGreaterThan(0);
  });

  it('enriches multi-year timeline occurrences with weekday, weekend flag, and Can Chi year', () => {
    const noel = findHolidayInfo('Lễ Giáng sinh')!;
    const noelYears = getHolidayTimelineYears(noel, '2026-12-01');
    expect(noelYears).toHaveLength(5);
    expect(noelYears[0]).toMatchObject({
      year: 2026,
      solarDate: '2026-12-25',
      weekday: 'Thứ sáu',
      isWeekend: false,
    });
    expect(noelYears[1]).toMatchObject({
      year: 2027,
      solarDate: '2027-12-25',
      weekday: 'Thứ bảy',
      isWeekend: true,
    });

    const tet = findHolidayInfo('Tết Nguyên Đán')!;
    const tetYears = getHolidayTimelineYears(tet, '2026-12-01');
    expect(tetYears[0]).toMatchObject({
      year: 2027,
      solarDate: '2027-02-06',
      weekday: 'Thứ bảy',
      isWeekend: true,
      lunarYearLabel: 'Đinh Mùi',
    });

    const ongTao = findHolidayInfo('Ông Công Ông Táo')!;
    const ongTaoYears = getHolidayTimelineYears(ongTao, '2026-12-01');
    expect(ongTaoYears[0]).toMatchObject({
      year: 2027,
      solarDate: '2027-01-30',
      lunarYearLabel: 'Bính Ngọ',
    });

    // Supports expanding beyond 5 years ("Xem thêm năm") for both lunar and solar holidays
    const tet15Years = getHolidayTimelineYears(tet, '2026-12-01', 15);
    expect(tet15Years).toHaveLength(15);
    expect(tet15Years[14].year).toBe(2041);

    // Every holiday has a distinct cover image (no two holidays share images[0])
    const coverKeys = HOLIDAYS_CATALOG.map(h => {
      const first = h.images[0];
      return first.local ? `local:${String(first.local)}:${h.key}` : `uri:${first.uri}`;
    });
    expect(new Set(coverKeys).size).toBe(HOLIDAYS_CATALOG.length);
  });

  it('has offerings and notes on every ritual guide', () => {
    expect(RITUALS_CATALOG.length).toBeGreaterThanOrEqual(10);
    for (const ritual of RITUALS_CATALOG) {
      expect(ritual.offerings.length).toBeGreaterThan(0);
      expect(ritual.notes.length).toBeGreaterThan(0);
      expect(ritual.prayer.length).toBeGreaterThan(50);
    }
  });
});
