import React from 'react';
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LayoutDashboard, type LucideIcon, MessageSquareWarning, UserRound, Users } from 'lucide-react-native';
import { useKeyboardHeight } from '../../shared/ui/useKeyboardHeight';
import { usePreferences } from '../../shared/theme';
import { useGetAdminOverviewQuery } from '../../features/admin/api/adminApi';
import { AdminDashboardScreen } from '../../features/admin/screens/AdminDashboardScreen';
import { ProfileScreen } from '../../features/profile/screens/ProfileScreen';
import { CurvedTabBar, type CurvedTabItemConfig } from './CurvedTabBar';
import type { AdminTabParamList } from './types';

const Tab = createBottomTabNavigator<AdminTabParamList>();

const ADMIN_ICONS: Record<keyof AdminTabParamList, LucideIcon> = {
  AdminOverview: LayoutDashboard,
  AdminFeedback: MessageSquareWarning,
  AdminUsers: Users,
  AdminProfile: UserRound,
};

const ADMIN_LABEL_KEYS: Record<
  keyof AdminTabParamList,
  'adminTabOverview' | 'adminTabFeedback' | 'adminTabUsers' | 'tabProfile'
> = {
  AdminOverview: 'adminTabOverview',
  AdminFeedback: 'adminTabFeedback',
  AdminUsers: 'adminTabUsers',
  AdminProfile: 'tabProfile',
};

function AdminTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const { t } = usePreferences();
  const { data: overview } = useGetAdminOverviewQuery();
  const newCount = overview?.newFeedbackCount ?? 0;

  if (keyboardHeight > 0) {
    return null;
  }

  const items: CurvedTabItemConfig[] = state.routes.map(route => {
    const name = route.name as keyof AdminTabParamList;
    return {
      key: route.key,
      routeName: route.name,
      label: t(ADMIN_LABEL_KEYS[name]),
      icon: ADMIN_ICONS[name],
      badgeCount: name === 'AdminFeedback' ? newCount : 0,
    };
  });

  return (
    <CurvedTabBar
      items={items}
      activeIndex={state.index}
      bottomInset={insets.bottom}
      onSelect={idx => {
        const route = state.routes[idx];
        const focused = state.index === idx;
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
}

const renderAdminTabBar = (props: BottomTabBarProps) => <AdminTabBar {...props} />;

function OverviewTab({ navigation }: { navigation: { navigate: (name: keyof AdminTabParamList) => void } }) {
  return (
    <AdminDashboardScreen
      fixedTab="OVERVIEW"
      onOpenFeedback={() => navigation.navigate('AdminFeedback')}
      onOpenUsers={() => navigation.navigate('AdminUsers')}
    />
  );
}

function FeedbackTab() {
  return <AdminDashboardScreen fixedTab="FEEDBACK" />;
}

function UsersTab() {
  return <AdminDashboardScreen fixedTab="USERS" />;
}

/** Dedicated bottom-tab workspace for system administrators (completely separate from regular family user tabs). */
export function AdminTabs() {
  return (
    <Tab.Navigator tabBar={renderAdminTabBar} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="AdminOverview" component={OverviewTab} />
      <Tab.Screen name="AdminFeedback" component={FeedbackTab} />
      <Tab.Screen name="AdminUsers" component={UsersTab} />
      <Tab.Screen name="AdminProfile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
