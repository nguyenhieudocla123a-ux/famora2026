import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInputInstance } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, LogIn, Mail } from 'lucide-react-native';
import { AppText, Button, Card, Screen, TextField } from '../../../shared/ui';
import { BrandLogo } from '../../../shared/ui/family/Brand';
import { SkyBackground } from '../../../shared/ui/soft/SkyBackground';
import { Appear } from '../../../shared/ui/soft/Appear';
import { spacing, usePreferences } from '../../../shared/theme';
import { useAppDispatch } from '../../../app/store';
import { login } from '../authSlice';
import { FormError } from '../components/FormError';
import { GoogleButton, OrDivider } from '../components/GoogleButton';
import { useGoogleSignIn } from '../useGoogleSignIn';
import type { RootScreenProps } from '../../../app/navigation/types';
import { LoginForm, loginSchema } from '../schemas';

export function LoginScreen({ navigation }: RootScreenProps<'Login'>) {
  const { palette, t } = usePreferences();
  const dispatch = useAppDispatch();
  const [serverError, setServerError] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const [submitting, setSubmitting] = useState(false);
  const { googleLoading, signInWithGoogle } = useGoogleSignIn(setServerError);
  const { control, handleSubmit, formState, setError, getValues } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  // POST /api/auth/login; on success the navigator switches to the app by itself (auth status)
  const onSubmit = handleSubmit(async values => {
    setServerError(null);
    setSubmitting(true);
    const result = await dispatch(login({ email: values.email.trim(), password: values.password }));
    setSubmitting(false);
    if (login.rejected.match(result) && result.payload) {
      const err = result.payload;
      for (const [field, message] of Object.entries(err.fieldErrors)) {
        if (field === 'email' || field === 'password') {
          setError(field, { message });
        }
      }
      setServerError(err.message);
    }
  });

  const handleForgotPassword = () => {
    const email = getValues('email').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('email', { message: 'Vui lòng nhập email của bạn trước khi khôi phục mật khẩu' });
      emailRef.current?.focus();
      return;
    }
    navigation.navigate('ForgotPassword', { initialEmail: email });
  };

  return (
    <Screen
      edges={['bottom']}
      contentStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.md, paddingBottom: spacing.md },
      ]}
    >
      <SkyBackground height={380} />
      <Appear style={styles.header}>
        <BrandLogo width={210} />
        <AppText variant="body" color={palette.textSecondary} align="center">
          {t('authLoginSubtitle')}
        </AppText>
      </Appear>

      <Appear index={1}>
        <Card style={styles.form}>

          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <TextField
                compact
                ref={emailRef}
                icon={Mail}
                label={t('authEmailLabel')}
                placeholder="Nhập email của bạn"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={formState.errors.email?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field }) => (
          <TextField
            compact
            ref={passwordRef}
            icon={Lock}
            label={t('authPasswordLabel')}
            placeholder="Nhập mật khẩu"
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => onSubmit()}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={formState.errors.password?.message}
          />
        )}
      />

      <Pressable
        onPress={handleForgotPassword}
        accessibilityRole="link"
        hitSlop={8}
        style={styles.forgotLink}
      >
        <AppText variant="label" color={palette.primary}>
          {t('authForgotPassword')}
        </AppText>
      </Pressable>

      <FormError message={serverError} />
      <Button
        label={t('authLoginBtn')}
        variant="gold"
        icon={LogIn}
        onPress={onSubmit}
        loading={submitting}
        disabled={googleLoading}
        fullWidth
        style={styles.loginBtn}
      />
      <OrDivider />
      <GoogleButton compact onPress={signInWithGoogle} loading={googleLoading} disabled={submitting} />
      </Card>
      </Appear>

      <Appear index={2} style={styles.footer}>
        <AppText variant="caption" color={palette.textSecondary}>
          {t('authNoAccount')}
        </AppText>
        <Pressable onPress={() => navigation.navigate('Register')} accessibilityRole="link" hitSlop={8}>
          <AppText variant="label" color={palette.primary}>
            {t('authCreateAccount')}
          </AppText>
        </Pressable>
      </Appear>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', gap: spacing.md, paddingHorizontal: spacing.xl },
  header: { alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs },
  form: { gap: spacing.sm + 2, padding: spacing.lg },
  forgotLink: { alignSelf: 'flex-end', marginTop: -spacing.xs },
  loginBtn: { minHeight: 42 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    marginTop: spacing.xxs,
  },
});
