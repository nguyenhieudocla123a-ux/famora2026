import { z } from 'zod';
import { optionalPhone, password } from '../auth/schemas';
import { daysInMonth } from '../../shared/utils/date';

/** Same rules as the backend's UpdateProfileRequest; the birthday is optional but must be a real past day. */
export const profileSchema = z
  .object({
    fullName: z.string().trim().min(2, { error: 'Nhập họ và tên' }).max(100, { error: 'Tối đa 100 ký tự' }),
    phone: optionalPhone.optional(),
    day: z.number().optional(),
    month: z.number().optional(),
    year: z.number().optional(),
  })
  .superRefine((v, ctx) => {
    const parts = [v.day, v.month, v.year].filter(x => x !== undefined).length;
    if (parts === 0) {
      return;
    }
    if (parts < 3) {
      ctx.addIssue({ code: 'custom', path: ['day'], message: 'Chọn đủ ngày, tháng và năm sinh' });
      return;
    }
    if (v.day! > daysInMonth(v.year!, v.month!)) {
      ctx.addIssue({ code: 'custom', path: ['day'], message: `Tháng ${v.month} năm ${v.year} không có ngày ${v.day}` });
      return;
    }
    const birthday = new Date(v.year!, v.month! - 1, v.day!);
    if (birthday.getTime() >= Date.now()) {
      ctx.addIssue({ code: 'custom', path: ['day'], message: 'Ngày sinh phải ở trong quá khứ' });
    }
  });
export type ProfileForm = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { error: 'Nhập mật khẩu hiện tại' }),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine(v => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Mật khẩu nhập lại không khớp',
  })
  .refine(v => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    error: 'Mật khẩu mới cần khác mật khẩu hiện tại',
  });
export type ChangePasswordForm = z.infer<typeof changePasswordSchema>;
