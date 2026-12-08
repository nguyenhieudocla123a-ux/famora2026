import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AlertTriangle, Trash2 } from 'lucide-react-native';
import { AppText, Button, Card, Chip, Screen, TextField } from '../../../shared/ui';
import { iconSize, spacing, usePreferences } from '../../../shared/theme';
import { runAction } from '../../../shared/api/runAction';
import { tokenStore } from '../../../shared/api/tokenStore';
import { baseApi } from '../../../shared/api/baseApi';
import { useAppDispatch } from '../../../app/store';
import { useSession } from '../../../app/session/SessionContext';
import { sessionExpired } from '../../auth/authSlice';
import { forgetGoogleAccount } from '../../auth/google';
import { useDeleteAccountMutation } from '../api/profileApi';

export function DeleteAccountScreen() {
  const { user } = useSession();
  const { palette, t } = usePreferences();
  const dispatch = useAppDispatch();
  const [deleteAccount, { isLoading }] = useDeleteAccountMutation();
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [confirmed, setConfirmed] = useState(false);

  if (!user) {
    return null;
  }

  const executeDeletion = async () => {
    const ok = await runAction(
      () =>
        deleteAccount(user.hasPassword ? { password } : undefined)
          .unwrap()
          .then(() => true),
      err => {
        if (err.code === 'WRONG_PASSWORD') {
          setPasswordError(err.message);
          return true;
        }
        return false;
      },
    );
    if (!ok) {
      return;
    }
    await tokenStore.clear();
    await forgetGoogleAccount();
    dispatch(baseApi.util.resetApiState());
    dispatch(sessionExpired());
  };

  const onPressDelete = () => {
    if (!confirmed) {
      return;
    }
    if (user.hasPassword && !password.trim()) {
      setPasswordError(t('deleteAccountPasswordRequired'));
      return;
    }
    setPasswordError(undefined);
    Alert.alert(t('deleteAccountConfirmTitle'), t('deleteAccountConfirmBody'), [
      { text: t('commonCancel'), style: 'cancel' },
      { text: t('deleteAccountBtn'), style: 'destructive', onPress: executeDeletion },
    ]);
  };

  return (
    <Screen
      contentStyle={styles.content}
      footer={
        <Button
          label={t('deleteAccountBtn')}
          variant="danger"
          icon={Trash2}
          onPress={onPressDelete}
          loading={isLoading}
          disabled={!confirmed || (user.hasPassword && !password.trim())}
          fullWidth
        />
      }
    >
      <Card style={{ ...styles.warnCard, borderColor: palette.danger, backgroundColor: palette.dangerSoft }}>
        <View style={styles.warnHeader}>
          <AlertTriangle size={iconSize.md + 2} color={palette.danger} />
          <AppText variant="title" color={palette.danger} style={styles.flex}>
            {t('deleteAccountWarnTitle')}
          </AppText>
        </View>
        <AppText variant="body" color={palette.text} style={styles.bodyText}>
          {t('deleteAccountWarnBody')}
        </AppText>
      </Card>

      <Card style={styles.formCard}>
        {user.hasPassword ? (
          <TextField
            label={t('deleteAccountPasswordLabel')}
            placeholder="••••••••"
            secureTextEntry
            value={password}
            onChangeText={val => {
              setPassword(val);
              if (passwordError) {
                setPasswordError(undefined);
              }
            }}
            error={passwordError}
          />
        ) : (
          <AppText variant="caption" color={palette.textSecondary}>
            {t('deleteAccountGoogleNote')}
          </AppText>
        )}

        <View style={styles.confirmRow}>
          <Chip label={t('deleteAccountAckLabel')} selected={confirmed} onPress={() => setConfirmed(!confirmed)} />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  warnCard: { padding: spacing.lg, gap: spacing.sm, borderWidth: 1 },
  warnHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  bodyText: { lineHeight: 22 },
  formCard: { padding: spacing.lg, gap: spacing.md },
  confirmRow: { alignItems: 'flex-start' },
});
