import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { EventType, IsoDate, PersonGender } from '../../shared/types/domain';

export type MainTabParamList = {
  Home: undefined;
  Calendar: { date?: IsoDate; tab?: 'MONTH' | 'UPCOMING' | 'HOLIDAYS'; scope?: 'FAMILY' | 'PERSONAL' } | undefined;
  Families: undefined;
  Utilities: { section?: 'WEATHER' | 'RITUALS' } | undefined;
  Profile: undefined;
};

export type AdminTabParamList = {
  AdminOverview: undefined;
  AdminFeedback: undefined;
  AdminUsers: undefined;
  AdminProfile: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: { initialEmail?: string } | undefined;
  Main: NavigatorScreenParams<MainTabParamList>;
  AdminMain: NavigatorScreenParams<AdminTabParamList>;
  FamilyDetail: { familyId: string };
  FamilyMembers: { familyId: string };
  FamilyTree: { familyId: string };
  /** With familyId: edit that family instead of creating one. */
  CreateFamily: { familyId?: string } | undefined;
  AddPerson: {
    familyId: string;
    personId?: string;
    presetFatherId?: string;
    presetMotherId?: string;
    presetSpouseId?: string;
    presetGender?: PersonGender;
    childIdToLinkParent?: string;
  };
  InviteMember: { familyId: string };
  EventDetail: { eventId: string; date: IsoDate; familyId?: string };
  /** With eventId: edit that event instead of creating one. */
  CreateEvent:
    | {
        date?: IsoDate;
        eventId?: string;
        familyId?: string;
        title?: string;
        type?: EventType;
        lockDate?: boolean;
      }
    | undefined;
  RitualDetail: { ritualId: string };
  /** Trợ lý Famora: chat about the active family. */
  Assistant: undefined;
  /** Prayer text and offering tray written by the assistant for one event. */
  RitualGuide: { familyId: string; eventId: string };
  /** How two people of the tree address each other; toId preselects B. */
  Kinship: { familyId: string; toId?: string };
  HolidayDetail: { holidayKey: string; solarDate?: IsoDate; lunarLabel?: string; daysAway?: number };
  Notifications: undefined;
  Settings: undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
  LegalDocument: { doc: 'privacy' | 'terms' };
  Feedback: undefined;
  DeleteAccount: undefined;
};

export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

export type TabScreenProps<T extends keyof MainTabParamList> = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
