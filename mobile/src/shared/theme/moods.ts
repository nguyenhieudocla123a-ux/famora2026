import { EventType } from '../types/domain';

export type DayMood = 'ordinary' | 'birthday' | 'wedding' | 'holiday' | 'memorial';

export type AmbientEffect = 'none' | 'petals' | 'candle';
export type SoundCue = 'mo' | 'chime' | 'bell';

export interface MoodStyle {
  band: string;
  onBand: string;
  onBandMuted: string;
  binding: string;
  onBinding: string;
  petal: string;
  effect: AmbientEffect;
  sound: SoundCue;
  label?: string;
}

export const moods: Record<DayMood, MoodStyle> = {
  ordinary: { band: '#33191F', onBand: '#FAF2E8', onBandMuted: '#CBB8AD', binding: '#A8352B', onBinding: '#FAF2E8', petal: '#E5A93B', effect: 'none', sound: 'mo' },
  birthday: { band: '#3B2B14', onBand: '#FAF2E8', onBandMuted: '#D6C2A5', binding: '#E5A93B', onBinding: '#1A0D10', petal: '#F29F3D', effect: 'petals', sound: 'chime', label: 'Sinh nhật' },
  wedding: { band: '#421E25', onBand: '#FAF2E8', onBandMuted: '#DEC4C8', binding: '#A8352B', onBinding: '#FAF2E8', petal: '#F59CA3', effect: 'petals', sound: 'chime', label: 'Kỷ niệm cưới' },
  holiday: { band: '#451E1E', onBand: '#FAF2E8', onBandMuted: '#DEC4C4', binding: '#A8352B', onBinding: '#FAF2E8', petal: '#F29F3D', effect: 'petals', sound: 'chime', label: 'Ngày lễ' },
  memorial: { band: '#2B221F', onBand: '#FAF2E8', onBandMuted: '#CFC0B8', binding: '#2B221F', onBinding: '#FAF2E8', petal: '#E5A93B', effect: 'candle', sound: 'bell', label: 'Ngày giỗ' },
};

const PRIORITY: { type: EventType; mood: DayMood }[] = [
  { type: 'DEATH_ANNIVERSARY', mood: 'memorial' },
  { type: 'HOLIDAY', mood: 'holiday' },
  { type: 'WEDDING_ANNIVERSARY', mood: 'wedding' },
  { type: 'BIRTHDAY', mood: 'birthday' },
];

export function moodOf(types: EventType[]): DayMood {
  return PRIORITY.find(p => types.includes(p.type))?.mood ?? 'ordinary';
}
