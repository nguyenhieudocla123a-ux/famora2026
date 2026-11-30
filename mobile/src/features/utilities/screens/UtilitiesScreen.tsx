import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BookOpenText,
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

export function UtilitiesScreen({ navigation, route }: TabScreenProps<'Utilities'>) {
  const { palette } = usePreferences();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<UtilityTab>(route.params?.section ?? 'WEATHER');
  const [city, setCity] = useState<WeatherCity>({ id: 'my-location', name: 'Vị trí của tôi', lat: VN_CITIES[0].lat, lon: VN_CITIES[0].lon });
  const [weather, setWeather] = useState<WeatherSummary | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState(false);
  const [locating, setLocating] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<WeatherCity[]>([]);
  const [ritualQuery, setRitualQuery] = useState('');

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

  const handleDetectLocation = useCallback(async (force = true) => {
    setLocating(true);
    setWeatherLoading(true);
    setWeatherError(false);
    try {
      const summary = await getMyLocationWeather(force);
      setCity(summary.city);
      setWeather(summary);
    } catch {
      setWeatherError(true);
    } finally {
      setLocating(false);
      setWeatherLoading(false);
    }
  }, []);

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
    if (city.id === 'my-location') {
      handleDetectLocation(false);
    } else {
      loadWeather(city);
    }
  }, [city, handleDetectLocation, loadWeather]);

  const today = todayVn();
  const { y, m } = parseIso(today);
  const monthQuery = useGetMonthQuery({ year: y, month: m });
  const todayLunar = useMemo(() => {
    const dayInfo = monthQuery.data?.cells.find(d => d.date === today);
    return dayInfo?.lunar ?? null;
  }, [monthQuery.data, today]);

  const hours = useMemo(() => auspiciousHours(today), [today]);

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

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <SkyBackground height={420 + insets.top} />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + spacing.sm }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Famora Header */}
        <View style={styles.headerRow}>
          <View>
            <AppText style={[styles.eyebrow, { color: palette.primary }]}>CẨM NANG GIA ĐÌNH</AppText>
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
        <View style={[styles.segmentWrap, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
          {(
            [
              { key: 'WEATHER', label: 'Thời tiết & Lịch' },
              { key: 'RITUALS', label: 'Văn khấn & Lễ vật' },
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
                  selected && { backgroundColor: palette.primary, borderColor: palette.primary },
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

        {activeTab === 'WEATHER' ? (
          <View style={styles.sectionGap}>
            {/* Search exact district/city */}
            <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Search color={palette.textSecondary} size={17} />
              <TextInput
                value={cityQuery}
                onChangeText={setCityQuery}
                placeholder="Tìm quận, huyện, tỉnh/thành phố của bạn..."
                placeholderTextColor={palette.placeholder}
                style={[styles.searchInput, { color: palette.text }]}
              />
            </View>
            {cityResults.length > 0 ? (
              <Card style={{ borderColor: palette.borderStrong }}>
                {cityResults.map((res, idx) => (
                  <Pressable
                    key={res.id}
                    onPress={() => {
                      playSound('tap');
                      setCity(res);
                      setCityQuery('');
                      setCityResults([]);
                    }}
                    style={[
                      styles.geoRow,
                      idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
                    ]}
                  >
                    <MapPin color={palette.primary} size={15} />
                    <AppText variant="body" style={styles.flex} numberOfLines={1}>
                      {res.addressDetail ?? res.name}
                    </AppText>
                  </Pressable>
                ))}
              </Card>
            ) : null}

            {/* City selector */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cityRow}>
              <Pressable
                onPress={() => {
                  playSound('tap');
                  handleDetectLocation(true);
                }}
                disabled={locating}
                style={[
                  styles.cityChip,
                  {
                    backgroundColor: city.id === 'my-location' ? palette.primarySoft : palette.surface,
                    borderColor: city.id === 'my-location' ? palette.primary : palette.border,
                  },
                ]}
              >
                <LocateFixed color={city.id === 'my-location' ? palette.primary : palette.textSecondary} size={13} />
                <AppText
                  style={[
                    styles.cityText,
                    { color: city.id === 'my-location' ? palette.primary : palette.textSecondary },
                  ]}
                >
                  {locating ? 'Đang định vị...' : 'Vị trí của tôi'}
                </AppText>
              </Pressable>
              {VN_CITIES.map(item => {
                const selected = item.id === city.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      playSound('tap');
                      setCity(item);
                    }}
                    style={[
                      styles.cityChip,
                      {
                        backgroundColor: selected ? palette.primarySoft : palette.surface,
                        borderColor: selected ? palette.primary : palette.border,
                      },
                    ]}
                  >
                    <MapPin color={selected ? palette.primary : palette.textSecondary} size={13} />
                    <AppText
                      style={[
                        styles.cityText,
                        { color: selected ? palette.primary : palette.textSecondary },
                      ]}
                    >
                      {item.name}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Hero Weather Card */}
            <Card style={{ ...styles.heroCard, borderColor: palette.borderStrong }}>
              <View style={styles.weatherTopRow}>
                <View style={styles.weatherLocation}>
                  <MapPin color={palette.primary} size={16} />
                  <View style={styles.locationTextWrap}>
                    <AppText variant="heading" numberOfLines={1}>
                      {city.addressDetail ?? city.name}
                    </AppText>
                    {city.id === 'my-location' ? (
                      <AppText variant="caption" color={palette.textSecondary}>
                        {city.source === 'gps'
                          ? 'Định vị GPS thiết bị'
                          : 'Ước lượng theo IP (bạn có thể tìm địa chỉ ở trên)'}
                      </AppText>
                    ) : null}
                  </View>
                </View>
                <Pressable
                  onPress={() => {
                    playSound('tap');
                    if (city.id === 'my-location') {
                      handleDetectLocation(true);
                    } else {
                      loadWeather(city);
                    }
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
                    Đang cập nhật thời tiết thực tế...
                  </AppText>
                </View>
              ) : weatherError || !weather ? (
                <View style={styles.weatherStateBox}>
                  <AppText color={palette.textSecondary}>Chưa tải được dữ liệu thời tiết. Vui lòng thử lại.</AppText>
                </View>
              ) : (
                <>
                  <View style={styles.tempHeroRow}>
                    <View style={styles.tempLeft}>
                      <AppText style={[styles.tempBig, { color: palette.primary }]}>
                        {weather.currentTemp}°
                      </AppText>
                      <View>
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
                      </View>
                    </View>
                    <View style={[styles.weatherIconBadge, { backgroundColor: palette.primarySoft }]}>
                      <WeatherGlyph kind={weather.kind} color={palette.primary} size={34} />
                    </View>
                  </View>

                  <View style={[styles.adviceBox, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
                    <AppText variant="caption" style={{ color: palette.textSecondary }}>
                      {weather.advice}
                    </AppText>
                  </View>

                  {/* Hourly forecast */}
                  <AppText style={[styles.subTitle, { color: palette.primary }]}>DỰ BÁO THEO GIỜ</AppText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hourlyStrip}>
                    {weather.hourly.map((slot, idx) => (
                      <View
                        key={`${slot.time}-${idx}`}
                        style={[
                          styles.hourCard,
                          {
                            backgroundColor: idx === 0 ? palette.primarySoft : palette.surfaceSunken,
                            borderColor: idx === 0 ? palette.primary : palette.border,
                          },
                        ]}
                      >
                        <AppText variant="caption" style={{ color: idx === 0 ? palette.primary : palette.textSecondary }}>
                          {slot.time}
                        </AppText>
                        <WeatherGlyph kind={slot.kind} color={idx === 0 ? palette.primary : palette.text} size={20} />
                        <AppText variant="title">{slot.temp}°</AppText>
                        <AppText style={[styles.hourRain, { color: palette.textSecondary }]}>
                          {slot.rainProb}% mưa
                        </AppText>
                      </View>
                    ))}
                  </ScrollView>

                  {/* 5-day forecast */}
                  <Divider />
                  <AppText style={[styles.subTitle, { color: palette.primary }]}>5 NGÀY TỚI</AppText>
                  <View style={styles.dailyList}>
                    {weather.daily.map(day => (
                      <View key={day.date} style={styles.dailyRow}>
                        <AppText style={styles.dailyDate}>{day.date.slice(5).split('-').reverse().join('/')}</AppText>
                        <View style={styles.dailyMid}>
                          <WeatherGlyph kind={day.kind} color={palette.primary} size={16} />
                          <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                            {day.label}
                          </AppText>
                        </View>
                        <AppText variant="caption" style={{ color: palette.text }}>
                          {day.minTemp}° – {day.maxTemp}°
                        </AppText>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </Card>

            {/* Can Chi & Giờ Hoàng Đạo Card */}
            <Card style={{ borderColor: palette.borderStrong }}>
              <View style={styles.almanacHeader}>
                <View>
                  <AppText style={[styles.subTitle, { color: palette.primary }]}>NHẬT LỊCH & GIỜ HOÀNG ĐẠO</AppText>
                  <AppText variant="heading">{formatLongDate(today)}</AppText>
                </View>
                <Compass color={palette.primary} size={22} />
              </View>

              <View style={[styles.lunarStrip, { backgroundColor: palette.surfaceSunken, borderColor: palette.border }]}>
                <View style={styles.lunarCol}>
                  <AppText variant="caption" color={palette.textSecondary}>
                    Âm lịch hôm nay
                  </AppText>
                  <AppText variant="title" style={{ color: palette.primary }}>
                    {todayLunar
                      ? `${formatLunar(todayLunar)} · ${lunarMonthName(todayLunar.month, todayLunar.leap)}`
                      : 'Đang đồng bộ...'}
                  </AppText>
                </View>
                <View style={styles.canChiCol}>
                  <AppText variant="caption" color={palette.textSecondary}>
                    Ngày {canChiDay(today)}
                  </AppText>
                  {todayLunar ? (
                    <AppText variant="caption" color={palette.textSecondary}>
                      Tháng {canChiMonth(todayLunar.month, todayLunar.year)} · Năm {canChiYear(todayLunar.year)}
                    </AppText>
                  ) : null}
                </View>
              </View>

              <View style={styles.hoursGrid}>
                {hours.map(item => (
                  <View
                    key={item.chi}
                    style={[
                      styles.hourBadge,
                      {
                        backgroundColor: item.auspicious ? palette.primarySoft : palette.surfaceSunken,
                        borderColor: item.auspicious ? palette.borderStrong : palette.border,
                      },
                    ]}
                  >
                    <View style={styles.hourBadgeTop}>
                      {ZODIAC_ICONS[item.chi] ? (
                        <View
                          style={[
                            styles.zodiacCircle,
                            item.auspicious
                              ? [styles.zodiacCircleGood, { borderColor: palette.borderStrong }]
                              : { backgroundColor: palette.surface, borderColor: palette.border },
                          ]}
                        >
                          <Image
                            source={ZODIAC_ICONS[item.chi]}
                            style={styles.zodiacImg}
                            resizeMode="contain"
                          />
                        </View>
                      ) : null}
                      {item.auspicious ? (
                        <View style={[styles.goodDot, { backgroundColor: palette.primary }]} />
                      ) : null}
                    </View>
                    <AppText
                      style={[
                        styles.hourChi,
                        { color: item.auspicious ? palette.primary : palette.textSecondary },
                      ]}
                    >
                      {item.chi}
                    </AppText>
                    <AppText style={[styles.hourRange, { color: palette.textSecondary }]}>{item.range}h</AppText>
                  </View>
                ))}
              </View>
              <AppText variant="caption" color={palette.textSecondary} style={styles.legendText}>
                Chấm vàng biểu thị Giờ Hoàng Đạo thuận lợi cho việc trọng đại và lễ cúng gia đình.
              </AppText>
            </Card>
          </View>
        ) : (
          <View style={styles.sectionGap}>
            {/* Search Rituals */}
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: spacing.md, paddingBottom: 110, gap: spacing.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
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
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  segmentLabel: { fontFamily: fonts.sansSemiBold, fontSize: 13 },
  sectionGap: { gap: spacing.md },
  cityRow: { gap: spacing.xs, paddingRight: spacing.md },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  cityText: { fontFamily: fonts.sansMedium, fontSize: 13 },
  heroCard: { gap: spacing.md },
  weatherTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  weatherLocation: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  locationTextWrap: { flex: 1, gap: 1 },
  flex: { flex: 1 },
  geoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 10 },
  refreshBtn: { padding: 8, borderRadius: radius.pill, borderWidth: 1 },
  weatherStateBox: { paddingVertical: spacing.lg, alignItems: 'center', gap: spacing.xs },
  tempHeroRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tempLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  tempBig: { fontFamily: fonts.display, fontSize: 46, lineHeight: 52 },
  metricsRow: { flexDirection: 'row', gap: spacing.md, marginTop: 4 },
  metricItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  weatherIconBadge: {
    width: 62,
    height: 62,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adviceBox: { padding: spacing.sm, borderRadius: radius.md, borderWidth: 1 },
  subTitle: { fontFamily: fonts.sansSemiBold, fontSize: 11, letterSpacing: 1 },
  hourlyStrip: { gap: spacing.sm },
  hourCard: {
    width: 78,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  hourRain: { fontSize: 11 },
  dailyList: { gap: spacing.xs },
  dailyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  dailyDate: { width: 52, fontFamily: fonts.sansMedium, fontSize: 13 },
  dailyMid: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  almanacHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  lunarStrip: {
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
    marginBottom: spacing.md,
  },
  lunarCol: { gap: 2 },
  canChiCol: { gap: 2 },
  hoursGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  hourBadge: {
    width: '23.5%',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: 3,
  },
  hourBadgeTop: { width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', position: 'relative' },
  zodiacCircle: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  zodiacCircleGood: { backgroundColor: 'rgba(201, 157, 84, 0.14)' },
  zodiacImg: { width: 26, height: 26 },
  goodDot: { width: 7, height: 7, borderRadius: 4, position: 'absolute', right: 0, top: 0 },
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
});
