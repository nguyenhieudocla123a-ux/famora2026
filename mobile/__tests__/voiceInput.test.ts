import { mergeSpokenText } from '../src/shared/voice/voiceInput';

describe('mergeSpokenText', () => {
  it('returns spoken text directly when input is empty', () => {
    expect(mergeSpokenText('', '  Họp mặt gia đình  ')).toBe('Họp mặt gia đình');
    expect(mergeSpokenText('   ', 'Giỗ Ông nội')).toBe('Giỗ Ông nội');
  });

  it('appends spoken text after existing typed prefix with a single space', () => {
    expect(mergeSpokenText('Thêm sự kiện ', 'sinh nhật Mẹ')).toBe('Thêm sự kiện sinh nhật Mẹ');
    expect(mergeSpokenText('Thêm sự kiện', 'sinh nhật Mẹ')).toBe('Thêm sự kiện sinh nhật Mẹ');
  });

  it('keeps existing prefix unchanged when spoken text is blank', () => {
    expect(mergeSpokenText('Giữ nguyên', '   ')).toBe('Giữ nguyên');
  });
});
