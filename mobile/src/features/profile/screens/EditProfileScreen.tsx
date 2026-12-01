import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react-native';
import { AppText, Button, Card, Screen, SelectField, TextField } from '../../../shared/ui';
import { spacing, usePreferences } from '../../../shared/theme';
import { parseIso, toIso, todayVn } from '../../../shared/utils/date';
import { useSession } from '../../../app/session/SessionContext';
import type { RootScreenProps } from '../../../app/navigation/types';
import { FormError } from '../../auth/components/FormError';
import { useUpdateProfileMutation } from '../api/profileApi';
import { ProfileForm, profileSchema } from '../schemas';
import { isApiError } from '../../../shared/api/apiError';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const DAY_OPTIONS = range(1, 31).map(d => ({ value: d, label: String(d) }));
const MONTH_OPTIONS = range(1, 12).map(m => ({ value: m, label: `Tháng ${m}` }));
// newest first: people pick their own year faster from the top
const YEAR_OPTIONS = range(1900, parseIso(todayVn()).y)
  .reverse()
  .map(y => ({ value: y, label: String(y) }));

/** Name and birthday. The email is the sign-in and is not changed here. */
export function EditProfileScreen({ navigation }: RootScreenProps<'EditProfile'>) {
  const { palette } = usePreferences();
  const { user } = useSession();
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();
  const [serverError, setServerError] = useState<string | null>(null);
  const birth = user?.dateOfBirth ? parseIso(user.dateOfBirth) : undefined;
  const { control, handleSubmit, formState, setError, setValue, watch, trigger } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      phone: user?.phone ?? '',
      day: birth?.d,
      month: birth?.m,
      year: birth?.y,
    },
  });
  // the birthday's message sits under "day": re-check it whichever of the three parts changes
  const pick = (onChange: (v: number) => void) => (v: number) => {
    onChange(v);
    if (formState.isSubmitted) {
      trigger('day');
    }
  };
  const hasBirthday = watch('day') !== undefined || watch('month') !== undefined || watch('year') !== undefined;

  const onSubmit = handleSubmit(async v => {
    setServerError(null);
    const dateOfBirth = v.day && v.month && v.year ? toIso({ y: v.year, m: v.month, d: v.day }) : undefined;
    try {
      await updateProfile({
        fullName: v.fullName.trim(),
        phone: v.phone?.trim() ?? '',
        dateOfBirth,
      }).unwrap();
      navigation.goBack();
    } catch (e) {
      if (!isApiError(e)) {
        setServerError('Không lưu được. Vui lòng thử lại.');
        return;
      }
      if (e.code === 'PHONE_TAKEN' || e.code === 'INVALID_PHONE') {
        setError('phone', { message: e.message });
        return;
      }
      if (e.fieldErrors.fullName) {
        setError('fullName', { message: e.fieldErrors.fullName });
      }
      if (e.fieldErrors.phone) {
        setError('phone', { message: e.fieldErrors.phone });
      }
      if (e.fieldErrors.dateOfBirth) {
        setError('day', { message: e.fieldErrors.dateOfBirth });
      }
      setServerError(e.message);
    }
  });

  const clearBirthday = () => {
    setValue('day', undefined);
    setValue('month', undefined);
    setValue('year', undefined);
    if (formState.isSubmitted) {
      trigger('day');
    }
  };

  return (
    <Screen footer={<Button label="Lưu thay đổi" icon={Check} onPress={onSubmit} loading={isLoading} fullWidth />}>
      <Card style={styles.card}>
        <Controller
          control={control}
          name="fullName"
          render={({ field }) => (
            <TextField
              label="Họ và tên"
              hint="Viết theo kiểu Việt: họ trước, tên sau (Nguyễn Văn Hiếu)"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={formState.errors.fullName?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <TextField
              label="Số điện thoại"
              placeholder="0912345678"
              hint="Dùng để nhận mã xác thực khi quên mật khẩu"
              keyboardType="phone-pad"
              value={field.value ?? ''}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={formState.errors.phone?.message}
            />
          )}
        />

        <View style={styles.group}>
          <AppText variant="bodyStrong">Ngày sinh (dương lịch)</AppText>
          <View style={styles.row}>
            <View style={styles.day}>
              <Controller
                control={control}
                name="day"
                render={({ field }) => (
                  <SelectField label="Ngày" value={field.value} options={DAY_OPTIONS} onChange={pick(field.onChange)} />
                )}
              />
            </View>
            <View style={styles.flex}>
              <Controller
                control={control}
                name="month"
                render={({ field }) => (
                  <SelectField
                    label="Tháng"
                    value={field.value}
                    options={MONTH_OPTIONS}
                    onChange={pick(field.onChange)}
                  />
                )}
              />
            </View>
          </View>
          <Controller
            control={control}
            name="year"
            render={({ field }) => (
              <SelectField label="Năm" value={field.value} options={YEAR_OPTIONS} onChange={pick(field.onChange)} />
            )}
          />
          {formState.errors.day?.message && (
            <AppText variant="caption" color={palette.dangerText}>
              {formState.errors.day.message}
            </AppText>
          )}
          {hasBirthday && <Button label="Bỏ ngày sinh" variant="ghost" onPress={clearBirthday} />}
        </View>

        <View style={styles.group}>
          <AppText variant="caption" color={palette.textSecondary}>
            Email đăng nhập
          </AppText>
          <AppText variant="body">{user?.email}</AppText>
        </View>

        <FormError message={serverError} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  group: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md },
  day: { width: 120 },
  flex: { flex: 1 },
});
