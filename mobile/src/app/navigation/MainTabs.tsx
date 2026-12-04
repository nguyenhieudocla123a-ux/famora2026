import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, Compass, House, Lock, type LucideIcon, Plus, UserRound, Users, X } from 'lucide-react-native';
import { AppText } from '../../shared/ui';
import { useKeyboardHeight } from '../../shared/ui/useKeyboardHeight';
import { fonts, radius, spacing, usePreferences } from '../../shared/theme';
import { playSound } from '../../shared/sound/soundEngine';
import { todayVn } from '../../shared/utils/date';
import { useSession } from '../session/SessionContext';
import { HomeScreen } from '../../features/home/screens/HomeScreen';
import { CalendarScreen } from '../../features/calendar/screens/CalendarScreen';
import { FamilyListScreen } from '../../features/family/screens/FamilyListScreen';
import { UtilitiesScreen } from '../../features/utilities/screens/UtilitiesScreen';
import { ProfileScreen } from '../../features/profile/screens/ProfileScreen';
import type { MainTabParamList, RootStackParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_ICONS: Record<keyof MainTabParamList, LucideIcon> = {
  Home: House,
  Calendar: CalendarDays,
  Families: Users,
  Utilities: Compass,
  Profile: UserRound,
};

const TAB_LABEL_KEYS: Record<keyof MainTabParamList, 'tabHome' | 'tabCalendar' | 'tabFamilies' | 'tabUtilities' | 'tabProfile'> = {
  Home: 'tabHome',
  Calendar: 'tabCalendar',
  Families: 'tabFamilies',
  Utilities: 'tabUtilities',
  Profile: 'tabProfile',
};

function FloatingTabItem({
  routeName,
  label,
  focused,
  onPress,
}: {
  routeName: keyof MainTabParamList;
  label: string;
  focused: boolean;
  onPress: () => void;
}) {
  const Icon = TAB_ICONS[routeName];
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);

  useEffect(() => {
    if (focused && !reduce) {
      scale.value = 0.88;
      scale.value = withSpring(1, { damping: 12, stiffness: 220 });
    }
  }, [focused, reduce, scale]);

  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const { palette } = usePreferences();
  const tint = focused ? palette.primary : palette.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      style={[styles.item, focused && { backgroundColor: palette.primarySoft }]}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
    >
      <Animated.View style={[styles.itemInner, anim]}>
        <Icon color={tint} size={20} strokeWidth={focused ? 2.3 : 1.9} />
        <AppText style={[styles.label, { color: tint }]} numberOfLines={1} maxFontSizeMultiplier={1}>
          {label}
        </AppText>
      </Animated.View>
    </Pressable>
  );
}

