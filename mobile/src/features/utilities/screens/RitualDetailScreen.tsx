import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, CheckCircle2, Circle, Lightbulb, Share2 } from 'lucide-react-native';
import { AppText, Card, EmptyState } from '../../../shared/ui';
import { SkyBackground } from '../../../shared/ui/soft/SkyBackground';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import type { RootScreenProps } from '../../../app/navigation/types';
import { findRitualById } from '../data/ritualsCatalog';

type RitualTab = 'PRAYER' | 'OFFERINGS';

export function RitualDetailScreen({ navigation, route }: RootScreenProps<'RitualDetail'>) {
  const { palette } = usePreferences();
  const insets = useSafeAreaInsets();
  const ritual = useMemo(() => findRitualById(route.params.ritualId), [route.params.ritualId]);

  const [tab, setTab] = useState<RitualTab>('PRAYER');
  const [fontScale, setFontScale] = useState(16);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  if (!ritual) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background }]}>
        <SkyBackground height={360 + insets.top} />
        <View style={[styles.fallbackWrap, { paddingTop: insets.top + spacing.md }]}>
          <EmptyState title="Không tìm thấy bài văn khấn" body="Vui lòng quay lại danh sách tiện ích." />
        </View>
      </View>
    );
  }

  const preparedCount = ritual.offerings.filter(o => checkedIds[o.id]).length;
  const totalCount = ritual.offerings.length;
  const progressPct = totalCount > 0 ? Math.round((preparedCount / totalCount) * 100) : 0;

  const toggleOffering = (id: string) => {
    playSound('tap');
    setCheckedIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleShare = async () => {
    playSound('tap');
    try {
      await Share.share({
        title: ritual.title,
        message: `${ritual.title}\n\n${ritual.prayer}`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <SkyBackground height={360 + insets.top} />
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + spacing.xs,
            paddingLeft: spacing.sm + insets.left,
            paddingRight: spacing.sm + insets.right,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <Pressable
          onPress={() => {
            playSound('tap');
            navigation.goBack();
          }}
          style={styles.backBtn}
          accessibilityLabel="Quay lại"
        >
          <ArrowLeft color={palette.text} size={22} />
        </Pressable>
        <AppText variant="title" style={styles.topTitle} numberOfLines={1}>
          {ritual.title}
        </AppText>
        <Pressable onPress={handleShare} style={styles.backBtn} accessibilityLabel="Chia sẻ bài khấn">
          <Share2 color={palette.primary} size={20} />
        </Pressable>
      </View>

      {/* Famora Tab Strip */}
      <View style={[styles.tabRow, { borderBottomColor: palette.border }]}>
        {(
          [
            { key: 'PRAYER', label: 'Văn khấn' },
            { key: 'OFFERINGS', label: `Lễ vật & Lưu ý (${preparedCount}/${ritual.offerings.length})` },
          ] as const
        ).map(item => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => {
                playSound('tap');
                setTab(item.key);
              }}
              style={[
                styles.tabBtn,
                active && [styles.tabBtnActive, { borderBottomColor: palette.primary }],
              ]}
            >
              <AppText
                style={[
                  styles.tabText,
                  { color: active ? palette.primary : palette.textSecondary },
                ]}
              >
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card style={{ ...styles.occasionCard, backgroundColor: palette.primarySoft, borderColor: palette.borderStrong }}>
          <AppText variant="caption" style={{ color: palette.primary }}>
            {ritual.occasion}
          </AppText>
        </Card>

        {tab === 'PRAYER' ? (
          <View style={styles.sectionGap}>
            <View style={styles.fontRow}>
              <AppText variant="caption" color={palette.textSecondary}>
                Cỡ chữ khi đọc lễ
              </AppText>
              <View style={styles.fontControls}>
                <Pressable
                  onPress={() => {
                    playSound('tap');
                    setFontScale(s => Math.max(14, s - 2));
                  }}
                  style={[styles.fontBtn, { borderColor: palette.border, backgroundColor: palette.surface }]}
                >
                  <AppText variant="caption">A-</AppText>
                </Pressable>
                <Pressable
                  onPress={() => {
                    playSound('tap');
                    setFontScale(s => Math.min(22, s + 2));
                  }}
                  style={[styles.fontBtn, { borderColor: palette.border, backgroundColor: palette.surface }]}
                >
                  <AppText variant="caption">A+</AppText>
                </Pressable>
              </View>
            </View>

            <Card style={{ ...styles.prayerCard, borderColor: palette.borderStrong, borderLeftColor: palette.primary }}>
              <AppText style={[styles.scrollSeal, { color: palette.primary }]}>SỚ VĂN KHẤN TRUYỀN THỐNG</AppText>
              <AppText style={[styles.prayerText, { fontSize: fontScale, lineHeight: fontScale * 1.65 }]}>
                {ritual.prayer}
              </AppText>
            </Card>
          </View>
        ) : (
          <View style={styles.sectionGap}>
            <Card style={{ ...styles.progressCard, borderColor: palette.borderStrong }}>
              <View style={styles.progressHead}>
                <AppText variant="caption" color={palette.textSecondary}>
                  Tiến độ chuẩn bị mâm lễ
                </AppText>
                <AppText variant="bodyStrong" color={palette.primary}>
                  {preparedCount}/{totalCount} ({progressPct}%)
                </AppText>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: palette.surfaceSunken }]}>
                <View style={[styles.progressFill, { width: `${progressPct}%`, backgroundColor: palette.primary }]} />
              </View>
            </Card>

            <AppText style={[styles.groupLabel, { color: palette.primary }]}>MÂM CỖ CẦN CHUẨN BỊ</AppText>
            <Card style={styles.checklistCard}>
              {ritual.offerings.map((off, idx) => {
                const done = !!checkedIds[off.id];
                return (
                  <Pressable
                    key={off.id}
                    onPress={() => toggleOffering(off.id)}
                    style={[
                      styles.checkRow,
                      idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
                    ]}
                  >
                    {done ? (
                      <CheckCircle2 color={palette.success} size={20} />
                    ) : (
                      <Circle color={palette.primary} size={20} />
                    )}
                    <AppText
                      style={[
                        styles.checkText,
                        done && [styles.checkTextDone, { color: palette.textSecondary }],
                      ]}
                    >
                      {off.item}
                    </AppText>
                  </Pressable>
                );
              })}
            </Card>

            <AppText style={[styles.groupLabel, { color: palette.primary }]}>LƯU Ý KHI HÀNH LỄ</AppText>
            <Card style={styles.notesCard}>
              {ritual.notes.map((note, idx) => (
                <View key={idx} style={styles.noteRow}>
                  <Lightbulb color={palette.primary} size={18} style={styles.noteIcon} />
                  <AppText style={styles.noteText}>{note}</AppText>
                </View>
              ))}
            </Card>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fallbackWrap: { flex: 1, paddingHorizontal: spacing.md },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
  },
  backBtn: { padding: 8 },
  topTitle: { flex: 1 },
  tabRow: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabBtnActive: { borderBottomWidth: 2 },
  tabText: { fontFamily: fonts.sansSemiBold, fontSize: 13 },
  scroll: { padding: spacing.md, paddingBottom: 48, gap: spacing.md },
  occasionCard: { borderRadius: radius.md },
  sectionGap: { gap: spacing.sm },
  fontRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fontControls: { flexDirection: 'row', gap: spacing.xs },
  fontBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  prayerCard: { paddingVertical: spacing.lg, borderLeftWidth: 3 },
  scrollSeal: { fontFamily: fonts.sansSemiBold, fontSize: 10, letterSpacing: 1.2, marginBottom: spacing.sm },
  prayerText: { fontFamily: fonts.sans },
  progressCard: { gap: spacing.xs },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  groupLabel: { fontFamily: fonts.sansSemiBold, fontSize: 11, letterSpacing: 1.1, marginTop: spacing.xs },
  checklistCard: { gap: 0 },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 12,
  },
  checkText: { flex: 1, fontSize: 14, lineHeight: 20 },
  checkTextDone: { textDecorationLine: 'line-through' },
  notesCard: { gap: spacing.md },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  noteIcon: { marginTop: 2 },
  noteText: { flex: 1, fontSize: 14, lineHeight: 20 },
});
