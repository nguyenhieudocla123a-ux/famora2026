import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Copy, RefreshCw, ScrollText, Sparkles } from 'lucide-react-native';
import { AppText, Button, Card, ErrorState, LoadingState, Screen } from '../../../shared/ui';
import { iconSize, spacing, usePreferences } from '../../../shared/theme';
import { copyToClipboard } from '../../../shared/utils/clipboard';
import { isApiError } from '../../../shared/api/apiError';
import type { RootScreenProps } from '../../../app/navigation/types';
import { RitualGuide, useGetRitualGuideMutation } from '../api/assistantApi';

/**
 * A prayer text and offering tray for one ritual day (a death anniversary, a holiday), written by the
 * assistant for this family: the right names, the right lunar date. A reference to adapt, said so plainly.
 */
export function RitualGuideScreen({ route }: RootScreenProps<'RitualGuide'>) {
  const { familyId, eventId } = route.params;
  const { palette } = usePreferences();
  const [load, { isLoading }] = useGetRitualGuideMutation();
  const [guide, setGuide] = useState<RitualGuide | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const generate = useCallback(async () => {
    setError(null);
    setCopied(false);
    try {
      setGuide(await load({ familyId, eventId }).unwrap());
    } catch (e) {
      setError(isApiError(e) ? e.message : 'Trợ lý chưa soạn được, bạn thử lại sau nhé.');
    }
  }, [load, familyId, eventId]);

  useEffect(() => {
    generate();
  }, [generate]);

  if (isLoading && !guide) {
    return <LoadingState />;
  }
  if (!guide) {
    return <ErrorState message={error ?? undefined} onRetry={generate} />;
  }

  const copy = async () => {
    const text = [
      guide.title,
      '',
      guide.prayer,
      '',
      'Mâm cúng:',
      ...guide.offerings.map(o => `- ${o}`),
      '',
      'Các bước:',
      ...guide.steps.map((s, i) => `${i + 1}. ${s}`),
    ].join('\n');
    setCopied(await copyToClipboard(text));
  };

  return (
    <Screen
      footer={
        <View style={styles.actions}>
          <Button
            label={copied ? 'Đã chép' : 'Chép toàn bộ'}
            icon={Copy}
            variant="secondary"
            onPress={copy}
            style={styles.flex}
          />
          <Button label="Soạn lại" icon={RefreshCw} variant="ghost" onPress={generate} loading={isLoading} />
        </View>
      }
    >
      <Card style={styles.gap}>
        <View style={styles.head}>
          <ScrollText size={iconSize.md} color={palette.primary} />
          <AppText variant="title" style={styles.flex} accessibilityRole="header">
            {guide.title}
          </AppText>
        </View>
        <AppText variant="body" style={styles.prayer} selectable>
          {guide.prayer}
        </AppText>
      </Card>

      <Card style={styles.gap}>
        <AppText variant="heading" accessibilityRole="header">
          Mâm cúng gợi ý
        </AppText>
        {guide.offerings.map(o => (
          <AppText key={o} variant="body">
            • {o}
          </AppText>
        ))}
      </Card>

      <Card style={styles.gap}>
        <AppText variant="heading" accessibilityRole="header">
          Các bước làm lễ
        </AppText>
        {guide.steps.map((s, i) => (
          <AppText key={s} variant="body">
            {i + 1}. {s}
          </AppText>
        ))}
      </Card>

      <View style={styles.note}>
        <Sparkles size={iconSize.sm} color={palette.textSecondary} />
        <AppText variant="caption" color={palette.textSecondary} style={styles.flex}>
          {guide.notes ?? 'Bài soạn bởi Trợ lý Famora để tham khảo; mỗi vùng và mỗi nhà có phong tục riêng.'} Phần
          trong [ngoặc vuông] là chỗ gia đình tự điền.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: spacing.sm },
  head: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  prayer: { lineHeight: 26 },
  note: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