function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const { t, palette, themeMode, appTheme } = usePreferences();
  const { activeFamily, personalCalendar } = useSession();
  const [quickOpen, setQuickOpen] = useState(false);
  const today = todayVn();
  const bottomPad = Math.max(insets.bottom, spacing.sm);
  const glassBg =
    appTheme === 'dem_huyen'
      ? 'rgba(24, 32, 44, 0.96)'
      : themeMode === 'dark'
        ? 'rgba(43, 22, 27, 0.96)'
        : 'rgba(255, 255, 255, 0.98)';
  const glassBorder = themeMode === 'dark' ? 'rgba(255, 235, 220, 0.14)' : palette.border;

  if (keyboardHeight > 0 && !quickOpen) {
    return null;
  }

  const rootNav = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();

  const addFamilyEvent = () => {
    playSound('tap');
    setQuickOpen(false);
    if (activeFamily) {
      rootNav?.navigate('CreateEvent', { date: today, familyId: activeFamily.id });
    } else {
      rootNav?.navigate('CreateFamily');
    }
  };

  const addPersonalEvent = () => {
    playSound('tap');
    setQuickOpen(false);
    rootNav?.navigate('CreateEvent', {
      date: today,
      familyId: personalCalendar?.id,
    });
  };

  return (
    <>
      <View
        style={[styles.barWrap, { paddingBottom: bottomPad }]}
        pointerEvents="box-none"
      >
        <View style={[styles.pillBar, { backgroundColor: glassBg, borderColor: glassBorder }]}>
          {state.routes.map((route, idx) => {
            const name = route.name as keyof MainTabParamList;
            const focused = state.index === idx;
            return (
              <FloatingTabItem
                key={route.key}
                routeName={name}
                label={t(TAB_LABEL_KEYS[name])}
                focused={focused}
                onPress={() => {
                  playSound('tab', 0.8);
                  const event = navigation.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented) {
                    navigation.navigate(route.name);
                  }
                }}
              />
            );
          })}
        </View>

        <Pressable
          onPress={() => {
            playSound('tap', 0.8);
            setQuickOpen(open => !open);
          }}
          style={({ pressed }) => [
            styles.plusCircle,
            { backgroundColor: palette.primary },
            pressed && styles.plusPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Thêm nhanh sự kiện gia đình hoặc cá nhân"
        >
          {quickOpen ? (
            <X size={25} color={palette.textOnPrimary} strokeWidth={2.5} />
          ) : (
            <Plus size={27} color={palette.textOnPrimary} strokeWidth={2.6} />
          )}
        </Pressable>
      </View>

      <Modal visible={quickOpen} transparent animationType="fade" onRequestClose={() => setQuickOpen(false)}>
        <View style={[styles.quickScrim, { backgroundColor: palette.scrim }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setQuickOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Đóng menu thêm nhanh"
          />

          <View style={[styles.quickMenu, { bottom: bottomPad + 70 }]}>
            <Pressable
              onPress={addFamilyEvent}
              style={({ pressed }) => [
                styles.quickItem,
                { backgroundColor: palette.surface, borderColor: palette.border },
                pressed && styles.plusPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Thêm sự kiện vào lịch gia đình"
            >
              <View style={[styles.quickIcon, { backgroundColor: palette.primarySoft }]}>
                <Users size={20} color={palette.primary} />
              </View>
              <View style={styles.quickTextWrap}>
                <AppText variant="bodyStrong" color={palette.text}>
                  Thêm lịch gia đình
                </AppText>
                <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                  {activeFamily ? activeFamily.name : 'Chưa có gia đình · Chạm để tạo'}
                </AppText>
              </View>
            </Pressable>

            <Pressable
              onPress={addPersonalEvent}
              style={({ pressed }) => [
                styles.quickItem,
                { backgroundColor: palette.surface, borderColor: palette.border },
                pressed && styles.plusPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Thêm sự kiện vào lịch cá nhân"
            >
              <View style={[styles.quickIcon, { backgroundColor: palette.goldSoft }]}>
                <Lock size={20} color={palette.goldText} />
              </View>
              <View style={styles.quickTextWrap}>
                <AppText variant="bodyStrong" color={palette.text}>
                  Thêm lịch cá nhân
                </AppText>
                <AppText variant="caption" color={palette.textSecondary} numberOfLines={1}>
                  Riêng tư — chỉ mình bạn nhìn thấy
                </AppText>
              </View>
            </Pressable>
          </View>

          <Pressable
            onPress={() => {
              playSound('tap', 0.5);
              setQuickOpen(false);
            }}
            style={[
              styles.plusCloseFloating,
              { bottom: bottomPad, right: spacing.md, backgroundColor: palette.surface, borderColor: palette.border },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Đóng"
          >
            <X size={24} color={palette.text} strokeWidth={2.4} />
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

const renderFloatingTabBar = (props: BottomTabBarProps) => <FloatingTabBar {...props} />;

/** Floating glass pill bar + quick-add (+) button on the right. */
export function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={renderFloatingTabBar}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Calendar" component={CalendarScreen} />
      <Tab.Screen name="Families" component={FamilyListScreen} />
      <Tab.Screen name="Utilities" component={UtilitiesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  barWrap: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pillBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
    padding: 5,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  item: {
    flex: 1,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  label: {
    fontFamily: fonts.sansMedium,
    fontSize: 11,
    lineHeight: 14,
  },
  plusCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  plusPressed: { opacity: 0.85 },
  quickScrim: {
    flex: 1,
  },
  quickMenu: {
    position: 'absolute',
    right: spacing.md,
    width: 276,
    gap: spacing.sm,
  },
  quickItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  quickIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTextWrap: {
    flex: 1,
    gap: 2,
  },
  plusCloseFloating: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
  },
});
