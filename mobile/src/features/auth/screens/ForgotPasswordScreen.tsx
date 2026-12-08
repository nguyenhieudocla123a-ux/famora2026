import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, ChevronLeft, KeyRound, Mail, RefreshCw, ShieldCheck, Smartphone, Sparkles } from 'lucide-react-native';
import { ActionHud, AppText, Button, Card, IconButton, Screen, TextField, useActionHud } from '../../../shared/ui';
import { SkyBackground } from '../../../shared/ui/soft/SkyBackground';
import { Appear } from '../../../shared/ui/soft/Appear';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import { apiClient } from '../../../shared/api/client';
import { toApiError } from '../../../shared/api/apiError';
import type { RootScreenProps } from '../../../app/navigation/types';
import { FormError } from '../components/FormError';
import { password as passwordSchema } from '../schemas';

type Channel = 'EMAIL' | 'PHONE';
type Step = 'REQUEST' | 'VERIFY' | 'RESET' | 'DONE';

interface ForgotResponseDto {
  message: string;
  maskedDestination: string;
  expiresInSeconds: number;
  deliveryMode: 'SENT' | 'DEV_SIMULATED';
  devOtp?: string;
}

export function ForgotPasswordScreen({ navigation, route }: RootScreenProps<'ForgotPassword'>) {
  const { palette } = usePreferences();
  const insets = useSafeAreaInsets();

  const [channel, setChannel] = useState<Channel>('EMAIL');
  const [step, setStep] = useState<Step>('REQUEST');
  const [destination, setDestination] = useState(route.params?.initialEmail?.trim() ?? '');
  const [maskedDest, setMaskedDest] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const { hudState, hudLabel, hudSubLabel, startLoading, showSuccess, showError } = useActionHud();
  const [cooldown, setCooldown] = useState(0);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const switchChannel = (next: Channel) => {
    if (next === channel) return;
    playSound('tap', 0.72);
    setChannel(next);
    setDestination('');
    setFieldError(null);
    setServerError(null);
  };

  const validateDestination = (): boolean => {
    const raw = destination.trim();
    if (channel === 'EMAIL') {
      if (!raw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
        setFieldError('Nhập địa chỉ Gmail / Email hợp lệ');
        return false;
      }
      return true;
    }
    const cleaned = raw.replace(/[\s.\-()]/g, '');
    if (!/^(\+84|84|0)\d{8,10}$/.test(cleaned)) {
      setFieldError('Nhập số điện thoại hợp lệ (ví dụ 0912345001)');
      return false;
    }
    return true;
  };

  const handleRequestOtp = async () => {
    setFieldError(null);
    setServerError(null);
    if (!validateDestination()) return;

    setLoading(true);
    startLoading('Đang gửi mã OTP...');
    try {
      const res = await apiClient.http.post<ForgotResponseDto>('/api/auth/forgot-password', {
        channel,
        destination: destination.trim(),
      });
      await showSuccess('Đã gửi mã OTP!', 650);
      setMaskedDest(res.data.maskedDestination);
      setDevOtp(res.data.devOtp ?? null);
      setOtp('');
      setStep('VERIFY');
      setCooldown(60);
    } catch (e) {
      const err = toApiError(e);
      await showError('Gửi mã OTP thất bại', 1050, err.message);
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setFieldError(null);
    setServerError(null);
    if (!/^\d{6}$/.test(otp.trim())) {
      setFieldError('Nhập đủ mã xác thực gồm 6 chữ số');
      return;
    }

    setLoading(true);
    startLoading('Đang xác thực OTP...');
    try {
      await apiClient.http.post('/api/auth/verify-reset-otp', {
        channel,
        destination: destination.trim(),
        otp: otp.trim(),
      });
      await showSuccess('Xác thực thành công!', 650);
      setStep('RESET');
    } catch (e) {
      const err = toApiError(e);
      if (err.code === 'OTP_MAX_ATTEMPTS') {
        setOtp('');
      }
      await showError('Xác thực OTP thất bại', 1050, err.message);
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setFieldError(null);
    setServerError(null);
    const parsed = passwordSchema.safeParse(newPassword);
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? 'Mật khẩu chưa hợp lệ');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFieldError('Mật khẩu nhập lại không khớp');
      return;
    }

    setLoading(true);
    startLoading('Đang đặt lại mật khẩu...');
    try {
      await apiClient.http.post('/api/auth/reset-password', {
        channel,
        destination: destination.trim(),
        otp: otp.trim(),
        newPassword,
      });
      await showSuccess('Đặt lại mật khẩu thành công!', 750);
      setStep('DONE');
    } catch (e) {
      const err = toApiError(e);
      if (err.code === 'OTP_MAX_ATTEMPTS') {
        setOtp('');
        setStep('VERIFY');
      }
      await showError('Đặt lại mật khẩu thất bại', 1050, err.message);
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setFieldError(null);
    setServerError(null);
    if (step === 'VERIFY') {
      setStep('REQUEST');
      return;
    }
    if (step === 'RESET') {
      setStep('VERIFY');
      return;
    }
    navigation.goBack();
  };

  return (
    <Screen edges={['bottom']} contentStyle={[styles.content, { paddingTop: insets.top + spacing.sm }]}>
      <SkyBackground height={360} />
      <IconButton icon={ChevronLeft} label="Quay lại" onPress={handleBack} />

      <Appear style={styles.header}>
        <AppText variant="display" color={palette.text} accessibilityRole="header">
          Quên mật khẩu
        </AppText>
        <AppText variant="body" color={palette.textSecondary}>
          {step === 'REQUEST' && 'Chọn nhận mã xác thực 6 số qua Gmail hoặc Số điện thoại đã liên kết.'}
          {step === 'VERIFY' && `Nhập mã 6 chữ số đã gửi tới ${maskedDest} (hiệu lực 10 phút).`}
          {step === 'RESET' && 'Thiết lập mật khẩu mới cho tài khoản của bạn.'}
          {step === 'DONE' && 'Mật khẩu của bạn đã được cập nhật an toàn.'}
        </AppText>
      </Appear>

      <Appear index={1}>
        <Card style={styles.card}>
          {step === 'REQUEST' && (
            <>
              <View
                style={[
                  styles.channelSwitch,
                  { backgroundColor: palette.surfaceSunken, borderColor: palette.border },
                ]}
                accessibilityRole="tablist"
              >
                <Pressable
                  onPress={() => switchChannel('EMAIL')}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: channel === 'EMAIL' }}
                  style={[
                    styles.channelTab,
                    channel === 'EMAIL' && { backgroundColor: palette.gold },
                  ]}
                >
                  <Mail
                    size={15}
                    color={channel === 'EMAIL' ? palette.textOnPrimary : palette.textSecondary}
                  />
                  <AppText
                    style={[
                      styles.channelTabText,
                      { color: channel === 'EMAIL' ? palette.textOnPrimary : palette.textSecondary },
                    ]}
                  >
                    Qua Gmail
                  </AppText>
                </Pressable>

                <Pressable
                  onPress={() => switchChannel('PHONE')}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: channel === 'PHONE' }}
                  style={[
                    styles.channelTab,
                    channel === 'PHONE' && { backgroundColor: palette.gold },
                  ]}
                >
                  <Smartphone
                    size={15}
                    color={channel === 'PHONE' ? palette.textOnPrimary : palette.textSecondary}
                  />
                  <AppText
                    style={[
                      styles.channelTabText,
                      { color: channel === 'PHONE' ? palette.textOnPrimary : palette.textSecondary },
                    ]}
                  >
                    Số điện thoại
                  </AppText>
                </Pressable>
              </View>

              {channel === 'EMAIL' ? (
                <TextField
                  label="Địa chỉ Gmail / Email"
                  placeholder="Nhập email của bạn"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  value={destination}
                  onChangeText={v => {
                    setDestination(v);
                    if (fieldError) setFieldError(null);
                  }}
                  error={fieldError ?? undefined}
                />
              ) : (
                <TextField
                  label="Số điện thoại"
                  placeholder="0912345001"
                  hint="Hỗ trợ đầu số 09x, 03x, 07x, 08x hoặc +84..."
                  keyboardType="phone-pad"
                  value={destination}
                  onChangeText={v => {
                    setDestination(v);
                    if (fieldError) setFieldError(null);
                  }}
                  error={fieldError ?? undefined}
                />
              )}

              <FormError message={serverError} />
              <Button
                label="Gửi mã xác thực"
                icon={channel === 'EMAIL' ? Mail : Smartphone}
                onPress={handleRequestOtp}
                loading={loading}
                fullWidth
              />
            </>
          )}

          {step === 'VERIFY' && (
            <>
              {devOtp && (
                <Pressable
                  onPress={() => {
                    setOtp(devOtp);
                    setFieldError(null);
                  }}
                  accessibilityRole="button"
                  style={[
                    styles.devOtpBanner,
                    { backgroundColor: palette.goldSoft, borderColor: palette.borderStrong },
                  ]}
                >
                  <Sparkles size={16} color={palette.goldText} />
                  <View style={styles.flex}>
                    <AppText style={[styles.devOtpLabel, { color: palette.goldText }]}>
                      {`Mã OTP thử nghiệm: ${devOtp}`}
                    </AppText>
                    <AppText variant="caption" color={palette.textSecondary}>
                      Chạm vào đây để tự động điền mã 6 số
                    </AppText>
                  </View>
                </Pressable>
              )}

              <TextField
                label="Mã xác thực (6 chữ số)"
                placeholder="123456"
                keyboardType="number-pad"
                maxLength={6}
                value={otp}
                onChangeText={v => {
                  setOtp(v.replace(/\D/g, ''));
                  if (fieldError) setFieldError(null);
                }}
                error={fieldError ?? undefined}
              />

              <FormError message={serverError} />
              <Button
                label="Xác nhận mã"
                icon={ShieldCheck}
                onPress={handleVerifyOtp}
                loading={loading}
                fullWidth
              />

              <View style={styles.resendRow}>
                {cooldown > 0 ? (
                  <AppText variant="caption" color={palette.textSecondary}>
                    {`Có thể gửi lại mã sau ${cooldown}s`}
                  </AppText>
                ) : (
                  <Pressable onPress={handleRequestOtp} disabled={loading} style={styles.resendBtn}>
                    <RefreshCw size={14} color={palette.primary} />
                    <AppText variant="label" color={palette.primary}>
                      Gửi lại mã mới
                    </AppText>
                  </Pressable>
                )}
              </View>
            </>
          )}

          {step === 'RESET' && (
            <>
              <TextField
                label="Mật khẩu mới"
                hint="Ít nhất 8 ký tự, bao gồm cả chữ cái và chữ số"
                secureTextEntry
                autoCapitalize="none"
                value={newPassword}
                onChangeText={v => {
                  setNewPassword(v);
                  if (fieldError) setFieldError(null);
                }}
              />
              <TextField
                label="Nhập lại mật khẩu mới"
                secureTextEntry
                autoCapitalize="none"
                value={confirmPassword}
                onChangeText={v => {
                  setConfirmPassword(v);
                  if (fieldError) setFieldError(null);
                }}
                error={fieldError ?? undefined}
              />
              <FormError message={serverError} />
              <Button
                label="Lưu mật khẩu mới"
                icon={KeyRound}
                onPress={handleResetPassword}
                loading={loading}
                fullWidth
              />
            </>
          )}

          {step === 'DONE' && (
            <View style={styles.doneBox}>
              <View style={[styles.doneIconWrap, { backgroundColor: palette.successSoft }]}>
                <CheckCircle2 size={34} color={palette.leaf} />
              </View>
              <AppText variant="title" align="center">
                Cấp lại mật khẩu thành công!
              </AppText>
              <AppText variant="body" color={palette.textSecondary} align="center">
                Bạn có thể đăng nhập ngay bằng mật khẩu mới vừa đặt.
              </AppText>
              <Button
                label="Quay lại đăng nhập"
                onPress={() => navigation.navigate('Login')}
                fullWidth
              />
            </View>
          )}
        </Card>
      </Appear>
      <ActionHud state={hudState} label={hudLabel} subLabel={hudSubLabel} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingHorizontal: spacing.xl },
  header: { gap: spacing.sm },
  card: { gap: spacing.lg, padding: spacing.xl },
  flex: { flex: 1 },
  channelSwitch: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    gap: 4,
  },
  channelTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  channelTabText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13.5,
  },
  devOtpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  devOtpLabel: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
  },
  resendRow: {
    alignItems: 'center',
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  doneBox: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  doneIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
