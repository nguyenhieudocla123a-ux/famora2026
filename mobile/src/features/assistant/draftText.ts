import { daysInMonth, formatLongDate, parseIso, toIso } from '../../shared/utils/date';
import type { EventDraft } from './api/assistantApi';

/** "21/10 âm, hằng năm" or "Thứ Hai, 30/11/2026" */
export function describeDraft(d: EventDraft): string {
  const when =
    d.calendarType === 'LUNAR'
      ? `${d.lunarDay}/${d.lunarMonth}${d.lunarYear && d.recurrence === 'NONE' ? `/${d.lunarYear}` : ''} âm lịch`
      : d.solarDate
        ? formatLongDate(d.solarDate)
        : '';
  return [when, d.startTime ? `lúc ${d.startTime}` : '', d.recurrence === 'YEARLY' ? 'hằng năm' : '']
    .filter(Boolean)
    .join(', ');
}

/**
 * The day to open a just-saved event on: a yearly solar date already past this year moves to its next
 * anniversary (29/2 becomes 28/2 in other years); anything else stays as saved.
 */
export function nextOpenDate(d: EventDraft, saved: string, today: string): string {
  if (d.calendarType !== 'SOLAR' || d.recurrence !== 'YEARLY' || saved >= today) {
    return saved;
  }
  const { m, d: day } = parseIso(saved);
  const thisYear = parseIso(today).y;
  for (const y of [thisYear, thisYear + 1]) {
    const candidate = toIso({ y, m, d: Math.min(day, daysInMonth(y, m)) });
    if (candidate >= today) {
      return candidate;
    }
  }
  return saved;
}
