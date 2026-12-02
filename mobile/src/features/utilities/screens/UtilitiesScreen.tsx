import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BookOpenText,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Compass,
  Droplets,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  Wind,
  X,
} from 'lucide-react-native';
import { AppText, Card, Divider } from '../../../shared/ui';
import { SkyBackground } from '../../../shared/ui/soft/SkyBackground';
import { PressScale } from '../../../shared/ui/soft/PressScale';
import { fonts, radius, spacing, usePreferences } from '../../../shared/theme';
import { playSound } from '../../../shared/sound/soundEngine';
import { formatLongDate, parseIso, todayVn } from '../../../shared/utils/date';
import { auspiciousHours, canChiDay, canChiMonth, canChiYear } from '../../../shared/utils/canChi';
import { formatLunar, lunarMonthName } from '../../../shared/utils/lunarFormat';
import { useGetMonthQuery } from '../../calendar/api/calendarApi';
import type { TabScreenProps } from '../../../app/navigation/types';
import {
  fetchCityWeather,
  getMyLocationWeather,
  searchWeatherCities,
  VN_CITIES,
  type WeatherCity,
  type WeatherKind,
  type WeatherSummary,
} from '../api/weatherApi';
import {
  RITUAL_CATEGORY_LABELS,
  RITUALS_CATALOG,
  type RitualCategory,
  type RitualGuide,
} from '../data/ritualsCatalog';
import { ZODIAC_ICONS } from '../data/zodiacIcons';

type UtilityTab = 'WEATHER' | 'RITUALS';

function WeatherGlyph({ kind, color, size = 22 }: { kind: WeatherKind; color: string; size?: number }) {
  switch (kind) {
    case 'CLEAR':
      return <Sun color={color} size={size} strokeWidth={2} />;
    case 'PARTLY_CLOUDY':
      return <CloudSun color={color} size={size} strokeWidth={2} />;
    case 'FOG':
      return <CloudFog color={color} size={size} strokeWidth={2} />;
    case 'RAIN':
      return <CloudRain color={color} size={size} strokeWidth={2} />;
    case 'STORM':
      return <CloudLightning color={color} size={size} strokeWidth={2} />;
    default:
      return <Cloud color={color} size={size} strokeWidth={2} />;
  }
}

const RITUAL_CATEGORY_ORDER: RitualCategory[] = ['COMMON', 'TET', 'FORTUNE', 'HOME_FAMILY'];

function currentZodiacIndexVn(): number {
  const hour = new Date(Date.now() + 7 * 3600 * 1000).getUTCHours();
  return Math.floor(((hour + 1) % 24) / 2);
}

function AnimatedTempBar({
  temp,
  hourLabel,
  targetHeight,
  index,
  epoch,
  barColor,
  textColor,
  subTextColor,
  reduceMotion,
}: {
  temp: number;
  hourLabel: string;
  targetHeight: number;
  index: number;
  epoch: number;
  barColor: string;
  textColor: string;
  subTextColor: string;
  reduceMotion: boolean;
}) {
  const heightVal = useSharedValue(reduceMotion ? targetHeight : 6);
  const labelProgress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      heightVal.value = targetHeight;
      labelProgress.value = 1;
      return;
    }
    heightVal.value = 6;
    labelProgress.value = 0;
    const delayMs = index * 65;
    heightVal.value = withDelay(
      delayMs,
      withSpring(targetHeight, { damping: 12, stiffness: 175, mass: 0.8 }),
    );
    labelProgress.value = withDelay(
      delayMs + 35,
      withTiming(1, { duration: 240, easing: Easing.out(Easing.quad) }),
    );
  }, [epoch, heightVal, index, labelProgress, reduceMotion, targetHeight]);

  const barAnimStyle = useAnimatedStyle(() => ({
    height: heightVal.value,
  }));

  const tempLabelStyle = useAnimatedStyle(() => ({
    opacity: labelProgress.value,
    transform: [{ translateY: (1 - labelProgress.value) * 5 }],
  }));

  return (
    <View style={styles.barCol}>
      <Animated.View style={tempLabelStyle}>
        <AppText style={[styles.barTemp, { color: textColor }]}>{temp}°</AppText>
      </Animated.View>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, { backgroundColor: barColor }, barAnimStyle]} />
      </View>
      <AppText style={[styles.barHour, { color: subTextColor }]}>{hourLabel}</AppText>
    </View>
  );
}

