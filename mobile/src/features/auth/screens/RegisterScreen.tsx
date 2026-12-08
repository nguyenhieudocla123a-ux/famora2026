import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInputInstance, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, UserPlus } from 'lucide-react-native';
import { ActionHud, AppText, Button, Card, IconButton, Screen, TextField, useActionHud } from '../../../shared/ui';
import { SkyBackground } from '../../../shared/ui/soft/SkyBackground';
import { Appear } from '../../../shared/ui/soft/Appear';
import { spacing, usePreferences } from '../../../shared/theme';
import { useAppDispatch } from '../../../app/store';
import { register } from '../authSlice';
import { FormError } from '../components/FormError';
import { GoogleButton, OrDivider } from '../components/GoogleButton';
import { useGoogleSignIn } from '../useGoogleSignIn';
import type { RootScreenProps } from '../../../app/navigation/types';
import { RegisterForm, registerSchema } from '../schemas';

type Field = keyof RegisterForm;

const fields: { name: Field; label: string; hint?: string; secure?: boolean; email?: boolean; phone?: boolean }[] = [
  { name: 'fullName', label: 'Họ và tên' },
  { name: 'email', label: 'Email', email: true },
  { name: 'phone', label: 'Số điện thoại', phone: true, hint: 'Không bắt buộc — dùng khôi phục mật khẩu qua SMS' },
  { name: 'password', label: 'Mật khẩu', secure: true, hint: 'Ít nhất 8 ký tự, có chữ và số' },
  { name: 'confirmPassword', label: 'Nhập lại mật khẩu', secure: true },
];

export function RegisterScreen({ navigation }: RootScreenProps<'Register'>) {
  const { palette, t } = usePreferences();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { hudState, hudLabel, hudSubLabel, startLoading, showError, resetHud } = useActionHud();
  const { googleLoading, signInWithGoogle } = useGoogleSignIn(setServerError);
  // "Next" on the keyboard moves to the following field; "Go" on the last one submits
  const inputs = useRef<(TextInputInstance | null)[]>([]);
  const { control, handleSubmit, formState, setError } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  // POST /api/auth/register, then sign in: the navigator moves to the app on its own
  const onSubmit = handleSubmit(async values => {
    setServerError(null);
    setSubmitting(true);
    startLoading('Đang tạo tài khoản...');
    const result = await dispatch(
      register({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone?.trim() || undefined,
        password: values.password,
      }),
    );
    setSubmitting(false);
    if (register.rejected.match(result) && result.payload) {
      const err = result.payload;
      await showError('Tạo tài khoản thất bại', 1050, err.message);
      if (err.code === 'EMAIL_TAKEN') {
        setError('email', { message: err.message });
        return;
      }
      if (err.code === 'PHONE_TAKEN' || err.code === 'INVALID_PHONE') {
        setError('phone', { message: err.message });
        return;
      }
      for (const [field, message] of Object.entries(err.fieldErrors)) {
        if (field === 'email' || field === 'phone' || field === 'password' || field === 'fullName') {
          setError(field, { message });
        }
      }
      setServerError(err.message);
      return;
    }
    resetHud();
  });

  return (
    <Screen edges={['bottom']} contentStyle={[styles.content, { paddingTop: insets.top + spacing.sm }]}>
      <SkyBackground height={360} />
      <IconButton icon={ChevronLeft} label="Quay lại đăng nhập" onPress={() => navigation.goBack()} />
      <Appear style={styles.header}>
        <AppText variant="display" color={palette.text} accessibilityRole="header">
          Tạo tài khoản
        </AppText>
        <AppText variant="body" color={palette.textSecondary}>
          Sau khi tạo, bạn có thể lập gia đình mới hoặc nhập mã mời từ người thân.
        </AppText>
      </Appear>

      <Appear index={1}>
        <Card style={styles.form}>
          {fields.map((f, i) => {
            const last = i === fields.length - 1;
            return (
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
                    secureTextEntry={f.secure}
                    keyboardType={f.email ? 'email-address' : f.phone ? 'phone-pad' : 'default'}
                    autoCapitalize={f.name === 'fullName' ? 'words' : 'none'}
                    autoComplete={f.email ? 'email' : f.phone ? 'tel' : f.secure ? 'new-password' : 'name'}
                    returnKeyType={last ? 'go' : 'next'}
                    submitBehavior={last ? 'blurAndSubmit' : 'submit'}
                    onSubmitEditing={() => (last ? onSubmit() : inputs.current[i + 1]?.focus())}
                    value={field.value ?? ''}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={formState.errors[f.name]?.message}
                  />
                )}
              />
            );
          })}

          <FormError message={serverError} />
          <Button
            label="Tạo tài khoản"
            icon={UserPlus}
            onPress={onSubmit}
            loading={submitting}
            disabled={googleLoading}
            fullWidth
          />
          <OrDivider />
          <GoogleButton onPress={signInWithGoogle} loading={googleLoading} disabled={submitting} />
          <View style={styles.legalWrap}>
            <AppText variant="caption" color={palette.textSecondary} align="center">
              {t('registerLegalPrefix')}{' '}
            </AppText>
            <View style={styles.legalLinks}>
              <Pressable onPress={() => navigation.navigate('LegalDocument', { doc: 'terms' })} hitSlop={6}>
                <AppText variant="caption" color={palette.primary}>
                  {t('profileTerms')}
                </AppText>
              </Pressable>
              <AppText variant="caption" color={palette.textSecondary}>
                {' '}
                {t('registerLegalAnd')}{' '}
              </AppText>
              <Pressable onPress={() => navigation.navigate('LegalDocument', { doc: 'privacy' })} hitSlop={6}>
                <AppText variant="caption" color={palette.primary}>
                  {t('profilePrivacy')}
                </AppText>
              </Pressable>
            </View>
          </View>
        </Card>
      </Appear>
      <ActionHud state={hudState} label={hudLabel} subLabel={hudSubLabel} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingHorizontal: spacing.xl },
  header: { gap: spacing.sm },
  form: { gap: spacing.lg, padding: spacing.xl },
  legalWrap: { alignItems: 'center', gap: 2 },
  legalLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' },
});
