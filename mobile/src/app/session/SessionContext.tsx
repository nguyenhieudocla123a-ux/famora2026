import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { FamilySummary, UserProfile } from '../../shared/types/domain';
import { setMusicEnabled, setSoundEnabled } from '../../shared/sound/soundEngine';
import { useAppDispatch, useAppSelector } from '../store';
import { logout } from '../../features/auth/authSlice';
import { useGetFamiliesQuery } from '../../features/family/api/familyApi';
import { useGetUnreadCountQuery } from '../../features/notification/api/notificationApi';
import { useNotificationSocket } from '../../features/notification/realtime/useNotificationSocket';

interface SessionValue {
  user: UserProfile | null;
  families: FamilySummary[];
  familiesLoading: boolean;
  activeFamily: FamilySummary | null;
  unreadCount: number;
  signOut: () => void;
  setActiveFamily: (id: string) => void;
  soundOn: boolean;
  toggleSound: () => void;
  musicOn: boolean;
  toggleMusic: () => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const { user, status } = useAppSelector(s => s.auth);
  const { data: families = [], isLoading: familiesLoading } = useGetFamiliesQuery(undefined, {
    skip: status !== 'signedIn',
  });
  const [activeFamilyId, setActiveFamilyId] = useState<string | null>(null);
  const signedIn = status === 'signedIn';
  const { data: unreadCount = 0 } = useGetUnreadCountQuery(undefined, { skip: !signedIn });
  useNotificationSocket(signedIn);

  const [soundOn, setSoundOn] = useState(true);
  const [musicOn, setMusicOn] = useState(true);
  const [appActive, setAppActive] = useState(() => AppState.currentState === 'active');

  const toggleSound = useCallback(() => setSoundOn(on => !on), []);
  const toggleMusic = useCallback(() => setMusicOn(on => !on), []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      setAppActive(next === 'active');
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    setSoundEnabled(soundOn);
  }, [soundOn]);

  useEffect(() => {
    // Play warm background music while app is in foreground and both sound & music are enabled
    setMusicEnabled(appActive && soundOn && musicOn);
  }, [appActive, soundOn, musicOn]);

  const signOut = useCallback(() => {
    setActiveFamilyId(null);
    dispatch(logout());
  }, [dispatch]);

  const activeFamily = families.find(f => f.id === activeFamilyId) ?? families[0] ?? null;

  const value = useMemo<SessionValue>(
    () => ({
      user,
      families,
      familiesLoading,
      activeFamily,
      unreadCount,
      signOut,
      setActiveFamily: setActiveFamilyId,
      soundOn,
      toggleSound,
      musicOn,
      toggleMusic,
    }),
    [user, families, familiesLoading, activeFamily, unreadCount, signOut, soundOn, toggleSound, musicOn, toggleMusic],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used inside SessionProvider');
  }
  return ctx;
}
