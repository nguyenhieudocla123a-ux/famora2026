import { auspiciousHours, canChiDay } from '../shared/utils/canChi';
import { findHolidayInfo, HOLIDAYS_CATALOG, resolveHolidayTiming } from '../features/utilities/data/holidaysCatalog';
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
      expect(holiday.images.length).toBeGreaterThanOrEqual(3);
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

  it('has offerings and notes on every ritual guide', () => {
    expect(RITUALS_CATALOG.length).toBeGreaterThanOrEqual(10);
    for (const ritual of RITUALS_CATALOG) {
      expect(ritual.offerings.length).toBeGreaterThan(0);
      expect(ritual.notes.length).toBeGreaterThan(0);
      expect(ritual.prayer.length).toBeGreaterThan(50);
    }
  });
});
