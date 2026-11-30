import axios from 'axios';
import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

export interface WeatherCity {
  id: string;
  name: string;
  addressDetail?: string;
  source?: 'gps' | 'ip' | 'manual';
  lat: number;
  lon: number;
}

export const VN_CITIES: WeatherCity[] = [
  { id: 'hanoi', name: 'Hà Nội', lat: 21.0285, lon: 105.8542 },
  { id: 'hcm', name: 'TP. Hồ Chí Minh', lat: 10.8231, lon: 106.6297 },
  { id: 'danang', name: 'Đà Nẵng', lat: 16.0544, lon: 108.2022 },
  { id: 'haiphong', name: 'Hải Phòng', lat: 20.8449, lon: 106.6881 },
  { id: 'hue', name: 'Huế', lat: 16.4637, lon: 107.5909 },
  { id: 'nhatrang', name: 'Nha Trang', lat: 12.2388, lon: 109.1967 },
  { id: 'dalat', name: 'Đà Lạt', lat: 11.9404, lon: 108.4583 },
  { id: 'cantho', name: 'Cần Thơ', lat: 10.0452, lon: 105.7469 },
];

export type WeatherKind = 'CLEAR' | 'PARTLY_CLOUDY' | 'CLOUDY' | 'FOG' | 'RAIN' | 'STORM';

export interface HourlyForecast {
  time: string; // HH:mm
  temp: number;
  humidity: number;
  rainProb: number;
  kind: WeatherKind;
}

export interface DailyForecast {
  date: string; // YYYY-MM-DD
  minTemp: number;
  maxTemp: number;
  rainProbMax: number;
  kind: WeatherKind;
  label: string;
}

export interface WeatherSummary {
  city: WeatherCity;
  currentTemp: number;
  humidity: number;
  windSpeed: number;
  kind: WeatherKind;
  label: string;
  advice: string;
  hourly: HourlyForecast[];
  daily: DailyForecast[];
}

function mapWmoCode(code: number): { kind: WeatherKind; label: string; advice: string } {
  if (code === 0) {
    return { kind: 'CLEAR', label: 'Trời quang', advice: 'Thời tiết đẹp, thích hợp cho cả nhà đi dạo hoặc thăm người thân.' };
  }
  if (code <= 2) {
    return { kind: 'PARTLY_CLOUDY', label: 'Ít mây', advice: 'Trời dịu nhẹ, thuận lợi cho sinh hoạt ngoài trời.' };
  }
  if (code === 3) {
    return { kind: 'CLOUDY', label: 'Nhiều mây', advice: 'Trời mát mẻ có mây, phù hợp cho các buổi tụ họp gia đình.' };
  }
  if (code === 45 || code === 48) {
    return { kind: 'FOG', label: 'Sương mù nhẹ', advice: 'Di chuyển buổi sáng sớm chú ý tầm nhìn và giữ ấm.' };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { kind: 'RAIN', label: 'Có mưa', advice: 'Nhớ mang theo áo mưa hoặc ô khi ra ngoài cùng gia đình.' };
  }
  if (code >= 95) {
    return { kind: 'STORM', label: 'Mưa dông', advice: 'Có khả năng mưa dông, hạn chế di chuyển xa ngoài trời.' };
  }
  return { kind: 'CLOUDY', label: 'Có mây', advice: 'Theo dõi thêm thời tiết trước khi ra ngoài.' };
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m: number;
    relative_humidity_2m: number;
    weather_code: number;
    wind_speed_10m: number;
    time: string;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    relative_humidity_2m: number[];
    precipitation_probability: number[];
    weather_code: number[];
  };
  daily?: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    weather_code: number[];
  };
}

export async function fetchCityWeather(city: WeatherCity): Promise<WeatherSummary> {
  const { data } = await axios.get<OpenMeteoResponse>('https://api.open-meteo.com/v1/forecast', {
    params: {
      latitude: city.lat,
      longitude: city.lon,
      current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
      hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,weather_code',
      daily: 'temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max',
      timezone: 'Asia/Ho_Chi_Minh',
      forecast_days: 5,
    },
    timeout: 10_000,
  });

  const current = data.current;
  const meta = mapWmoCode(current?.weather_code ?? 3);

  const hourlyTimes = data.hourly?.time ?? [];
  const currentIsoHour = current?.time?.slice(0, 13) ?? '';
  let startIdx = hourlyTimes.findIndex(t => t.slice(0, 13) >= currentIsoHour);
  if (startIdx < 0) startIdx = 0;

  const hourly: HourlyForecast[] = [];
  for (let i = startIdx; i < Math.min(startIdx + 12, hourlyTimes.length); i += 1) {
    const wmo = data.hourly?.weather_code[i] ?? 3;
    hourly.push({
      time: hourlyTimes[i].slice(11, 16),
      temp: Math.round(data.hourly?.temperature_2m[i] ?? 0),
      humidity: Math.round(data.hourly?.relative_humidity_2m[i] ?? 0),
      rainProb: Math.round(data.hourly?.precipitation_probability[i] ?? 0),
      kind: mapWmoCode(wmo).kind,
    });
  }

  const dailyTimes = data.daily?.time ?? [];
  const daily: DailyForecast[] = dailyTimes.map((date, idx) => {
    const wmo = data.daily?.weather_code[idx] ?? 3;
    const dMeta = mapWmoCode(wmo);
    return {
      date,
      minTemp: Math.round(data.daily?.temperature_2m_min[idx] ?? 0),
      maxTemp: Math.round(data.daily?.temperature_2m_max[idx] ?? 0),
      rainProbMax: Math.round(data.daily?.precipitation_probability_max[idx] ?? 0),
      kind: dMeta.kind,
      label: dMeta.label,
    };
  });

  return {
    city,
    currentTemp: Math.round(current?.temperature_2m ?? 0),
    humidity: Math.round(current?.relative_humidity_2m ?? 0),
    windSpeed: Math.round(current?.wind_speed_10m ?? 0),
    kind: meta.kind,
    label: meta.label,
    advice: meta.advice,
    hourly,
    daily,
  };
}

