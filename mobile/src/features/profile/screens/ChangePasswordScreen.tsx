import React, { useRef, useState } from 'react';
import { Alert, StyleSheet, TextInputInstance } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react-native';
import { ActionHud, AppText, Button, Card, Screen, TextField, useActionHud } from '../../../shared/ui';
import { spacing, usePreferences } from '../../../shared/theme';
import { isApiError } from '../../../shared/api/apiError';
import { useAppDispatch } from '../../../app/store';
import { useSession } from '../../../app/session/SessionContext';
import type { RootScreenProps } from '../../../app/navigation/types';
import { login } from '../../auth/authSlice';
import { FormError } from '../../auth/components/FormError';
import { useChangePasswordMutation } from '../api/profileApi';
import { ChangePasswordForm, changePasswordSchema } from '../schemas';

type Field = keyof ChangePasswordForm;

const fields: { name: Field; label: string; hint?: string; autoComplete: 'current-password' | 'new-password' }[] = [
  { name: 'currentPassword', label: 'Mật khẩu hiện tại', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'Mật khẩu mới', hint: 'Ít nhất 8 ký tự, có chữ và số', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'Nhập lại mật khẩu mới', autoComplete: 'new-password' },
];

/**
 * After a change the server signs the account out on every device, this one too (a stolen session stops
 * working). This phone signs straight back in with the new password, so the person stays in the app.
 */
export function ChangePasswordScreen({ navigation }: RootScreenProps<'ChangePassword'>) {
  const { palette } = usePreferences();
  const dispatch = useAppDispatch();
  const { user } = useSession();
  const [changePassword] = useChangePasswordMutation();
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { hudState, hudLabel, hudSubLabel, startLoading, showSuccess, showError } = useActionHud();
  const inputs = useRef<(TextInputInstance | null)[]>([]);
  const { control, handleSubmit, formState, setError } = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async v => {
    setServerError(null);
    setSaving(true);
    startLoading('Đang đổi mật khẩu...');
    try {
      await changePassword({ currentPassword: v.currentPassword, newPassword: v.newPassword }).unwrap();
    } catch (e) {
      setSaving(false);
      const msg = isApiError(e) ? e.message : 'Không đổi được mật khẩu. Vui lòng thử lại.';
      await showError('Đổi mật khẩu thất bại', 1050, msg);
      if (isApiError(e) && e.code === 'WRONG_PASSWORD') {
        setError('currentPassword', { message: e.message });
        return;
      }
      if (isApiError(e) && e.fieldErrors.newPassword) {
        setError('newPassword', { message: e.fieldErrors.newPassword });
        return;
      }
      setServerError(msg);
      return;
    }
    // the old session was revoked with the old password: open a new one with the new password
    await dispatch(login({ email: user?.email ?? '', password: v.newPassword }));
    setSaving(false);
    await showSuccess('Đổi mật khẩu thành công!', 800);
    Alert.alert('Đã đổi mật khẩu', 'Các thiết bị khác đã được đăng xuất. Lần sau hãy đăng nhập bằng mật khẩu mới.');
    navigation.goBack();
  });

  return (
    <Screen footer={<Button label="Đổi mật khẩu" icon={KeyRound} onPress={onSubmit} loading={saving} fullWidth />}>
      <Card style={styles.card}>
        <AppText variant="body" color={palette.textSecondary}>
          Đổi xong, Famora sẽ đăng xuất tài khoản trên mọi thiết bị khác để giữ an toàn.
        </AppText>
        {fields.map((f, i) => (
          <Controller
            key={f.name}
            control={control}
            name={f.name}
            render={({ field }) => (
              <TextField
                ref={el => {
                  inputs.current[i] = el;
                }}
                label={f.label}
                hint={f.hint}
                secureTextEntry
                autoComplete={f.autoComplete}
                textContentType={f.autoComplete === 'new-password' ? 'newPassword' : 'password'}
                returnKeyType={i === fields.length - 1 ? 'go' : 'next'}
                onSubmitEditing={() => (i === fields.length - 1 ? onSubmit() : inputs.current[i + 1]?.focus())}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={formState.errors[f.name]?.message}
              />
            )}
          />
        ))}
        <FormError message={serverError} />
      </Card>
      <ActionHud state={hudState} label={hudLabel} subLabel={hudSubLabel} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
});
