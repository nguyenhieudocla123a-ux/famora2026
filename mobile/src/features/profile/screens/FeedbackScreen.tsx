import React, { useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';
import { MessageSquareHeart, Send } from 'lucide-react-native';
import { AppText, Button, Card, Chip, Screen, TextField } from '../../../shared/ui';
import { APP_VERSION } from '../../../shared/config/appInfo';
import { iconSize, spacing, usePreferences } from '../../../shared/theme';
import { runAction } from '../../../shared/api/runAction';
import type { RootScreenProps } from '../../../app/navigation/types';
import { FeedbackCategory, useSubmitFeedbackMutation } from '../api/profileApi';

const CATEGORIES: FeedbackCategory[] = ['BUG', 'FEATURE', 'CONTENT', 'OTHER'];

export function FeedbackScreen({ navigation }: RootScreenProps<'Feedback'>) {
  const { palette, t } = usePreferences();
  const [category, setCategory] = useState<FeedbackCategory>('BUG');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [submitFeedback, { isLoading }] = useSubmitFeedbackMutation();

  const categoryLabel = (c: FeedbackCategory) => {
    switch (c) {
      case 'BUG':
        return t('feedbackCatBug');
      case 'FEATURE':
        return t('feedbackCatFeature');
      case 'CONTENT':
        return t('feedbackCatContent');
      case 'OTHER':
        return t('feedbackCatOther');
    }
  };

  const onSubmit = async () => {
    const trimmed = message.trim();
    if (trimmed.length < 5) {
      setError(t('feedbackMinLenError'));
      return;
    }
    setError(undefined);
    const res = await runAction(() =>
      submitFeedback({
        category,
        message: trimmed,
        appVersion: APP_VERSION,
        platform: `${Platform.OS} ${String(Platform.Version)}`,
      }).unwrap(),
    );
    if (res) {
      Alert.alert(t('feedbackSuccessTitle'), t('feedbackSuccessBody'), [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    }
  };

  return (
    <Screen
      contentStyle={styles.content}
      footer={
        <Button
          label={t('feedbackSubmitBtn')}
          icon={Send}
          onPress={onSubmit}
          loading={isLoading}
          disabled={!message.trim()}
          fullWidth
        />
      }
    >
      <Card style={styles.introCard}>
        <View style={[styles.iconWrap, { backgroundColor: palette.primarySoft }]}>
          <MessageSquareHeart size={iconSize.md + 2} color={palette.primary} />
        </View>
        <View style={styles.flex}>
          <AppText variant="bodyStrong">{t('feedbackIntroTitle')}</AppText>
          <AppText variant="caption" color={palette.textSecondary}>
            {t('feedbackIntroBody')}
          </AppText>
        </View>
      </Card>

      <Card style={styles.formCard}>
        <AppText variant="label">{t('feedbackCategoryLabel')}</AppText>
        <View style={styles.chipGrid}>
          {CATEGORIES.map(c => (
            <Chip key={c} label={categoryLabel(c)} selected={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>

        <TextField
          label={t('feedbackMessageLabel')}
          placeholder={t('feedbackMessagePlaceholder')}
          value={message}
          onChangeText={val => {
            setMessage(val);
            if (error) {
              setError(undefined);
            }
          }}
          multiline
          maxLength={2000}
          error={error}
          hint={`${message.trim().length}/2000 · ${t('feedbackDeviceTag')}: v${APP_VERSION} (${Platform.OS})`}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  introCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  iconWrap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  flex: { flex: 1, minWidth: 0, gap: 2 },
  formCard: { padding: spacing.lg, gap: spacing.md },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
});
