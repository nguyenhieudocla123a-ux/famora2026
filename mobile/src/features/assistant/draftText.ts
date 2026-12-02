import { formatLongDate } from '../../shared/utils/date';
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
