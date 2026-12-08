import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { BookOpen, Bug, CalendarDays, MessageSquare, MessageSquareWarning, Sparkles, Users } from 'lucide-react-native';
import { AppText, Card } from '../../../shared/ui';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import type { FeedbackCategory } from '../../profile/api/profileApi';
import type { DailyActivityPoint, FeedbackStatus } from '../api/adminApi';

type MetricKey = 'signups' | 'feedback' | 'events';

interface TrendProps {
  points: DailyActivityPoint[];
}

function shortDay(iso: string) {
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) {
    return iso;
  }
  return `${parts[2]}/${parts[1]}`;
}

function buildSmoothCurve(coords: Array<{ x: number; y: number }>) {
  if (coords.length === 0) {
    return '';
  }
  if (coords.length === 1) {
    return `M ${coords[0].x} ${coords[0].y}`;
  }
  const parts = [`M ${coords[0].x} ${coords[0].y}`];
  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const midX = (p0.x + p1.x) / 2;
    parts.push(`C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`);
  }
  return parts.join(' ');
}

/**
 * Smooth Monotone Spline Area Chart with metric selector pills (Signups / Feedback / Events),
 * gradient wash, crosshair guide, and per-day interactive node inspection.
 */
export function ActivityTrendChart({ points }: TrendProps) {
  const { palette, themeMode, t } = usePreferences();
  const { width: screenW } = useWindowDimensions();
  const [metric, setMetric] = useState<MetricKey>('signups');
  const [selectedIdx, setSelectedIdx] = useState<number>(Math.max(0, points.length - 1));

  // Distinct high-contrast colors that never collide across any of the 4 themes
  const skyColor = themeMode === 'dark' ? '#38BDF8' : '#0284C7';
  const emeraldColor = palette.success;
  const primaryColor = palette.primary;

  const seriesMeta = useMemo(
    () => [
      {
        key: 'signups' as const,
        label: t('adminChartSignups'),
        color: primaryColor,
        softBg: palette.primarySoft,
        Icon: Users,
        total: points.reduce((s, p) => s + p.signups, 0),
      },
      {
        key: 'feedback' as const,
        label: t('adminChartFeedback'),
        color: skyColor,
        softBg: themeMode === 'dark' ? 'rgba(56, 189, 248, 0.15)' : 'rgba(2, 132, 199, 0.11)',
        Icon: MessageSquareWarning,
        total: points.reduce((s, p) => s + p.feedback, 0),
      },
      {
        key: 'events' as const,
        label: t('adminChartEvents'),
        color: emeraldColor,
        softBg: palette.successSoft,
        Icon: CalendarDays,
        total: points.reduce((s, p) => s + p.events, 0),
      },
    ],
    [points, t, primaryColor, skyColor, emeraldColor, palette.primarySoft, palette.successSoft, themeMode],
  );

  const activeMeta = seriesMeta.find(m => m.key === metric) ?? seriesMeta[0];
  const safeIdx = Math.min(Math.max(0, selectedIdx), Math.max(0, points.length - 1));
  const activePoint = points[safeIdx];

  const values = points.map(p => p[metric]);
  const maxVal = Math.max(4, ...values);
  const topTick = Math.ceil(maxVal / 2) * 2;
  const midTick = topTick / 2;

  const chartW = Math.max(220, screenW - spacing.screen * 2 - spacing.lg * 2 - 30);
  const chartH = 148;
  const padTop = 16;
  const padBottom = 14;
  const padSide = 14;
  const plotW = Math.max(120, chartW - padSide * 2);
  const plotH = chartH - padTop - padBottom;
  const baseY = padTop + plotH;

  const coords = points.map((pt, idx) => {
    const x = points.length > 1 ? padSide + (idx / (points.length - 1)) * plotW : chartW / 2;
    const val = pt[metric];
    const y = baseY - (val / topTick) * plotH;
    return { x, y, val, date: pt.date };
  });

  const linePath = buildSmoothCurve(coords);
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${baseY} L ${coords[0].x} ${baseY} Z`
      : '';

  const selNode = coords[safeIdx];

  return (
    <Card style={styles.card}>
      {/* Interactive Metric Selector Tabs */}
      <View style={styles.metricTabsRow}>
        {seriesMeta.map(m => {
          const selected = m.key === metric;
          return (
            <Pressable
              key={m.key}
              onPress={() => {
                playSound('tap', 0.55);
                setMetric(m.key);
              }}
              style={({ pressed }) => [
                styles.metricTab,
                {
                  backgroundColor: selected ? m.softBg : palette.surfaceSunken,
                  borderColor: selected ? m.color : palette.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.metricTabHead}>
                <View style={[styles.metricDot, { backgroundColor: m.color }]} />
                <AppText
                  variant="caption"
                  color={selected ? m.color : palette.textSecondary}
                  numberOfLines={1}
                  style={styles.flexShrink}
                >
                  {m.label}
                </AppText>
              </View>
              <AppText style={[styles.metricTotal, { color: selected ? m.color : palette.text }]}>
                {m.total}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {/* Active Day Inspection Bar */}
      {activePoint && (
        <View style={[styles.inspectorBar, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
          <View style={[styles.dateChip, { backgroundColor: activeMeta.softBg }]}>
            <AppText variant="caption" color={activeMeta.color} style={styles.semiBold}>
              {shortDay(activePoint.date)}
            </AppText>
          </View>
          <View style={styles.inspectorValues}>
            <View style={styles.inspectorItem}>
              <View style={[styles.miniDot, { backgroundColor: primaryColor }]} />
              <AppText variant="caption" color={palette.textSecondary}>
                {t('adminChartSignups')}:{' '}
                <AppText variant="caption" color={palette.text} style={styles.semiBold}>
                  {activePoint.signups}
                </AppText>
              </AppText>
            </View>
            <View style={styles.inspectorItem}>
              <View style={[styles.miniDot, { backgroundColor: skyColor }]} />
              <AppText variant="caption" color={palette.textSecondary}>
                {t('adminChartFeedback')}:{' '}
                <AppText variant="caption" color={palette.text} style={styles.semiBold}>
                  {activePoint.feedback}
                </AppText>
              </AppText>
            </View>
            <View style={styles.inspectorItem}>
              <View style={[styles.miniDot, { backgroundColor: emeraldColor }]} />
              <AppText variant="caption" color={palette.textSecondary}>
                {t('adminChartEvents')}:{' '}
                <AppText variant="caption" color={palette.text} style={styles.semiBold}>
                  {activePoint.events}
                </AppText>
              </AppText>
            </View>
          </View>
        </View>
      )}

      {/* Smooth Spline Area Plot */}
      <View style={styles.plotRow}>
        <View style={[styles.yAxis, { height: chartH, paddingTop: padTop - 6, paddingBottom: padBottom - 4 }]}>
          <AppText style={[styles.axisText, { color: palette.textSecondary }]}>{topTick}</AppText>
          <AppText style={[styles.axisText, { color: palette.textSecondary }]}>{midTick}</AppText>
          <AppText style={[styles.axisText, { color: palette.textSecondary }]}>0</AppText>
        </View>

        <View style={styles.svgCol}>
          <Svg width={chartW} height={chartH}>
            <Defs>
              <LinearGradient id="trendAreaFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={activeMeta.color} stopOpacity={themeMode === 'dark' ? '0.42' : '0.28'} />
                <Stop offset="100%" stopColor={activeMeta.color} stopOpacity="0.01" />
              </LinearGradient>
            </Defs>

            {/* Horizontal reference gridlines */}
            {[0, 0.5, 1].map(ratio => {
              const y = padTop + plotH * ratio;
              return (
                <Line
                  key={String(ratio)}
                  x1={0}
                  y1={y}
                  x2={chartW}
                  y2={y}
                  stroke={palette.border}
                  strokeWidth={1}
                  strokeDasharray={ratio < 1 ? '4,4' : undefined}
                />
              );
            })}

            {/* Vertical crosshair on selected day */}
            {selNode && (
              <Line
                x1={selNode.x}
                y1={padTop}
                x2={selNode.x}
                y2={baseY}
                stroke={activeMeta.color}
                strokeWidth={1.2}
                strokeDasharray="3,3"
                opacity={0.65}
              />
            )}

            {/* Lush gradient area fill */}
            {areaPath !== '' && <Path d={areaPath} fill="url(#trendAreaFill)" />}

            {/* Smooth cubic spline stroke */}
            {linePath !== '' && (
              <Path
                d={linePath}
                stroke={activeMeta.color}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            )}

            {/* Data nodes */}
            {coords.map((pt, idx) => {
              const isSelected = idx === safeIdx;
              return (
                <G key={pt.date}>
                  {isSelected && (
                    <Circle cx={pt.x} cy={pt.y} r={10} fill={activeMeta.color} opacity={0.24} />
                  )}
                  <Circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 5 : 3.4}
                    fill={isSelected ? palette.surface : activeMeta.color}
                    stroke={activeMeta.color}
                    strokeWidth={isSelected ? 2.8 : 1.5}
                  />
                </G>
              );
            })}
          </Svg>

          {/* Interactive X-axis day hit columns */}
          <View style={[styles.xLabelsRow, { width: chartW }]}>
            {points.map((pt, idx) => {
              const isSelected = idx === safeIdx;
              return (
                <Pressable
                  key={pt.date}
                  onPress={() => {
                    playSound('tap', 0.45);
                    setSelectedIdx(idx);
                  }}
                  hitSlop={8}
                  style={styles.xLabelCell}
                >
                  <View
                    style={[
                      styles.xLabelPill,
                      isSelected && { backgroundColor: activeMeta.softBg },
                    ]}
                  >
                    <AppText
                      style={[
                        styles.xLabelText,
                        {
                          color: isSelected ? activeMeta.color : palette.textSecondary,
                          fontFamily: isSelected ? fonts.sansSemiBold : fonts.sans,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {shortDay(pt.date)}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Card>
  );
}

interface DonutProps {
  counts: Record<FeedbackStatus, number>;
  onSelectStatus?: (status: FeedbackStatus) => void;
}

/**
 * Multi-segment SVG Donut Chart for Feedback Triage Status with distinct colors and interactive legend tiles.
 */
export function FeedbackDonutChart({ counts, onSelectStatus }: DonutProps) {
  const { palette, themeMode, t } = usePreferences();
  const total = counts.NEW + counts.IN_PROGRESS + counts.RESOLVED + counts.DISMISSED;
  const handled = counts.RESOLVED + counts.DISMISSED;
  const rate = total > 0 ? Math.round((handled / total) * 100) : 100;
  const skyColor = themeMode === 'dark' ? '#38BDF8' : '#0284C7';

  const size = 122;
  const strokeW = 14;
  const r = (size - strokeW) / 2;
  const c = 2 * Math.PI * r;

  const segments: Array<{ key: FeedbackStatus; label: string; count: number; color: string }> = [
    { key: 'NEW', label: t('adminStatusNew'), count: counts.NEW, color: palette.primary },
    { key: 'IN_PROGRESS', label: t('adminStatusInProgress'), count: counts.IN_PROGRESS, color: skyColor },
    { key: 'RESOLVED', label: t('adminStatusResolved'), count: counts.RESOLVED, color: palette.success },
    { key: 'DISMISSED', label: t('adminStatusDismissed'), count: counts.DISMISSED, color: palette.borderStrong },
  ];

  let cumulative = 0;

  return (
    <Card style={styles.card}>
      <View style={styles.donutWrap}>
        <View style={styles.donutBox}>
          <Svg width={size} height={size}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={palette.surfaceSunken}
              strokeWidth={strokeW}
              fill="none"
            />
            <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
              {total > 0 ? (
                segments.map(seg => {
                  if (seg.count <= 0) {
                    return null;
                  }
                  const fraction = seg.count / total;
                  const segLen = Math.max(3, fraction * c);
                  const offset = -cumulative * c;
                  cumulative += fraction;
                  return (
                    <Circle
                      key={seg.key}
                      cx={size / 2}
                      cy={size / 2}
                      r={r}
                      stroke={seg.color}
                      strokeWidth={strokeW}
                      strokeDasharray={`${segLen} ${c}`}
                      strokeDashoffset={offset}
                      fill="none"
                    />
                  );
                })
              ) : (
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={palette.success}
                  strokeWidth={strokeW}
                  fill="none"
                  opacity={0.45}
                />
              )}
            </G>
          </Svg>
          <View style={styles.donutCenter} pointerEvents="none">
            <AppText style={[styles.donutPct, { color: palette.text }]}>{rate}%</AppText>
            <AppText style={[styles.donutSub, { color: palette.textSecondary }]} numberOfLines={1}>
              {t('adminChartResolvedRate')}
            </AppText>
          </View>
        </View>

        <View style={styles.donutLegend}>
          {segments.map(seg => {
            const pct = total > 0 ? Math.round((seg.count / total) * 100) : 0;
            return (
              <Pressable
                key={seg.key}
                disabled={!onSelectStatus}
                onPress={() => {
                  playSound('tap', 0.5);
                  onSelectStatus?.(seg.key);
                }}
                style={({ pressed }) => [
                  styles.donutTile,
                  { backgroundColor: palette.surfaceSunken, borderColor: palette.border },
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.donutRowLeft}>
                  <View style={[styles.legendDotLarge, { backgroundColor: seg.color }]} />
                  <AppText variant="caption" color={palette.text} numberOfLines={1} style={styles.flexShrink}>
                    {seg.label}
                  </AppText>
                </View>
                <AppText variant="bodyStrong" color={palette.text}>
                  {seg.count}{' '}
                  <AppText variant="caption" color={palette.textSecondary}>
                    ({pct}%)
                  </AppText>
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Card>
  );
}

interface CategoryProps {
  byCategory: Record<FeedbackCategory, number>;
}

/**
 * Horizontal proportional bar chart showing feedback volume across the 4 categories.
 */
export function CategoryBreakdownChart({ byCategory }: CategoryProps) {
  const { palette, themeMode, t } = usePreferences();
  const skyColor = themeMode === 'dark' ? '#38BDF8' : '#0284C7';
  const isDark = themeMode === 'dark';
  const rows: Array<{
    key: FeedbackCategory;
    label: string;
    count: number;
    color: string;
    softBg: string;
    borderTint: string;
    Icon: typeof Bug;
  }> = [
    {
      key: 'BUG',
      label: t('feedbackCatBug'),
      count: byCategory.BUG,
      color: palette.danger,
      softBg: isDark ? 'rgba(251, 113, 133, 0.12)' : palette.dangerSoft,
      borderTint: isDark ? 'rgba(251, 113, 133, 0.34)' : palette.border,
      Icon: Bug,
    },
    {
      key: 'FEATURE',
      label: t('feedbackCatFeature'),
      count: byCategory.FEATURE,
      color: palette.primary,
      softBg: isDark ? 'rgba(192, 125, 255, 0.12)' : palette.primarySoft,
      borderTint: isDark ? 'rgba(192, 125, 255, 0.34)' : palette.border,
      Icon: Sparkles,
    },
    {
      key: 'CONTENT',
      label: t('feedbackCatContent'),
      count: byCategory.CONTENT,
      color: skyColor,
      softBg: isDark ? 'rgba(56, 189, 248, 0.11)' : 'rgba(2, 132, 199, 0.11)',
      borderTint: isDark ? 'rgba(56, 189, 248, 0.32)' : palette.border,
      Icon: BookOpen,
    },
    {
      key: 'OTHER',
      label: t('feedbackCatOther'),
      count: byCategory.OTHER,
      color: palette.success,
      softBg: isDark ? 'rgba(74, 222, 128, 0.11)' : palette.successSoft,
      borderTint: isDark ? 'rgba(74, 222, 128, 0.32)' : palette.border,
      Icon: MessageSquare,
    },
  ];

  const rawSum = rows.reduce((acc, r) => acc + r.count, 0);
  const total = Math.max(1, rawSum);

  return (
    <Card style={styles.card}>
      {rows.map(row => {
        const pct = rawSum > 0 ? Math.round((row.count / total) * 100) : 0;
        const widthPct = rawSum > 0 ? Math.max(row.count > 0 ? 7 : 0, pct) : 0;
        return (
          <View
            key={row.key}
            style={[
              styles.catGlassRow,
              { backgroundColor: row.softBg, borderColor: row.borderTint },
            ]}
          >
            <View style={styles.catTop}>
              <View style={styles.catLabelWrap}>
                <View style={[styles.catIconTile, { backgroundColor: palette.surfaceSunken }]}>
                  <row.Icon size={15} color={row.color} />
                </View>
                <AppText variant="bodyStrong" numberOfLines={1} style={styles.flexShrink}>
                  {row.label}
                </AppText>
              </View>
              <AppText variant="bodyStrong" color={palette.text}>
                {row.count}{' '}
                <AppText variant="caption" color={palette.textSecondary}>
                  ({pct}%)
                </AppText>
              </AppText>
            </View>
            {widthPct > 0 && (
              <View style={[styles.barTrack, { backgroundColor: palette.surfaceSunken }]}>
                <View style={[styles.barFill, { width: `${widthPct}%`, backgroundColor: row.color }]} />
              </View>
            )}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  flexShrink: { flexShrink: 1 },
  semiBold: { fontFamily: fonts.sansSemiBold },
  metricTabsRow: { flexDirection: 'row', gap: spacing.xs + 2 },
  metricTab: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 3,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 2,
  },
  metricTabHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metricDot: { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
  metricTotal: { fontFamily: fonts.display, fontSize: 20, lineHeight: 24 },
  inspectorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  dateChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  inspectorValues: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm + 2 },
  inspectorItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  miniDot: { width: 6, height: 6, borderRadius: 3 },
  plotRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  yAxis: { width: 22, justifyContent: 'space-between', alignItems: 'flex-end' },
  axisText: { fontFamily: fonts.sans, fontSize: 10, lineHeight: 13 },
  svgCol: { flex: 1, alignItems: 'center' },
  xLabelsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  xLabelCell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  xLabelPill: { paddingHorizontal: 5, paddingVertical: 2, borderRadius: radius.pill },
  xLabelText: { fontSize: 10, lineHeight: 14 },
  donutWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  donutBox: { width: 122, height: 122, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  donutCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  donutPct: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26 },
  donutSub: { fontFamily: fonts.sansMedium, fontSize: 10, lineHeight: 13 },
  donutLegend: { flex: 1, minWidth: 0, gap: 6 },
  donutTile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  donutRowLeft: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDotLarge: { width: 9, height: 9, borderRadius: 5, flexShrink: 0 },
  pressed: { opacity: 0.75 },
  catGlassRow: {
    gap: 8,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  catTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  catLabelWrap: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  catIconTile: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  barTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
});