function AnimatedForecastRow({
  dateLabel,
  kind,
  label,
  minTemp,
  maxTemp,
  index,
  epoch,
  primaryColor,
  textColor,
  subTextColor,
  reduceMotion,
}: {
  dateLabel: string;
  kind: WeatherKind;
  label: string;
  minTemp: number;
  maxTemp: number;
  index: number;
  epoch: number;
  primaryColor: string;
  textColor: string;
  subTextColor: string;
  reduceMotion: boolean;
}) {
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      progress.value = 1;
      return;
    }
    progress.value = 0;
    progress.value = withDelay(
      110 + index * 55,
      withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) }),
    );
  }, [epoch, index, progress, reduceMotion]);

  const rowAnim = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateX: (1 - progress.value) * 12 }],
  }));

  return (
    <Animated.View style={[styles.dailyRow, rowAnim]}>
      <AppText style={styles.dailyDate}>{dateLabel}</AppText>
      <View style={styles.dailyMid}>
        <WeatherGlyph kind={kind} color={primaryColor} size={16} />
        <AppText variant="caption" color={subTextColor} numberOfLines={1}>
          {label}
        </AppText>
      </View>
      <AppText variant="caption" style={{ color: textColor }}>
        {minTemp}° – {maxTemp}°
      </AppText>
    </Animated.View>
  );
}

