import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowLeftRight, GitBranch, Search, Sparkles } from 'lucide-react-native';
import { AppText, Button, Card, Screen, SelectField } from '../../../shared/ui';
import { iconSize, spacing, usePreferences } from '../../../shared/theme';
import { isApiError } from '../../../shared/api/apiError';
import { useSession } from '../../../app/session/SessionContext';
import type { RootScreenProps } from '../../../app/navigation/types';
import { useGetMembersQuery, useGetPersonsQuery } from '../../family/api/familyApi';
import { useLazyGetKinshipQuery } from '../api/assistantApi';

/**
 * "Tra cứu xưng hô": pick two people of the tree and see how they address each other. The chain linking them
 * comes from the tree itself; the assistant names it (bác, chú, cô, dì, cậu, anh họ...) and explains why.
 */
export function KinshipScreen({ route }: RootScreenProps<'Kinship'>) {
  const { familyId, toId: initialTo } = route.params;
  const { palette } = usePreferences();
  const { user } = useSession();
  const { data: persons = [] } = useGetPersonsQuery(familyId);
  const { data: members = [] } = useGetMembersQuery(familyId);
  const [lookup, { data, isFetching, error }] = useLazyGetKinshipQuery();

  // start from the person who is me in this tree, when there is one
  const me = useMemo(() => {
    const myMember = members.find(m => m.userId === user?.id);
    return myMember ? persons.find(p => p.memberId === myMember.id) : undefined;
  }, [members, persons, user?.id]);
  const [fromId, setFromId] = useState<string | undefined>(undefined);
  const [toId, setToId] = useState<string | undefined>(initialTo);
  const from = fromId ?? me?.id;

  const options = persons.map(p => ({ value: p.id, label: p.nickname ? `${p.fullName} (${p.nickname})` : p.fullName }));
  const canAsk = Boolean(from && toId && from !== toId);
  const shown = data && data.fromId === from && data.toId === toId ? data : undefined;

  const swap = () => {
    setFromId(toId);
    setToId(from);
  };

  return (
    <Screen>
      <Card style={styles.gap}>
        <SelectField label="Người hỏi (A)" value={from} options={options} onChange={setFromId} placeholder="Chọn người" />
        <View style={styles.swapRow}>
          <Button label="Đổi chỗ A và B" icon={ArrowLeftRight} variant="ghost" onPress={swap} />
        </View>
        <SelectField label="Gọi người này (B)" value={toId} options={options} onChange={setToId} placeholder="Chọn người" />
        <Button
          label="Tra cứu xưng hô"
          icon={Search}
          onPress={() => from && toId && lookup({ familyId, fromId: from, toId })}
          loading={isFetching}
          disabled={!canAsk}
          fullWidth
        />
        {error && (
          <AppText variant="caption" color={palette.dangerText}>
            {isApiError(error) ? error.message : 'Chưa tra được, bạn thử lại nhé.'}
          </AppText>
        )}
      </Card>

      {shown && (
        <Card style={styles.gap}>
          {shown.fromCallsTo ? (
            <>
              <Answer who={shown.fromName} calls={shown.fromCallsTo} whom={shown.toName} />
              <Answer who={shown.toName} calls={shown.toCallsFrom ?? '?'} whom={shown.fromName} />
              {shown.explanation && (
                <AppText variant="body" color={palette.textSecondary}>
                  {shown.explanation}
                </AppText>
              )}
            </>
          ) : (
            <AppText variant="body" color={palette.textSecondary}>
              Trợ lý AI chưa bật nên chưa có cách gọi; dưới đây là quan hệ chính xác trong cây gia phả.
            </AppText>
          )}
          <View style={[styles.path, { backgroundColor: palette.surfaceSunken }]}>
            <GitBranch size={iconSize.sm} color={palette.textSecondary} />
            <AppText variant="caption" color={palette.textSecondary} style={styles.flex}>
              Theo cây gia phả: {shown.path}
            </AppText>
          </View>
          {shown.fromCallsTo && (
            <View style={styles.path}>
              <Sparkles size={iconSize.sm} color={palette.textSecondary} />
              <AppText variant="caption" color={palette.textSecondary} style={styles.flex}>
                Cách gọi do Trợ lý gợi ý theo miền Bắc; mỗi vùng, mỗi nhà có thể gọi khác.
              </AppText>
            </View>
          )}
        </Card>
      )}
    </Screen>
  );
}

function Answer({ who, calls, whom }: { who: string; calls: string; whom: string }) {
  const { palette } = usePreferences();
  return (
    <View accessible accessibilityLabel={`${who} gọi ${whom} là ${calls}`}>
      <AppText variant="caption" color={palette.textSecondary}>
        {who} gọi {whom} là
      </AppText>
      <AppText variant="title" color={palette.primary}>
        {calls}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: spacing.md },
  swapRow: { alignItems: 'center' },
  path: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', padding: spacing.sm, borderRadius: 12 },
  flex: { flex: 1 },
});
