import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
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

const FAB = 56;
const FAB_EDGE = 14;
/** Pill bar height (48 item + 2*5 padding + border). */
const BAR_H = 60;

/** Where the user last left the "+" button; kept for the whole app session. */
let savedFab: { right: boolean; y: number } | null = null;

/**
 * Quick-add "+" floating above the tab bar. Drag it anywhere; on release it snaps to the
 * nearest side. Tap opens the quick-add menu next to wherever it sits.
 */
function QuickAddFab({
  open,
  onToggle,
  onMoved,
}: {
  open: boolean;
  onToggle: () => void;
  onMoved: (pos: { right: boolean; y: number }) => void;
}) {
  const { palette } = usePreferences();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const bottomPad = Math.max(insets.bottom, spacing.sm);

  const minY = insets.top + 80;
  const maxY = height - bottomPad - BAR_H - 12 - FAB;
  const rightX = width - FAB - FAB_EDGE;
  const start = savedFab ?? { right: true, y: maxY };

  const x = useSharedValue(start.right ? rightX : FAB_EDGE);
  const y = useSharedValue(Math.min(Math.max(start.y, minY), maxY));
  const sx = useSharedValue(0);
  const sy = useSharedValue(0);
  const scale = useSharedValue(1);

  // stay on screen after rotation / size change
  useEffect(() => {
    const right = x.value > width / 2 - FAB / 2;
    x.value = right ? rightX : FAB_EDGE;
    y.value = Math.min(Math.max(y.value, minY), maxY);
    const pos = { right, y: y.value };
    savedFab = pos;
    onMoved(pos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, rightX, minY, maxY]);

  const remember = (right: boolean, yy: number) => {
    savedFab = { right, y: yy };
    onMoved(savedFab);
    playSound('tap', 0.4);
  };

  const pan = Gesture.Pan()
    .minDistance(6)
    .onStart(() => {
      sx.value = x.value;
      sy.value = y.value;
      scale.value = withTiming(1.08, { duration: 160 });
    })
    .onUpdate(e => {
      x.value = sx.value + e.translationX;
      y.value = Math.min(Math.max(sy.value + e.translationY, minY), maxY);
    })
    .onEnd(e => {
      const right = x.value + FAB / 2 + e.velocityX * 0.08 > width / 2;
      x.value = withSpring(right ? rightX : FAB_EDGE, { damping: 26, stiffness: 160, overshootClamping: true });
      scale.value = withTiming(1, { duration: 180 });
      runOnJS(remember)(right, y.value);
    });

  const tap = Gesture.Tap().onEnd(() => {
    scale.value = withSequence(withTiming(0.94, { duration: 90 }), withTiming(1, { duration: 160 }));
    runOnJS(onToggle)();
  });

  const posStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <Animated.View
        style={[styles.fab, { backgroundColor: palette.primary, shadowColor: palette.primary }, posStyle]}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Thêm nhanh sự kiện gia đình hoặc cá nhân"
        accessibilityHint="Kéo để đổi chỗ nút"
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={onToggle}
      >
        {open ? (
          <X size={25} color={palette.textOnPrimary} strokeWidth={2.5} />
        ) : (
          <Plus size={27} color={palette.textOnPrimary} strokeWidth={2.6} />
        )}
      </Animated.View>
    </GestureDetector>
  );
}

function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const { t, palette, themeMode, appTheme } = usePreferences();
  const { activeFamily, personalCalendar } = useSession();
  const [quickOpen, setQuickOpen] = useState(false);
  const [fabPos, setFabPos] = useState(savedFab ?? { right: true, y: 0 });
  const { height: screenH } = useWindowDimensions();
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

      </View>

      <QuickAddFab
        open={quickOpen}
        onMoved={setFabPos}
        onToggle={() => {
          playSound('tap', 0.8);
          setQuickOpen(o => !o);
        }}
      />

      <Modal
        visible={quickOpen}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setQuickOpen(false)}
      >
        <View style={[styles.quickScrim, { backgroundColor: palette.scrim }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setQuickOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Đóng menu thêm nhanh"
          />

          <View
            style={[
              styles.quickMenu,
              fabPos.right ? { right: spacing.md } : { left: spacing.md },
              fabPos.y > screenH / 2
                ? { bottom: screenH - fabPos.y + 10 }
                : { top: fabPos.y + FAB + 10 },
            ]}
          >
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
              {
                top: fabPos.y,
                left: fabPos.right ? undefined : FAB_EDGE,
                right: fabPos.right ? FAB_EDGE : undefined,
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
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

/** Floating glass pill bar + a draggable quick-add (+) button above it. */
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
  fab: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: FAB,
    height: FAB,
    borderRadius: FAB / 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 12,
    shadowOpacity: 0.45,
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
