import React, { useEffect, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { fonts, usePreferences } from '../../shared/theme';
import { useAppSelector } from '../store';
import { SplashScreen } from '../../features/auth/screens/SplashScreen';
import { LoginScreen } from '../../features/auth/screens/LoginScreen';
import { RegisterScreen } from '../../features/auth/screens/RegisterScreen';
import { ForgotPasswordScreen } from '../../features/auth/screens/ForgotPasswordScreen';
import { FamilyDetailScreen } from '../../features/family/screens/FamilyDetailScreen';
import { FamilyMembersScreen } from '../../features/family/screens/FamilyMembersScreen';
import { FamilyTreeScreen } from '../../features/family/screens/FamilyTreeScreen';
import { CreateFamilyScreen } from '../../features/family/screens/CreateFamilyScreen';
import { InviteMemberScreen } from '../../features/family/screens/InviteMemberScreen';
import { AddPersonScreen } from '../../features/family/screens/AddPersonScreen';
import { EventDetailScreen } from '../../features/calendar/screens/EventDetailScreen';
import { CreateEventScreen } from '../../features/calendar/screens/CreateEventScreen';
import { RitualDetailScreen } from '../../features/utilities/screens/RitualDetailScreen';
import { HolidayDetailScreen } from '../../features/utilities/screens/HolidayDetailScreen';
import { NotificationCenterScreen, renderMarkAllRead } from '../../features/notification/screens/NotificationCenterScreen';
import { AssistantScreen } from '../../features/assistant/screens/AssistantScreen';
import { RitualGuideScreen } from '../../features/assistant/screens/RitualGuideScreen';
import { KinshipScreen } from '../../features/assistant/screens/KinshipScreen';
import { SettingsScreen } from '../../features/profile/screens/SettingsScreen';
import { EditProfileScreen } from '../../features/profile/screens/EditProfileScreen';
import { ChangePasswordScreen } from '../../features/profile/screens/ChangePasswordScreen';
import { LegalDocumentScreen } from '../../features/profile/screens/LegalDocumentScreen';
import { FeedbackScreen } from '../../features/profile/screens/FeedbackScreen';
import { DeleteAccountScreen } from '../../features/profile/screens/DeleteAccountScreen';
import { MainTabs } from './MainTabs';
import { AdminTabs } from './AdminTabs';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/** The splash stays at least this long, so a fast start does not flash. */
const SPLASH_MS = 1200;

export function RootNavigator() {
  const { palette, t } = usePreferences();
  const status = useAppSelector(s => s.auth.status);
  const user = useAppSelector(s => s.auth.user);
  const [minSplash, setMinSplash] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setMinSplash(false), SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  // while booting, the stored refresh token is being exchanged for a session
  const booting = minSplash || status === 'booting';
  const signedIn = status === 'signedIn';
  const isAdmin = user?.systemRole === 'ADMIN';

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: palette.background },
        headerShadowVisible: false,
        headerTintColor: palette.primary,
        headerTitleStyle: { fontFamily: fonts.heading, fontSize: 20, color: palette.text },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: palette.background },
      }}
    >
      {booting ? (
        <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
      ) : !signedIn ? (
        <Stack.Group screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        </Stack.Group>
      ) : isAdmin ? (
        <>
          <Stack.Screen name="AdminMain" component={AdminTabs} options={{ headerShown: false }} />
          <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: t('navSettings') }} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: t('navEditProfile') }} />
          <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ title: t('navChangePassword') }} />
        </>
      ) : (
        <>
          <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen name="FamilyDetail" component={FamilyDetailScreen} options={{ title: t('navFamilyDetail') }} />
          <Stack.Screen name="FamilyMembers" component={FamilyMembersScreen} options={{ title: t('navFamilyMembers') }} />
          <Stack.Screen name="FamilyTree" component={FamilyTreeScreen} options={{ title: t('navFamilyTree') }} />
          <Stack.Screen name="CreateFamily" component={CreateFamilyScreen} options={{ title: t('navCreateFamily') }} />
          <Stack.Screen name="InviteMember" component={InviteMemberScreen} options={{ title: t('navInviteMember') }} />
          <Stack.Screen name="AddPerson" component={AddPersonScreen} options={{ title: t('navAddPerson') }} />
          <Stack.Screen name="EventDetail" component={EventDetailScreen} options={{ title: t('navEventDetail') }} />
          <Stack.Screen name="CreateEvent" component={CreateEventScreen} options={{ title: t('navCreateEvent') }} />
          <Stack.Screen name="RitualDetail" component={RitualDetailScreen} options={{ headerShown: false }} />
          <Stack.Screen name="HolidayDetail" component={HolidayDetailScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Notifications" component={NotificationCenterScreen} options={{ title: t('navNotifications'), headerRight: renderMarkAllRead }} />
          <Stack.Screen name="Assistant" component={AssistantScreen} options={{ title: t('navAssistant') }} />
          <Stack.Screen name="RitualGuide" component={RitualGuideScreen} options={{ title: t('navRitualGuide') }} />
          <Stack.Screen name="Kinship" component={KinshipScreen} options={{ title: t('navKinship') }} />
          <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: t('navSettings') }} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: t('navEditProfile') }} />
          <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ title: t('navChangePassword') }} />
          <Stack.Screen name="Feedback" component={FeedbackScreen} options={{ title: t('navFeedback') }} />
          <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} options={{ title: t('navDeleteAccount') }} />
        </>
      )}
      {!booting && (
        <Stack.Screen
          name="LegalDocument"
          component={LegalDocumentScreen}
          options={({ route }) => ({
            title: route.params.doc === 'privacy' ? t('navPrivacyPolicy') : t('navTerms'),
          })}
        />
      )}
    </Stack.Navigator>
  );
}
