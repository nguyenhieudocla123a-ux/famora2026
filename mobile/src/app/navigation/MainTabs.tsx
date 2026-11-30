import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, Compass, House, type LucideIcon, UserRound, Users } from 'lucide-react-native';
import { AppText } from '../../shared/ui';
import { colors, fonts, radius, spacing, usePreferences } from '../../shared/theme';
import { playSound } from '../../shared/sound/soundEngine';
import { todayVn } from '../../shared/utils/date';
import { HomeScreen } from '../../features/home/screens/HomeScreen';
import { CalendarScreen } from '../../features/calendar/screens/CalendarScreen';
import { FamilyListScreen } from '../../features/family/screens/FamilyListScreen';
import { UtilitiesScreen } from '../../features/utilities/screens/UtilitiesScreen';
import { ProfileScreen } from '../../features/profile/screens/ProfileScreen';
import type { MainTabParamList } from './types';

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
  const { t, palette, themeMode } = usePreferences();
  const today = todayVn();
  const todayDay = Number(today.slice(8, 10));
  const glassBg = themeMode === 'dark' ? 'rgba(43, 22, 27, 0.92)' : 'rgba(255, 253, 248, 0.95)';
  const glassBorder = themeMode === 'dark' ? 'rgba(255, 235, 220, 0.14)' : palette.border;

  return (
    <View
      style={[styles.barWrap, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}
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
                playSound('tab', 0.55);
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
          playSound('tab', 0.6);
          navigation.navigate('Calendar', { date: today });
        }}
        style={({ pressed }) => [
          styles.todayCircle,
          { backgroundColor: glassBg, borderColor: glassBorder },
          pressed && { opacity: 0.8 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Về hôm nay"
      >
        <View style={[styles.todayInner, { borderColor: palette.text }]}>
          <View style={[styles.todayTopBand, { backgroundColor: palette.primary }]} />
          <AppText style={[styles.todayNum, { color: palette.text }]} maxFontSizeMultiplier={1}>
            {todayDay}
          </AppText>
        </View>
      </Pressable>
    </View>
  );
}

const renderFloatingTabBar = (props: BottomTabBarProps) => <FloatingTabBar {...props} />;

/** Floating glass pill bar + quick-jump Today circle on the right. */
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
    backgroundColor: 'rgba(43, 22, 27, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 235, 220, 0.14)',
    borderRadius: radius.pill,
    padding: 5,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.35,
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
  todayCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(43, 22, 27, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 235, 220, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  todayInner: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 1.8,
    borderColor: colors.text,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayTopBand: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    backgroundColor: colors.primary,
  },
  todayNum: {
    fontFamily: fonts.display,
    fontSize: 12,
    lineHeight: 15,
    color: colors.text,
    marginTop: 4,
  },
});
