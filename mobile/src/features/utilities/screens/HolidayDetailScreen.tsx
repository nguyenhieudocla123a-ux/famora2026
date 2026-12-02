import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, BellPlus, CalendarDays, ChevronRight, Plus, Sparkles } from 'lucide-react-native';
import { AppText, Button, Card, EmptyState } from '../../../shared/ui';
import { PressScale } from '../../../shared/ui/soft/PressScale';
import { SkyBackground } from '../../../shared/ui/soft/SkyBackground';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import { formatDayMonth, formatLongDate, todayVn } from '../../../shared/utils/date';
import type { RootScreenProps } from '../../../app/navigation/types';
import {
  findHolidayInfo,
  getHolidayTimelineYears,
  HOLIDAY_CATEGORY_LABELS,
  holidayImageSource,
  resolveHolidayTiming,
} from '../data/holidaysCatalog';

export function HolidayDetailScreen({ navigation, route }: RootScreenProps<'HolidayDetail'>) {
  const { palette } = usePreferences();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { holidayKey, solarDate, lunarLabel, daysAway } = route.params;
  const [yearCount, setYearCount] = useState(5);
  const holiday = useMemo(() => findHolidayInfo(holidayKey), [holidayKey]);
  const timing = useMemo(() => (holiday ? resolveHolidayTiming(holiday, todayVn()) : undefined), [holiday]);
  const yearTimeline = useMemo(
    () => (holiday ? getHolidayTimelineYears(holiday, todayVn(), yearCount) : []),
    [holiday, yearCount],
  );
  const canLoadMoreYears = yearCount < 35 && (yearTimeline[yearTimeline.length - 1]?.year ?? 0) < 2099;
  const effectiveSolarDate = solarDate ?? timing?.nextDate;
  const effectiveDaysAway = typeof daysAway === 'number' ? daysAway : timing?.daysUntilNext;

  const [selectedImg, setSelectedImg] = useState(0);
  const [imgFailed, setImgFailed] = useState<Record<number, boolean>>({});
  const slideWidth = Math.max(260, width - spacing.md * 2 - insets.left - insets.right);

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
          {holiday.title}
        </AppText>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingLeft: spacing.md + insets.left,
            paddingRight: spacing.md + insets.right,
            paddingBottom: 48 + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Swipeable Full-width Editorial Carousel */}
        <View style={styles.galleryWrap}>
          <View style={[styles.carouselFrame, { borderColor: palette.borderStrong, backgroundColor: palette.surface }]}>
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={e => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / slideWidth);
                setSelectedImg(Math.max(0, Math.min(idx, holiday.images.length - 1)));
              }}
            >
              {holiday.images.map((img, idx) => (
                <View key={`${img.caption}-${idx}`} style={[styles.slideBox, { width: slideWidth }]}>
                  {imgFailed[idx] ? (
                    <View style={styles.imgFallback}>
                      <Sparkles color={palette.primary} size={32} />
                      <AppText variant="caption" color={palette.textSecondary}>
                        {img.caption}
                      </AppText>
                    </View>
                  ) : (
                    <Image
                      source={holidayImageSource(img)}
                      style={styles.heroImg}
                      resizeMode="cover"
                      onError={() => setImgFailed(prev => ({ ...prev, [idx]: true }))}
                    />
                  )}
                </View>
              ))}
            </ScrollView>

            <View style={styles.counterPill}>
              <AppText style={styles.counterText}>
                {selectedImg + 1}/{holiday.images.length}
              </AppText>
            </View>

            {activeImg ? (
              <View style={styles.captionOverlay}>
                <AppText style={styles.captionText} numberOfLines={2}>
                  {activeImg.caption}
                </AppText>
              </View>
            ) : null}
          </View>

          <View style={styles.carouselMetaRow}>
            <AppText variant="caption" color={palette.textSecondary} style={styles.flex} numberOfLines={1}>
              {activeImg ? `Ảnh: ${activeImg.credit}` : ''}
            </AppText>
            <View style={styles.dotsRow}>
              {holiday.images.map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.dot,
                    { backgroundColor: idx === selectedImg ? palette.primary : palette.borderStrong },
                  ]}
                />
              ))}
            </View>
          </View>
        </View>

        {/* Date & Countdown Card */}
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

        {/* Editorial Story */}
        <Card style={styles.descCard}>
          <AppText style={[styles.sectionLabel, { color: palette.primary }]}>Ý NGHĨA & PHONG TỤC</AppText>
          <AppText style={styles.descText}>{holiday.description}</AppText>
        </Card>

        {/* Cultural & Historical Milestones Stepper */}
        {holiday.timeline.length > 0 ? (
          <Card style={styles.stepperCard}>
            <AppText style={[styles.sectionLabel, { color: palette.primary }]}>DẤU MỐC & NGHI THỨC</AppText>
            <View style={styles.stepperList}>
              {holiday.timeline.map((step, idx) => {
                const isLast = idx === holiday.timeline.length - 1;
                return (
                  <View key={`${step.era}-${idx}`} style={styles.stepRow}>
                    <View style={styles.stepRail}>
                      <View
                        style={[
                          styles.stepOuterDot,
                          {
                            backgroundColor: idx === 0 ? palette.primarySoft : palette.surfaceSunken,
                            borderColor: idx === 0 ? palette.primary : palette.borderStrong,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.stepInnerDot,
                            { backgroundColor: idx === 0 ? palette.primary : palette.goldText },
                          ]}
                        />
                      </View>
                      {!isLast ? (
                        <View style={[styles.stepLine, { backgroundColor: palette.borderStrong }]} />
                      ) : null}
                    </View>

                    <View style={[styles.stepBody, !isLast && styles.stepBodySpaced]}>
                      <View
                        style={[
                          styles.eraPill,
                          { backgroundColor: palette.goldSoft, borderColor: palette.border },
                        ]}
                      >
                        <AppText style={[styles.eraText, { color: palette.goldText }]}>{step.era}</AppText>
                      </View>
                      <AppText variant="bodyStrong">{step.title}</AppText>
                      <AppText variant="caption" color={palette.textSecondary} style={styles.stepDetail}>
                        {step.detail}
                      </AppText>
                    </View>
                  </View>
                );
              })}
            </View>
          </Card>
        ) : null}

        {/* Interactive Upcoming Years Strip */}
        {yearTimeline.length > 0 ? (
          <View style={styles.ribbonSection}>
            <View style={styles.ribbonHeader}>
              <View style={styles.ribbonTitleWrap}>
                <AppText style={[styles.sectionLabel, { color: palette.primary }]}>
                  LỊCH RƠI CÁC NĂM ({yearTimeline[0].year} – {yearTimeline[yearTimeline.length - 1].year})
                </AppText>
                <AppText variant="caption" color={palette.textSecondary}>
                  Chạm vào năm bất kỳ để đặt nhắc cố định ngày
                </AppText>
              </View>
              {canLoadMoreYears ? (
                <Pressable
                  onPress={() => {
                    playSound('tap');
                    setYearCount(c => Math.min(35, c + 5));
                  }}
                  style={[styles.moreYearsBtn, { backgroundColor: palette.primarySoft, borderColor: palette.borderStrong }]}
                  accessibilityRole="button"
                  accessibilityLabel="Xem thêm 5 năm tiếp theo"
                >
                  <Plus size={12} color={palette.primary} />
                  <AppText style={[styles.moreYearsBtnText, { color: palette.primary }]}>Thêm 5 năm</AppText>
                </Pressable>
              ) : null}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ribbonScroll}>
              {yearTimeline.map((occ, idx) => {
                const isNearest = idx === 0;
                const badge =
                  occ.daysDiff === 0
                    ? 'Hôm nay'
                    : occ.daysDiff === 1
                      ? 'Ngày mai'
                      : `Còn ${occ.daysDiff} ngày`;
                return (
                  <PressScale
                    key={occ.year}
                    onPress={() => {
                      navigation.navigate('CreateEvent', {
                        date: occ.solarDate,
                        title: `${holiday.key} ${occ.year}`,
                        type: 'HOLIDAY',
                        lockDate: true,
                      });
                    }}
                  >
                    <View
                      style={[
                        styles.yearCard,
                        {
                          backgroundColor: palette.surface,
                          borderColor: isNearest ? palette.primary : palette.borderStrong,
                        },
                      ]}
                    >
                      <View style={styles.yearTopRow}>
                        <AppText style={[styles.yearTitle, { color: isNearest ? palette.primary : palette.text }]}>
                          {occ.year}
                        </AppText>
                        {occ.isWeekend ? (
                          <View style={[styles.weekendBadge, { backgroundColor: palette.goldSoft }]}>
                            <AppText style={[styles.weekendText, { color: palette.goldText }]}>Cuối tuần</AppText>
                          </View>
                        ) : isNearest ? (
                          <View style={[styles.weekendBadge, { backgroundColor: palette.primarySoft }]}>
                            <AppText style={[styles.weekendText, { color: palette.primary }]}>Gần nhất</AppText>
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.yearMidGroup}>
                        <AppText variant="bodyStrong" numberOfLines={1}>
                          {occ.weekday}
                        </AppText>
                        <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                          {formatDayMonth(occ.solarDate)}/{occ.year}
                          {occ.lunarYearLabel ? ` · ${occ.lunarYearLabel}` : ''}
                        </AppText>
                      </View>

                      <View style={[styles.yearFootRow, { borderTopColor: palette.border }]}>
                        <AppText style={[styles.yearCountdown, { color: isNearest ? palette.primary : palette.textSecondary }]}>
                          {badge}
                        </AppText>
                        <View style={[styles.remindChip, { backgroundColor: palette.primarySoft }]}>
                          <BellPlus size={11} color={palette.primary} />
                          <AppText style={[styles.remindChipText, { color: palette.primary }]}>Nhắc</AppText>
                        </View>
                      </View>
                    </View>
                  </PressScale>
                );
              })}
              {canLoadMoreYears ? (
                <PressScale
                  onPress={() => {
                    setYearCount(c => Math.min(35, c + 5));
                  }}
                >
                  <View
                    style={[
                      styles.loadMoreCard,
                      { backgroundColor: palette.surfaceSunken, borderColor: palette.borderStrong },
                    ]}
                  >
                    <View style={[styles.loadMoreIconCircle, { backgroundColor: palette.primarySoft }]}>
                      <ChevronRight size={18} color={palette.primary} />
                    </View>
                    <AppText variant="bodyStrong" color={palette.primary}>
                      Xem thêm năm
                    </AppText>
                    <AppText variant="caption" color={palette.textSecondary}>
                      Mở tiếp +5 năm sau {yearTimeline[yearTimeline.length - 1].year}
                    </AppText>
                  </View>
                </PressScale>
              ) : null}
            </ScrollView>
          </View>
        ) : null}

        {/* Quick Actions */}
        <View style={styles.actionsWrap}>
          {holiday.ritualId ? (
            <Button
              label="Xem Văn khấn & Lễ vật"
              variant="primary"
              onPress={() => {
                navigation.navigate('RitualDetail', { ritualId: holiday.ritualId! });
              }}
            />
          ) : null}
          {effectiveSolarDate ? (
            <Button
              label="Tạo nhắc nhở vào ngày này"
              variant={holiday.ritualId ? 'secondary' : 'primary'}
              onPress={() => {
                navigation.navigate('CreateEvent', {
                  date: effectiveSolarDate,
                  title: holiday.title,
                  type: 'HOLIDAY',
                  lockDate: true,
                });
              }}
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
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
  scroll: { paddingTop: spacing.md, gap: spacing.md },
  galleryWrap: { gap: spacing.xs },
  carouselFrame: {
    height: 225,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  slideBox: { height: 225 },
  heroImg: { width: '100%', height: '100%' },
  imgFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, padding: spacing.md },
  counterPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(18, 8, 11, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  counterText: { color: '#FAF2E8', fontFamily: fonts.sansSemiBold, fontSize: 11 },
  captionOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(18, 8, 11, 0.72)',
  },
  captionText: { color: '#FAF2E8', fontFamily: fonts.sansMedium, fontSize: 13 },
  carouselMetaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dotsRow: { flexDirection: 'row', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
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
  stepperCard: { gap: spacing.sm },
  stepperList: { marginTop: 2 },
  stepRow: { flexDirection: 'row', gap: spacing.sm },
  stepRail: { width: 22, alignItems: 'center' },
  stepOuterDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepInnerDot: { width: 7, height: 7, borderRadius: 3.5 },
  stepLine: { width: 1.5, flex: 1, marginVertical: 4 },
  stepBody: { flex: 1, gap: 3 },
  stepBodySpaced: { paddingBottom: spacing.md },
  eraPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginBottom: 1,
  },
  eraText: { fontFamily: fonts.sansSemiBold, fontSize: 11 },
  stepDetail: { lineHeight: 19 },
  ribbonSection: { gap: spacing.xs },
  ribbonHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  ribbonTitleWrap: { flex: 1, gap: 2 },
  moreYearsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  moreYearsBtnText: { fontFamily: fonts.sansSemiBold, fontSize: 11 },
  ribbonScroll: { gap: spacing.sm, paddingVertical: 2 },
  yearCard: {
    width: 168,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1.2,
    gap: spacing.xs + 2,
  },
  yearTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  yearTitle: { fontFamily: fonts.display, fontSize: 20, lineHeight: 24 },
  weekendBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  weekendText: { fontFamily: fonts.sansSemiBold, fontSize: 10 },
  yearMidGroup: { gap: 2 },
  yearFootRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs + 2,
    marginTop: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  yearCountdown: { fontFamily: fonts.sansMedium, fontSize: 11 },
  remindChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  remindChipText: { fontFamily: fonts.sansSemiBold, fontSize: 10 },
  loadMoreCard: {
    width: 152,
    minHeight: 132,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    justifyContent: 'center',
    gap: 4,
  },
  loadMoreIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  actionsWrap: { gap: spacing.sm, marginTop: spacing.xs },
});
