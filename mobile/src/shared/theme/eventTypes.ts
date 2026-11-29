import {
  Cake,
  Flag,
  Flame,
  Heart,
  type LucideIcon,
  Star,
  Users,
} from 'lucide-react-native';
import { EventType } from '../types/domain';

export interface EventTypeStyle {
  label: string;
  icon: LucideIcon;
  color: string;
  soft: string;
}

/**
 * Distinct warm lacquer colours for each event type so chips stand out clearly on dark glass.
 */
export const eventTypeStyles: Record<EventType, EventTypeStyle> = {
  BIRTHDAY: { label: 'Sinh nhật', icon: Cake, color: '#FFD97D', soft: '#543A14' },
  DEATH_ANNIVERSARY: { label: 'Ngày giỗ', icon: Flame, color: '#F5C469', soft: '#472E1A' },
  WEDDING_ANNIVERSARY: { label: 'Kỷ niệm cưới', icon: Heart, color: '#FFABB3', soft: '#59222E' },
  FAMILY_EVENT: { label: 'Sự kiện gia đình', icon: Users, color: '#8AE6A2', soft: '#1F4A2F' },
  IMPORTANT_DAY: { label: 'Ngày quan trọng', icon: Star, color: '#A3CEFF', soft: '#213B5C' },
  HOLIDAY: { label: 'Ngày lễ', icon: Flag, color: '#FFB0A6', soft: '#612525' },
};

export const eventTypeOrder: EventType[] = [
  'BIRTHDAY',
  'DEATH_ANNIVERSARY',
  'WEDDING_ANNIVERSARY',
  'FAMILY_EVENT',
  'IMPORTANT_DAY',
  'HOLIDAY',
];
