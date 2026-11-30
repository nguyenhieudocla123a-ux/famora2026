import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, BookOpenText, CalendarDays, CalendarPlus, Sparkles } from 'lucide-react-native';
import { AppText, Button, Card, EmptyState } from '../../../shared/ui';
import { SkyBackground } from '../../../shared/ui/soft/SkyBackground';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import { formatLongDate, todayVn } from '../../../shared/utils/date';
import type { RootScreenProps } from '../../../app/navigation/types';
import {
  findHolidayInfo,
  HOLIDAY_CATEGORY_LABELS,
  holidayImageSource,
  resolveHolidayTiming,
} from '../data/holidaysCatalog';

type DetailTab = 'INFO' | 'TIMELINE';

export function HolidayDetailScreen({ navigation, route }: RootScreenProps<'HolidayDetail'>) {
  const { palette } = usePreferences();
  const insets = useSafeAreaInsets();
  const { holidayKey, solarDate, lunarLabel, daysAway } = route.params;
  const holiday = useMemo(() => findHolidayInfo(holidayKey), [holidayKey]);
  const timing = useMemo(() => (holiday ? resolveHolidayTiming(holiday, todayVn()) : undefined), [holiday]);
  const effectiveSolarDate = solarDate ?? timing?.nextDate;
  const effectiveDaysAway = typeof daysAway === 'number' ? daysAway : timing?.daysUntilNext;

  const [tab, setTab] = useState<DetailTab>('INFO');
  const [selectedImg, setSelectedImg] = useState(0);
  const [imgFailed, setImgFailed] = useState<Record<number, boolean>>({});

  if (!holiday) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background }]}>
        <SkyBackground height={360 + insets.top} />
        <View style={[styles.fallbackWrap, { paddingTop: insets.top + spacing.md }]}>
          <EmptyState title="Chưa có thông tin chi tiết" body="Ngày lễ này chưa có bài viết mở rộng." />
        </View>
      </View>
    );
  }

  const activeImg = holiday.images[selectedImg] ?? holiday.images[0];
  const hasImgError = !activeImg || !!imgFailed[selectedImg];

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <SkyBackground height={360 + insets.top} />
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.xs, borderBottomColor: palette.border }]}>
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
          {holiday.title}
        </AppText>
        <View style={styles.topSpacer} />
      </View>

      <View style={[styles.tabRow, { borderBottomColor: palette.border }]}>
        {(
          [
            { key: 'INFO', label: 'Thông tin' },
            { key: 'TIMELINE', label: 'Dòng thời gian' },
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
        {tab === 'INFO' ? (
          <View style={styles.sectionGap}>
            {/* Hero Image Gallery */}
            {activeImg ? (
              <View style={styles.galleryWrap}>
                <View style={[styles.heroImgBox, { backgroundColor: palette.surface, borderColor: palette.borderStrong }]}>
                  {hasImgError ? (
                    <View style={styles.imgFallback}>
                      <Sparkles color={palette.primary} size={32} />
                      <AppText variant="caption" color={palette.textSecondary}>
                        {activeImg.caption}
                      </AppText>
                    </View>
                  ) : (
                    <Image
                      source={holidayImageSource(activeImg)}
                      style={styles.heroImg}
                      resizeMode="cover"
                      onError={() => setImgFailed(prev => ({ ...prev, [selectedImg]: true }))}
                    />
                  )}
                  <View style={styles.captionOverlay}>
                    <AppText style={styles.captionText} numberOfLines={2}>
                      {activeImg.caption}
                    </AppText>
                  </View>
                </View>

                <AppText variant="caption" color={palette.textSecondary}>
                  Ảnh: {activeImg.credit}
                </AppText>

                {holiday.images.length > 1 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbRow}>
                    {holiday.images.map((img, idx) => {
                      const active = idx === selectedImg;
                      return (
                        <Pressable
                          key={img.uri ?? img.caption}
                          onPress={() => {
                            playSound('tap');
                            setSelectedImg(idx);
                          }}
                          style={[
                            styles.thumbBox,
                            active ? styles.thumbBoxActive : styles.thumbBoxIdle,
                            { borderColor: active ? palette.primary : palette.border },
                          ]}
                        >
                          <Image source={holidayImageSource(img)} style={styles.thumbImg} resizeMode="cover" />
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}
              </View>
            ) : null}

            {/* Date & Category Card */}
            <Card style={{ borderColor: palette.borderStrong }}>
              <View style={styles.dateRow}>
                <View style={[styles.iconCircle, { backgroundColor: palette.primarySoft }]}>
                  <CalendarDays color={palette.primary} size={20} />
                </View>
                <View style={styles.dateInfo}>
                  <AppText variant="title">
                    {effectiveSolarDate
                      ? formatLongDate(effectiveSolarDate)
                      : `${holiday.day}/${holiday.month} (${holiday.lunar ? 'Âm lịch' : 'Dương lịch'})`}
                  </AppText>
                  {lunarLabel ? (
                    <AppText variant="caption" color={palette.textSecondary}>
                      ÂL: {lunarLabel}
                    </AppText>
                  ) : null}
                  {typeof timing?.daysSincePast === 'number' && timing.daysSincePast <= 60 ? (
                    <AppText variant="caption" color={palette.textSecondary}>
                      Lần gần nhất đã qua {timing.daysSincePast} ngày
                    </AppText>
                  ) : null}
                </View>
                {typeof effectiveDaysAway === 'number' ? (
                  <View style={[styles.countdownPill, { backgroundColor: palette.primarySoft, borderColor: palette.borderStrong }]}>
                    <AppText style={[styles.countdownText, { color: palette.primary }]}>
                      {effectiveDaysAway === 0 ? 'Hôm nay' : `Còn ${effectiveDaysAway} ngày`}
                    </AppText>
                  </View>
                ) : null}
              </View>

              <View style={styles.metaTags}>
                <View style={[styles.tagPill, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
                  <AppText variant="caption" style={{ color: palette.primary }}>
                    {HOLIDAY_CATEGORY_LABELS[holiday.category]}
                  </AppText>
                </View>
                {holiday.publicHoliday ? (
                  <View style={[styles.tagPill, { backgroundColor: palette.successSoft, borderColor: palette.success }]}>
                    <AppText variant="caption" style={{ color: palette.success }}>
                      Nghỉ lễ chính thức
                    </AppText>
                  </View>
                ) : null}
              </View>
            </Card>

            {/* Description */}
            <Card style={styles.descCard}>
              <AppText style={[styles.sectionLabel, { color: palette.primary }]}>Ý NGHĨA & PHONG TỤC</AppText>
              <AppText style={styles.descText}>{holiday.description}</AppText>
            </Card>

            {/* Quick Actions */}
            <View style={styles.actionsWrap}>
              {holiday.ritualId ? (
                <Button
                  label="Xem Văn khấn & Lễ vật"
                  variant="primary"
                  onPress={() => {
                    playSound('tap');
                    navigation.navigate('RitualDetail', { ritualId: holiday.ritualId! });
                  }}
                />
              ) : null}
              {effectiveSolarDate ? (
                <Button
                  label="Tạo nhắc nhở gia đình vào ngày này"
                  variant={holiday.ritualId ? 'secondary' : 'primary'}
                  onPress={() => {
                    playSound('tap');
                    navigation.navigate('CreateEvent', {
                      date: effectiveSolarDate,
                      title: holiday.title,
                      type: 'HOLIDAY',
                    });
                  }}
                />
              ) : null}
            </View>
          </View>
        ) : (
          <View style={styles.timelineWrap}>
            {holiday.timeline.map((step, idx) => (
              <View key={idx} style={styles.timelineItem}>
                <View style={styles.timelineRail}>
                  <View style={[styles.timelineDot, { backgroundColor: palette.primary }]} />
                  {idx < holiday.timeline.length - 1 ? (
                    <View style={[styles.timelineLine, { backgroundColor: palette.borderStrong }]} />
                  ) : null}
                </View>
                <Card style={{ ...styles.timelineCard, borderColor: palette.border }}>
                  <AppText style={[styles.eraText, { color: palette.primary }]}>{step.era}</AppText>
                  <AppText variant="title">{step.title}</AppText>
                  <AppText variant="caption" color={palette.textSecondary} style={styles.timelineDetail}>
                    {step.detail}
                  </AppText>
                </Card>
              </View>
            ))}

            {holiday.ritualId ? (
              <Pressable
                onPress={() => {
                  playSound('tap');
                  navigation.navigate('RitualDetail', { ritualId: holiday.ritualId! });
                }}
                style={[styles.ritualLinkCard, { backgroundColor: palette.primarySoft, borderColor: palette.borderStrong }]}
              >
                <BookOpenText color={palette.primary} size={18} />
                <AppText variant="title" style={{ ...styles.flex, color: palette.primary }}>
                  Mở bài Văn khấn & Mâm lễ tương ứng
                </AppText>
                <CalendarPlus color={palette.primary} size={16} />
              </Pressable>
            ) : null}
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
  topSpacer: { width: 38 },
  tabRow: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabBtnActive: { borderBottomWidth: 2 },
  flex: { flex: 1 },
  tabText: { fontFamily: fonts.sansSemiBold, fontSize: 13 },
  scroll: { padding: spacing.md, paddingBottom: 48 },
  sectionGap: { gap: spacing.md },
  galleryWrap: { gap: spacing.xs },
  heroImgBox: {
    height: 210,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  heroImg: { width: '100%', height: '100%' },
  imgFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, padding: spacing.md },
  captionOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: 'rgba(18, 8, 11, 0.72)' },
  captionText: { color: '#FAF2E8', fontFamily: fonts.sansMedium, fontSize: 13 },
  thumbRow: { gap: spacing.xs, paddingTop: 4 },
  thumbBox: { width: 68, height: 50, borderRadius: radius.sm, overflow: 'hidden' },
  thumbBoxActive: { borderWidth: 2 },
  thumbBoxIdle: { borderWidth: 1 },
  thumbImg: { width: '100%', height: '100%' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconCircle: { width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  dateInfo: { flex: 1, gap: 2 },
  countdownPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, borderWidth: 1 },
  countdownText: { fontFamily: fonts.sansSemiBold, fontSize: 12 },
  metaTags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },
  tagPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1 },
  descCard: { gap: spacing.xs },
  sectionLabel: { fontFamily: fonts.sansSemiBold, fontSize: 11, letterSpacing: 1.1 },
  descText: { fontSize: 14, lineHeight: 22 },
  actionsWrap: { gap: spacing.sm },
  timelineWrap: { gap: spacing.sm },
  timelineItem: { flexDirection: 'row', gap: spacing.sm },
  timelineRail: { width: 18, alignItems: 'center', paddingTop: 14 },
  timelineDot: { width: 10, height: 10, borderRadius: 5 },
  timelineLine: { width: 2, flex: 1, marginTop: 4 },
  timelineCard: { flex: 1, gap: 4 },
  eraText: { fontFamily: fonts.sansSemiBold, fontSize: 12 },
  timelineDetail: { lineHeight: 19 },
  ritualLinkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: spacing.sm,
  },
});
