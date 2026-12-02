import React, { useEffect, useState } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { NavigationContainer, DefaultTheme, Theme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider } from 'react-redux';
import { store, useAppDispatch } from './src/app/store';
import { SessionProvider } from './src/app/session/SessionContext';
import { RootNavigator } from './src/app/navigation/RootNavigator';
import { navigationRef } from './src/app/navigation/navigationRef';
import { AssistantBubble } from './src/features/assistant/components/AssistantBubble';
import { bootstrap, sessionExpired } from './src/features/auth/authSlice';
import { apiClient } from './src/shared/api/client';
import { PreferencesProvider, usePreferences } from './src/shared/theme';

/** Starts the session once: restore it from the secure store, and listen for it expiring. */
function SessionBoot() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    apiClient.onSessionExpired(() => dispatch(sessionExpired()));
    dispatch(bootstrap());
  }, [dispatch]);
  return null;
}

function AppShell() {
  const { themeMode, palette } = usePreferences();
  const [routeName, setRouteName] = useState<string | undefined>(undefined);
  const theme: Theme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: palette.primary,
      background: palette.background,
      card: palette.background,
      text: palette.text,
      border: palette.border,
      notification: palette.primary,
    },
  };
  return (
    <>
      <StatusBar barStyle={themeMode === 'dark' ? 'light-content' : 'dark-content'} />
      <SessionBoot />
      <SessionProvider>
        <NavigationContainer
          ref={navigationRef}
          theme={theme}
          onReady={() => setRouteName(navigationRef.getCurrentRoute()?.name)}
          onStateChange={() => setRouteName(navigationRef.getCurrentRoute()?.name)}
        >
          <RootNavigator />
        </NavigationContainer>
        {/* above every screen: the assistant's chat bubble */}
        <AssistantBubble routeName={routeName} />
      </SessionProvider>
    </>
  );
}

function App() {
  return (
    <Provider store={store}>
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <PreferencesProvider>
            <AppShell />
          </PreferencesProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Provider>
  );
}

export default App;

const styles = StyleSheet.create({ root: { flex: 1 } });
