import React, { useRef, useState } from 'react';
import { Platform, ScrollView, ScrollViewInstance, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, KeyRound, Plus, Users } from 'lucide-react-native';
import { AppText, Button, Card, EmptyState, FamilyAvatar, LoadingState, RoleBadge, SectionHeader, TextField } from '../../../shared/ui';
import { useKeyboardHeight } from '../../../shared/ui/useKeyboardHeight';
import { iconSize, spacing, usePreferences } from '../../../shared/theme';
import { runAction } from '../../../shared/api/runAction';
import { useJoinFamilyMutation } from '../api/familyApi';
import { useSession } from '../../../app/session/SessionContext';
import type { TabScreenProps } from '../../../app/navigation/types';
import { JoinForm, joinSchema } from '../schemas';

export function FamilyListScreen({ navigation }: TabScreenProps<'Families'>) {
  const { palette, t } = usePreferences();
  const keyboardHeight = useKeyboardHeight();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { families, familiesLoading, activeFamily, setActiveFamily } = useSession();
  const [joinFamily] = useJoinFamilyMutation();
  const [joining, setJoining] = useState(false);
  const { control, handleSubmit, formState, reset, setError } = useForm<JoinForm>({
    resolver: zodResolver(joinSchema),
    defaultValues: { code: '' },
  });

  // POST /api/families/join: a wrong, used-up or expired code shows its message under the field
  const onJoin = handleSubmit(async ({ code }) => {
    setJoining(true);
    const joined = await runAction(
      () => joinFamily({ code }).unwrap(),
      e => {
        if (e.code === 'INVITATION_INVALID' || e.code === 'ALREADY_MEMBER') {
          setError('code', { message: e.message });
          return true;
        }
        return false;
      },
    );
    setJoining(false);
    if (joined) {
      reset();
      setActiveFamily(joined.id);
      navigation.navigate('FamilyDetail', { familyId: joined.id });
    }
  });

  const androidKbPad = Platform.OS === 'android' ? keyboardHeight : 0;

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: palette.background }, androidKbPad > 0 && { paddingBottom: androidKbPad }]}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.content, keyboardHeight > 0 && styles.contentKeyboardOpen]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
      >
        <AppText variant="display" color={palette.primary} accessibilityRole="header">
          {t('familyMyFamilies')}
        </AppText>

        {familiesLoading ? (
          <LoadingState />
        ) : families.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t('familyEmptyTitle')}
            body={t('familyEmptyBody')}
            actionLabel={t('navCreateFamily')}
            onAction={() => navigation.navigate('CreateFamily')}
          />
        ) : (
          <View style={styles.list}>
            {families.map(f => {
              const active = f.id === activeFamily?.id;
              return (
                <Card
                  key={f.id}
                  onPress={() => navigation.navigate('FamilyDetail', { familyId: f.id })}
                  accessibilityLabel={`${f.name}, ${f.memberCount} ${t('homeMembersCount')}${active ? `, ${t('familyActiveTag')}` : ''}`}
                  style={active ? { ...styles.activeCard, borderColor: palette.primary } : undefined}
                >
                  <View style={styles.cardTop}>
                    <FamilyAvatar name={f.name} avatarUrl={f.avatarUrl} size={40} />
                    <AppText variant="title" style={styles.flex}>
                      {f.name}
                    </AppText>
                    <RoleBadge role={f.myRole} />
                  </View>
                  {f.description && (
                    <AppText variant="body" color={palette.textSecondary}>
                      {f.description}
                    </AppText>
                  )}
                  <View style={styles.cardBottom}>
                    <AppText variant="caption" color={palette.textSecondary}>
                      {f.memberCount} {t('homeMembersCount')}
                    </AppText>
                    {active ? (
                      <View style={styles.activeTag}>
                        <CheckCircle2 size={iconSize.sm} color={palette.success} />
                        <AppText variant="label" color={palette.success}>
                          {t('familyActiveTag')}
                        </AppText>
                      </View>
                    ) : (
                      <Button label={t('familySetActive')} variant="ghost" onPress={() => setActiveFamily(f.id)} />
                    )}
                  </View>
                </Card>
              );
            })}
          </View>
        )}

        <Button label={t('familyCreateBtn')} icon={Plus} onPress={() => navigation.navigate('CreateFamily')} fullWidth />

        <View style={styles.section}>
          <SectionHeader title={t('familyHaveCode')} icon={KeyRound} />
          <Card style={styles.joinCard}>
            <Controller
              control={control}
              name="code"
              render={({ field }) => (
                <TextField
                  label={t('familyInviteCodeLabel')}
                  placeholder="K7MQ2XHP"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={8}
                  value={field.value}
                  onFocus={() => {
                    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
                  }}
                  onChangeText={val => field.onChange(val.toUpperCase())}
                  onBlur={field.onBlur}
                  error={formState.errors.code?.message}
                />
              )}
            />
            <Button label={t('familyJoinBtn')} variant="secondary" onPress={onJoin} loading={joining} />
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 120 },
  contentKeyboardOpen: { paddingBottom: 40 },
  list: { gap: spacing.md },
  activeCard: { borderWidth: 2 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm, minHeight: 48 },
  activeTag: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flex: { flex: 1 },
  section: { gap: spacing.sm },
  joinCard: { gap: spacing.md },
});