interface IpWhoResponse {
  success?: boolean;
  city?: string;
  region?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
}

interface NominatimResponse {
  display_name?: string;
  address?: {
    road?: string;
    quarter?: string;
    suburb?: string;
    city_district?: string;
    town?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

function formatViAddress(addr?: NominatimResponse['address'], fallbackCity?: string): { short: string; detail: string } {
  if (!addr) {
    const base = fallbackCity || 'Vị trí của tôi';
    return { short: base, detail: base };
  }
  const ward = addr.quarter ?? addr.suburb;
  const district = addr.city_district ?? addr.town;
  const city = addr.city ?? addr.state ?? fallbackCity;
  const parts = [ward, district, city].filter((p): p is string => Boolean(p && p.trim().length > 0));
  const unique = parts.filter((p, idx) => parts.indexOf(p) === idx);
  const detail = unique.length > 0 ? unique.join(', ') : fallbackCity || 'Vị trí của tôi';
  const short = city ?? unique[unique.length - 1] ?? 'Vị trí của tôi';
  return { short, detail };
}

async function reverseGeocodeVi(lat: number, lon: number, fallbackCity?: string): Promise<{ short: string; detail: string }> {
  try {
    const { data } = await axios.get<NominatimResponse>('https://nominatim.openstreetmap.org/reverse', {
      params: { lat, lon, format: 'json', 'accept-language': 'vi' },
      headers: { 'User-Agent': 'FamoraApp/1.0 (https://famora.vn)' },
      timeout: 5000,
    });
    return formatViAddress(data.address, fallbackCity);
  } catch {
    const base = fallbackCity || 'Vị trí của tôi';
    return { short: base, detail: base };
  }
}

interface DeviceLocationNative {
  getCurrentPosition?: () => Promise<{ latitude: number; longitude: number }>;
}

async function tryDeviceCoords(): Promise<{ lat: number; lon: number } | null> {
  const nativeLoc = NativeModules.DeviceLocation as DeviceLocationNative | undefined;
  if (!nativeLoc?.getCurrentPosition) return null;

  if (Platform.OS === 'android') {
    try {
      const res = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      ]);
      const fineOk = res[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED;
      const coarseOk = res[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED;
      if (!fineOk && !coarseOk) return null;
    } catch {
      return null;
    }
  }

  try {
    const pos = await nativeLoc.getCurrentPosition();
    if (typeof pos?.latitude === 'number' && typeof pos?.longitude === 'number') {
      return { lat: pos.latitude, lon: pos.longitude };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolves the user's current city: uses real Android GPS (`DeviceLocation` native module)
 * when available/permitted, and falls back to IP geolocation only if GPS is unavailable.
 */
export async function detectCurrentLocationCity(): Promise<WeatherCity> {
  const coords = await tryDeviceCoords();
  if (coords) {
    const addr = await reverseGeocodeVi(coords.lat, coords.lon);
    return {
      id: 'my-location',
      name: addr.short,
      addressDetail: addr.detail,
      source: 'gps',
      lat: coords.lat,
      lon: coords.lon,
    };
  }

  const { data } = await axios.get<IpWhoResponse>('https://ipwho.is/', { timeout: 6000 });
  if (data.success && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
    const fallback = [data.city, data.region].filter(Boolean).join(', ');
    const addr = await reverseGeocodeVi(data.latitude, data.longitude, data.city ?? fallback);
    return {
      id: 'my-location',
      name: addr.short,
      addressDetail: addr.detail,
      source: 'ip',
      lat: data.latitude,
      lon: data.longitude,
    };
  }
  throw new Error('Không xác định được vị trí hiện tại');
}

interface OpenMeteoGeoResult {
  id: number;
  name: string;
  admin1?: string;
  admin2?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export async function searchWeatherCities(query: string): Promise<WeatherCity[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const { data } = await axios.get<{ results?: OpenMeteoGeoResult[] }>(
    'https://geocoding-api.open-meteo.com/v1/search',
    {
      params: { name: q, count: 6, language: 'vi', format: 'json' },
      timeout: 6000,
    },
  );
  return (data.results ?? []).map(item => {
    const parts = [item.name, item.admin2, item.admin1].filter((p): p is string => Boolean(p));
    const unique = parts.filter((p, i) => parts.indexOf(p) === i);
    return {
      id: `geo-${item.id}`,
      name: item.name,
      addressDetail: unique.join(', '),
      source: 'manual',
      lat: item.latitude,
      lon: item.longitude,
    };
  });
}

let cachedMyWeather: WeatherSummary | null = null;

export async function getMyLocationWeather(forceRefresh = false): Promise<WeatherSummary> {
  if (cachedMyWeather && !forceRefresh) {
    return cachedMyWeather;
  }
  const city = await detectCurrentLocationCity();
  const summary = await fetchCityWeather(city);
  cachedMyWeather = summary;
  return summary;
}