export function UtilitiesScreen({ navigation, route }: TabScreenProps<'Utilities'>) {
  const { palette, weatherCity: city, setWeatherCity: setCity } = usePreferences();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const reduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<UtilityTab>(route.params?.section ?? 'WEATHER');
  const [segmentWidth, setSegmentWidth] = useState(0);
  const [animEpoch, setAnimEpoch] = useState(0);
  const [weather, setWeather] = useState<WeatherSummary | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState(false);
  const [locating, setLocating] = useState(false);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<WeatherCity[]>([]);
  const [ritualQuery, setRitualQuery] = useState('');

  const pillProgress = useSharedValue(activeTab === 'WEATHER' ? 0 : 1);
  const paneProgress = useSharedValue(1);
  const summaryScale = useSharedValue(1);

  useEffect(() => {
    const target = activeTab === 'WEATHER' ? 0 : 1;
    pillProgress.value = reduceMotion
      ? target
      : withSpring(target, { damping: 18, stiffness: 220, mass: 0.8 });
  }, [activeTab, pillProgress, reduceMotion]);

  useEffect(() => {
    if (!isFocused) {
      return;
    }
    setAnimEpoch(n => n + 1);
    if (!reduceMotion) {
      paneProgress.value = 0;
      paneProgress.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) });
      summaryScale.value = 0.94;
      summaryScale.value = withSpring(1, { damping: 14, stiffness: 180 });
    } else {
      paneProgress.value = 1;
      summaryScale.value = 1;
    }
  }, [activeTab, isFocused, weather, paneProgress, reduceMotion, summaryScale]);

  const pillAnimStyle = useAnimatedStyle(() => {
    const innerWidth = Math.max(0, segmentWidth - 8);
    const halfWidth = innerWidth / 2;
    return {
      width: halfWidth,
      transform: [{ translateX: pillProgress.value * halfWidth }],
    };
  });

  const paneAnimStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + paneProgress.value * 0.65,
    transform: [{ translateY: (1 - paneProgress.value) * 10 }],
  }));

  const heroSummaryAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: summaryScale.value }],
  }));

  useEffect(() => {
    const q = cityQuery.trim();
    if (q.length < 2) {
      setCityResults([]);
      return;
    }
    const timer = setTimeout(() => {
      searchWeatherCities(q)
        .then(setCityResults)
        .catch(() => setCityResults([]));
    }, 350);
    return () => clearTimeout(timer);
  }, [cityQuery]);

  const handleDetectLocation = useCallback(
    async (force = true) => {
      setLocating(true);
      setWeatherLoading(true);
      setWeatherError(false);
      try {
        const summary = await getMyLocationWeather(force);
        setCity(summary.city);
        setWeather(summary);
        setCityModalOpen(false);
      } catch {
        setWeatherError(true);
      } finally {
        setLocating(false);
        setWeatherLoading(false);
      }
    },
    [setCity],
  );

  useEffect(() => {
    if (route.params?.section) {
      setActiveTab(route.params.section);
    }
  }, [route.params?.section]);

  const loadWeather = useCallback(async (target: WeatherCity) => {
    setWeatherLoading(true);
    setWeatherError(false);
    try {
      const res = await fetchCityWeather(target);
      setWeather(res);
    } catch {
      setWeatherError(true);
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(city);
  }, [city, loadWeather]);

  const today = todayVn();
  const { y, m } = parseIso(today);
  const monthQuery = useGetMonthQuery({ year: y, month: m });
  const todayLunar = useMemo(() => {
    const dayInfo = monthQuery.data?.cells.find(d => d.date === today);
    return dayInfo?.lunar ?? null;
  }, [monthQuery.data, today]);

  const hours = useMemo(() => auspiciousHours(today), [today]);
  const currentHourIdx = currentZodiacIndexVn();

  const groupedRituals = useMemo(() => {
    const q = ritualQuery.trim().toLowerCase();
    const filtered = q
      ? RITUALS_CATALOG.filter(
          r =>
            r.title.toLowerCase().includes(q) ||
            r.shortDesc.toLowerCase().includes(q) ||
            r.occasion.toLowerCase().includes(q),
        )
      : RITUALS_CATALOG;

    const map = new Map<RitualCategory, RitualGuide[]>();
    for (const cat of RITUAL_CATEGORY_ORDER) {
      const items = filtered.filter(item => item.category === cat);
      if (items.length > 0) map.set(cat, items);
    }
    return map;
  }, [ritualQuery]);

  const chartSlots = useMemo(() => (weather?.hourly ?? []).slice(0, 6), [weather?.hourly]);
  const chartMin = useMemo(() => Math.min(...chartSlots.map(s => s.temp), 15), [chartSlots]);
  const chartMax = useMemo(() => Math.max(...chartSlots.map(s => s.temp), chartMin + 1), [chartSlots, chartMin]);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <SkyBackground height={420 + insets.top} />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: insets.top + spacing.sm,
            paddingLeft: spacing.md + insets.left,
            paddingRight: spacing.md + insets.right,
            paddingBottom: 110 + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Famora Editorial Header */}
        <View style={styles.headerRow}>
          <View style={styles.flex}>
            <AppText style={[styles.eyebrow, { color: palette.primary }]}>CẨM NANG SƠN MÀI</AppText>
            <AppText variant="display">Tiện ích & Văn khấn</AppText>
          </View>
          <PressScale
            onPress={() => {
              playSound('tap');
              navigation.navigate('Calendar', { tab: 'HOLIDAYS' });
            }}
          >
            <View style={[styles.exploreBtn, { backgroundColor: palette.primarySoft, borderColor: palette.borderStrong }]}>
              <Sparkles color={palette.primary} size={15} />
              <AppText style={[styles.exploreText, { color: palette.primary }]}>Ngày lễ</AppText>
            </View>
          </PressScale>
        </View>

        {/* Segmented Switcher */}
        <View
          onLayout={e => setSegmentWidth(e.nativeEvent.layout.width)}
          style={[styles.segmentWrap, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}
        >
          {segmentWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.segmentSlider, { backgroundColor: palette.primary }, pillAnimStyle]}
            />
          ) : null}
          {(
            [
              { key: 'WEATHER', label: 'Thời tiết & Canh giờ' },
              { key: 'RITUALS', label: 'Sổ Văn khấn & Lễ vật' },
            ] as const
          ).map(tab => {
            const selected = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  playSound('tap');
                  setActiveTab(tab.key);
                }}
                style={[
                  styles.segmentItem,
                  segmentWidth === 0 && selected && { backgroundColor: palette.primary },
                ]}
              >
                <AppText
                  style={[
                    styles.segmentLabel,
                    { color: selected ? palette.textOnPrimary : palette.textSecondary },
                  ]}
                >
                  {tab.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <Animated.View style={paneAnimStyle}>
        {activeTab === 'WEATHER' ? (
          <View style={styles.sectionGap}>
            {/* Split-pane Weather Card */}
            <Card style={{ ...styles.heroCard, borderColor: palette.borderStrong }}>
              <View style={styles.weatherTopRow}>
                <Pressable
                  onPress={() => {
                    playSound('tap');
                    setCityModalOpen(true);
                  }}
                  style={[styles.locationPill, { backgroundColor: palette.surfaceSunken, borderColor: palette.borderStrong }]}
                >
                  <MapPin color={palette.primary} size={15} />
                  <AppText variant="bodyStrong" numberOfLines={1} style={styles.flex}>
                    {city.addressDetail ?? city.name}
                  </AppText>
                  <ChevronDown color={palette.textSecondary} size={15} />
                </Pressable>
                <Pressable
                  onPress={() => {
                    playSound('tap');
                    if (city.id === 'my-location') handleDetectLocation(true);
                    else loadWeather(city);
                  }}
                  style={[styles.refreshBtn, { borderColor: palette.border }]}
                  accessibilityLabel="Cập nhật thời tiết"
                >
                  <RefreshCw color={palette.textSecondary} size={15} />
                </Pressable>
              </View>

              {weatherLoading ? (
                <View style={styles.weatherStateBox}>
                  <ActivityIndicator color={palette.primary} />
                  <AppText variant="caption" color={palette.textSecondary}>
                    Đang cập nhật thời tiết...
                  </AppText>
                </View>
              ) : weatherError || !weather ? (
                <View style={styles.weatherStateBox}>
                  <AppText color={palette.textSecondary}>Chưa tải được dữ liệu thời tiết. Vui lòng thử lại.</AppText>
                </View>
              ) : (
                <>
                  {/* Split Pane: Left Summary + Right 6-hour Bar Chart */}
                  <View style={styles.splitWeatherRow}>
                    <Animated.View style={[styles.splitLeft, heroSummaryAnimStyle]}>
                      <View style={styles.tempIconRow}>
                        <AppText style={[styles.tempBig, { color: palette.primary }]}>{weather.currentTemp}°</AppText>
                        <WeatherGlyph kind={weather.kind} color={palette.primary} size={28} />
                      </View>
                      <AppText variant="title">{weather.label}</AppText>
                      <View style={styles.metricsRow}>
                        <View style={styles.metricItem}>
                          <Droplets color={palette.textSecondary} size={13} />
                          <AppText variant="caption" color={palette.textSecondary}>
                            {weather.humidity}%
                          </AppText>
                        </View>
                        <View style={styles.metricItem}>
                          <Wind color={palette.textSecondary} size={13} />
                          <AppText variant="caption" color={palette.textSecondary}>
                            {weather.windSpeed} km/h
                          </AppText>
                        </View>
                      </View>
                    </Animated.View>

                    <View style={[styles.splitRight, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
                      <AppText style={[styles.chartCaption, { color: palette.primary }]}>NHIỆT ĐỘ TỚI</AppText>
                      <View style={styles.barsWrap}>
                        {chartSlots.map((slot, idx) => {
                          const ratio = (slot.temp - chartMin) / Math.max(1, chartMax - chartMin);
                          const barH = Math.round(14 + ratio * 30);
                          return (
                            <AnimatedTempBar
                              key={`${slot.time}-${idx}`}
                              temp={slot.temp}
                              hourLabel={`${slot.time.slice(0, 2)}h`}
                              targetHeight={barH}
                              index={idx}
                              epoch={animEpoch}
                              barColor={idx === 0 ? palette.primary : palette.borderStrong}
                              textColor={palette.text}
                              subTextColor={palette.textSecondary}
                              reduceMotion={reduceMotion}
                            />
                          );
                        })}
                      </View>
                    </View>
                  </View>

                  <View style={[styles.adviceBox, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
                    <AppText variant="caption" style={{ color: palette.textSecondary }}>
                      {weather.advice}
                    </AppText>
                  </View>

                  {/* 5-day forecast */}
                  <Divider />
                  <AppText style={[styles.subTitle, { color: palette.primary }]}>5 NGÀY TỚI</AppText>
                  <View style={styles.dailyList}>
                    {weather.daily.map((day, idx) => (
                      <AnimatedForecastRow
                        key={day.date}
                        dateLabel={day.date.slice(5).split('-').reverse().join('/')}
                        kind={day.kind}
                        label={day.label}
                        minTemp={day.minTemp}
                        maxTemp={day.maxTemp}
                        index={idx}
                        epoch={animEpoch}
                        primaryColor={palette.primary}
                        textColor={palette.text}
                        subTextColor={palette.textSecondary}
                        reduceMotion={reduceMotion}
                      />
                    ))}
                  </View>
                </>
              )}
            </Card>

            {/* Horizontal 12-Canh Wheel (Bánh xe 12 Canh giờ) */}
            <Card style={{ borderColor: palette.borderStrong }}>
              <View style={styles.almanacHeader}>
                <View style={styles.flex}>
                  <AppText style={[styles.subTitle, { color: palette.primary }]}>BÁNH XE 12 CANH GIỜ</AppText>
                  <AppText variant="heading">{formatLongDate(today)}</AppText>
                </View>
                <Compass color={palette.primary} size={22} />
              </View>

              <View style={[styles.lunarStrip, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
                <AppText variant="title" style={{ color: palette.primary }}>
                  {todayLunar
                    ? `${formatLunar(todayLunar)} · ${lunarMonthName(todayLunar.month, todayLunar.leap)}`
                    : 'Đang đồng bộ...'}
                </AppText>
                <AppText variant="caption" color={palette.textSecondary}>
                  Ngày {canChiDay(today)}
                  {todayLunar
                    ? ` · Tháng ${canChiMonth(todayLunar.month, todayLunar.year)} · Năm ${canChiYear(todayLunar.year)}`
                    : ''}
                </AppText>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.wheelScroll}>
                {hours.map((item, idx) => {
                  const isNow = idx === currentHourIdx;
                  return (
                    <View
                      key={item.chi}
                      style={[
                        styles.wheelCard,
                        {
                          backgroundColor: item.auspicious ? palette.primarySoft : palette.surfaceSunken,
                          borderColor: isNow ? palette.primary : item.auspicious ? palette.borderStrong : palette.border,
                        },
                      ]}
                    >
                      {isNow ? (
                        <View style={[styles.nowTag, { backgroundColor: palette.primary }]}>
                          <AppText style={[styles.nowText, { color: palette.textOnPrimary }]}>HIỆN TẠI</AppText>
                        </View>
                      ) : item.auspicious ? (
                        <View style={[styles.goodDot, { backgroundColor: palette.primary }]} />
                      ) : null}

                      {ZODIAC_ICONS[item.chi] ? (
                        <View
                          style={[
                            styles.zodiacCircle,
                            item.auspicious
                              ? [styles.zodiacCircleGood, { borderColor: palette.borderStrong }]
                              : { backgroundColor: palette.surface, borderColor: palette.border },
                          ]}
                        >
                          <Image source={ZODIAC_ICONS[item.chi]} style={styles.zodiacImg} resizeMode="contain" />
                        </View>
                      ) : null}

                      <AppText
                        style={[
                          styles.hourChi,
                          { color: item.auspicious ? palette.primary : palette.textSecondary },
                        ]}
                      >
                        Giờ {item.chi}
                      </AppText>
                      <AppText style={[styles.hourRange, { color: palette.textSecondary }]}>{item.range}h</AppText>
                    </View>
                  );
                })}
              </ScrollView>
              <AppText variant="caption" color={palette.textSecondary} style={styles.legendText}>
                Vuốt ngang để xem đủ 12 canh giờ · Chấm vàng là Giờ Hoàng Đạo.
              </AppText>
            </Card>
          </View>
        ) : (
          <View style={styles.sectionGap}>
            <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Search color={palette.textSecondary} size={18} />
              <TextInput
                value={ritualQuery}
                onChangeText={setRitualQuery}
                placeholder="Tìm văn khấn (mùng 1, khai trương, nhập trạch...)"
                placeholderTextColor={palette.placeholder}
                style={[styles.searchInput, { color: palette.text }]}
              />
            </View>

            {Array.from(groupedRituals.entries()).map(([category, items]) => (
              <View key={category} style={styles.catGroup}>
                <AppText style={[styles.catTitle, { color: palette.primary }]}>
                  {RITUAL_CATEGORY_LABELS[category].toUpperCase()}
                </AppText>
                <View style={styles.ritualList}>
                  {items.map(ritual => (
                    <PressScale
                      key={ritual.id}
                      onPress={() => {
                        playSound('tap');
                        navigation.navigate('RitualDetail', { ritualId: ritual.id });
                      }}
                    >
                      <Card style={{ ...styles.ritualCard, borderColor: palette.border }}>
                        <View style={[styles.ritualIconBox, { backgroundColor: palette.primarySoft }]}>
                          <BookOpenText color={palette.primary} size={20} />
                        </View>
                        <View style={styles.ritualInfo}>
                          <AppText variant="title">{ritual.title}</AppText>
                          <AppText variant="caption" color={palette.textSecondary} numberOfLines={2}>
                            {ritual.shortDesc}
                          </AppText>
                        </View>
                        <ChevronRight color={palette.textSecondary} size={18} />
                      </Card>
                    </PressScale>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}
        </Animated.View>
      </ScrollView>

      {/* Location Picker Modal */}
      <Modal visible={cityModalOpen} transparent animationType="fade" onRequestClose={() => setCityModalOpen(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.scrim }]}>
          <Card style={{ ...styles.modalCard, borderColor: palette.borderStrong }}>
            <View style={styles.modalHead}>
              <AppText variant="title">Chọn địa điểm thời tiết</AppText>
              <Pressable onPress={() => setCityModalOpen(false)} hitSlop={8} accessibilityLabel="Đóng">
                <X color={palette.textSecondary} size={20} />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                playSound('tap');
                handleDetectLocation(true);
              }}
              disabled={locating}
              style={[styles.gpsBtn, { backgroundColor: palette.primarySoft, borderColor: palette.borderStrong }]}
            >
              <LocateFixed color={palette.primary} size={16} />
              <AppText variant="bodyStrong" color={palette.primary}>
                {locating ? 'Đang định vị...' : 'Dùng vị trí hiện tại của tôi'}
              </AppText>
            </Pressable>

            <View style={[styles.searchBox, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
              <Search color={palette.textSecondary} size={17} />
              <TextInput
                value={cityQuery}
                onChangeText={setCityQuery}
                placeholder="Tìm quận, huyện, tỉnh/thành phố..."
                placeholderTextColor={palette.placeholder}
                style={[styles.searchInput, { color: palette.text }]}
              />
            </View>

            <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
              {(cityResults.length > 0 ? cityResults : VN_CITIES).map((item, idx) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    playSound('tap');
                    setCity(item);
                    setCityQuery('');
                    setCityResults([]);
                    setCityModalOpen(false);
                  }}
                  style={[
                    styles.geoRow,
                    idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
                  ]}
                >
                  <MapPin color={item.id === city.id ? palette.primary : palette.textSecondary} size={15} />
                  <AppText
                    variant="body"
                    color={item.id === city.id ? palette.primary : palette.text}
                    style={styles.flex}
                    numberOfLines={1}
                  >
                    {item.addressDetail ?? item.name}
                  </AppText>
                </Pressable>
              ))}
            </ScrollView>
          </Card>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: spacing.md, gap: spacing.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  eyebrow: { fontFamily: fonts.sansSemiBold, fontSize: 11, letterSpacing: 1.2 },
  exploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  exploreText: { fontFamily: fonts.sansSemiBold, fontSize: 13 },
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    position: 'relative',
  },
  segmentSlider: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: radius.pill,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  segmentLabel: { fontFamily: fonts.sansSemiBold, fontSize: 13 },
  sectionGap: { gap: spacing.md },
  heroCard: { gap: spacing.md },
  weatherTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  locationPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  refreshBtn: { padding: 9, borderRadius: radius.pill, borderWidth: 1 },
  weatherStateBox: { paddingVertical: spacing.lg, alignItems: 'center', gap: spacing.xs },
  splitWeatherRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'stretch' },
  splitLeft: { flex: 1, justifyContent: 'center', gap: 4 },
  tempIconRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tempBig: { fontFamily: fonts.display, fontSize: 42, lineHeight: 48 },
  metricsRow: { flexDirection: 'row', gap: spacing.md, marginTop: 2 },
  metricItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  splitRight: {
    width: '52%',
    padding: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    justifyContent: 'space-between',
    gap: 8,
  },
  chartCaption: { fontFamily: fonts.sansSemiBold, fontSize: 10, lineHeight: 14, letterSpacing: 0.8 },
  barsWrap: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', minHeight: 84, paddingTop: 4 },
  barCol: { alignItems: 'center', gap: 4, flex: 1 },
  barTemp: { fontFamily: fonts.sansSemiBold, fontSize: 10, lineHeight: 13 },
  barTrack: { height: 46, justifyContent: 'flex-end', alignItems: 'center' },
  barFill: { width: 10, borderRadius: 5 },
  barHour: { fontSize: 10, lineHeight: 13 },
  adviceBox: { padding: spacing.sm, borderRadius: radius.md, borderWidth: 1 },
  subTitle: { fontFamily: fonts.sansSemiBold, fontSize: 11, letterSpacing: 1 },
  dailyList: { gap: spacing.xs },
  dailyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  dailyDate: { width: 52, fontFamily: fonts.sansMedium, fontSize: 13 },
  dailyMid: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  almanacHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  lunarStrip: {
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 3,
    marginBottom: spacing.md,
  },
  wheelScroll: { gap: spacing.sm, paddingVertical: 2 },
  wheelCard: {
    width: 92,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 5,
    position: 'relative',
  },
  nowTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.pill },
  nowText: { fontFamily: fonts.sansSemiBold, fontSize: 9, letterSpacing: 0.5 },
  zodiacCircle: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  zodiacCircleGood: { backgroundColor: 'rgba(201, 157, 84, 0.14)' },
  zodiacImg: { width: 28, height: 28 },
  goodDot: { width: 7, height: 7, borderRadius: 4, position: 'absolute', right: 8, top: 8 },
  hourChi: { fontFamily: fonts.sansSemiBold, fontSize: 13 },
  hourRange: { fontSize: 11 },
  legendText: { marginTop: spacing.sm },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontFamily: fonts.sans, fontSize: 14, padding: 0 },
  catGroup: { gap: spacing.xs },
  catTitle: { fontFamily: fonts.sansSemiBold, fontSize: 11, letterSpacing: 1.1, marginLeft: 4 },
  ritualList: { gap: spacing.sm },
  ritualCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  ritualIconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ritualInfo: { flex: 1, gap: 2 },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: { gap: spacing.sm, maxHeight: '78%' },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  modalList: { maxHeight: 260 },
  geoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 11 },
});
