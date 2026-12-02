import { draftToInput, EventDraft, MAX_HISTORY } from '../src/features/assistant/api/assistantApi';
import { describeDraft, nextOpenDate } from '../src/features/assistant/draftText';

const lunar: EventDraft = {
  type: 'FAMILY_EVENT',
  title: 'Họp mặt cuối năm',
  calendarType: 'LUNAR',
  lunarDay: 3,
  lunarMonth: 12,
  lunarYear: 2026,
  startTime: '18:30',
  recurrence: 'NONE',
};

test('a lunar draft becomes the usual event input, with no solar date', () => {
  expect(draftToInput(lunar)).toMatchObject({
    type: 'FAMILY_EVENT',
    calendarType: 'LUNAR',
    lunarDay: 3,
    lunarMonth: 12,
    lunarYear: 2026,
    lunarLeapMonth: false,
    startTime: '18:30',
    recurrence: 'NONE',
  });
  expect(draftToInput(lunar).solarDate).toBeUndefined();
});

test('a solar draft keeps only its solar date', () => {
  const input = draftToInput({
    type: 'BIRTHDAY',
    title: 'Sinh nhật mẹ',
    calendarType: 'SOLAR',
    solarDate: '2027-08-24',
    lunarDay: 9, // stray values from the assistant are not sent
    recurrence: 'YEARLY',
  });
  expect(input.solarDate).toBe('2027-08-24');
  expect(input.lunarDay).toBeUndefined();
});

test('the draft card says when, in words', () => {
  expect(describeDraft(lunar)).toBe('3/12/2026 âm lịch, lúc 18:30');
  expect(describeDraft({ ...lunar, recurrence: 'YEARLY', startTime: undefined })).toBe('3/12 âm lịch, hằng năm');
});

test('the app sends at most the last 12 messages', () => {
  expect(MAX_HISTORY).toBe(12);
});

test('a saved yearly birthday opens on its next anniversary, not on a date already past', () => {
  const bd: EventDraft = { type: 'BIRTHDAY', title: 'Sinh nhật mẹ', calendarType: 'SOLAR', recurrence: 'YEARLY' };
  expect(nextOpenDate(bd, '2026-08-24', '2026-12-02')).toBe('2027-08-24');
  expect(nextOpenDate(bd, '2026-12-25', '2026-12-02')).toBe('2026-12-25');
  expect(nextOpenDate(bd, '2024-02-29', '2026-12-02')).toBe('2027-02-28');
  expect(nextOpenDate({ ...bd, recurrence: 'NONE' }, '2026-08-24', '2026-12-02')).toBe('2026-08-24');
});
