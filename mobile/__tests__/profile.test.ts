import { changePasswordSchema, profileSchema } from '../src/features/profile/schemas';
import { toSettings } from '../src/features/profile/api/profileApi';

const messages = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.success ? [] : r.error!.issues.map(i => i.message);

describe('profile form', () => {
  test('a name alone is enough; the birthday is optional', () => {
    expect(profileSchema.safeParse({ fullName: 'Nguyễn Văn Hiếu' }).success).toBe(true);
  });

  test('a birthday needs day, month and year, and must exist', () => {
    expect(messages(profileSchema.safeParse({ fullName: 'An', day: 12 }))).toContain('Chọn đủ ngày, tháng và năm sinh');
    expect(messages(profileSchema.safeParse({ fullName: 'An', day: 30, month: 2, year: 2001 }))).toContain(
      'Tháng 2 năm 2001 không có ngày 30',
    );
    expect(profileSchema.safeParse({ fullName: 'An', day: 29, month: 2, year: 2000 }).success).toBe(true);
  });

  test('a birthday in the future is refused', () => {
    expect(messages(profileSchema.safeParse({ fullName: 'An', day: 1, month: 1, year: 2999 }))).toContain(
      'Ngày sinh phải ở trong quá khứ',
    );
  });
});

describe('change password form', () => {
  const ok = { currentPassword: 'cu123456', newPassword: 'moi123456', confirmPassword: 'moi123456' };

  test('a valid change passes', () => {
    expect(changePasswordSchema.safeParse(ok).success).toBe(true);
  });

  test('the new password follows the sign-up rules, is typed twice, and differs from the old one', () => {
    expect(messages(changePasswordSchema.safeParse({ ...ok, newPassword: 'ngan', confirmPassword: 'ngan' }))).toContain(
      'Mật khẩu cần ít nhất 8 ký tự',
    );
    expect(messages(changePasswordSchema.safeParse({ ...ok, confirmPassword: 'khac123456' }))).toContain(
      'Mật khẩu nhập lại không khớp',
    );
    expect(
      messages(changePasswordSchema.safeParse({ ...ok, newPassword: 'cu123456', confirmPassword: 'cu123456' })),
    ).toContain('Mật khẩu mới cần khác mật khẩu hiện tại');
  });
});

test('settings from the server: "08:00:00" becomes "08:00"', () => {
  expect(
    toSettings({ remindTime: '19:00:00', deathAnniversaryExtra: true, notifyNewEvents: false, calendarView: 'LUNAR' }),
  ).toEqual({ remindTime: '19:00', deathAnniversaryExtra: true, notifyNewEvents: false, calendarView: 'LUNAR' });
});
