import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { FamilySummary, UserProfile } from '../../shared/types/domain';
import { playSound, setSoundEnabled } from '../../shared/sound/soundEngine';
import { useAppDispatch, useAppSelector } from '../store';
import { logout } from '../../features/auth/authSlice';
import { useGetFamiliesQuery, useGetPersonalCalendarQuery } from '../../features/family/api/familyApi';
import { useGetUnreadCountQuery } from '../../features/notification/api/notificationApi';
import { useNotificationSocket } from '../../features/notification/realtime/useNotificationSocket';
import { useGetMeQuery } from '../../features/profile/api/profileApi';

interface SessionValue {
  user: UserProfile | null;
  families: FamilySummary[];
  familiesLoading: boolean;
  activeFamily: FamilySummary | null;
  personalCalendar: FamilySummary | null;
  unreadCount: number;
  signOut: () => void;
  setActiveFamily: (id: string) => void;
  soundOn: boolean;
  toggleSound: () => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const { user, status } = useAppSelector(s => s.auth);
  const signedIn = status === 'signedIn';
  const isAdmin = user?.systemRole === 'ADMIN';
  const skipUserQueries = !signedIn || isAdmin;
  // refreshes the profile (and so the system role) on start, on foreground, and on a "Me" sync event
  useGetMeQuery(undefined, { skip: !signedIn });
  const { data: families = [], isLoading: familiesLoading } = useGetFamiliesQuery(undefined, {
    skip: skipUserQueries,
  });
  const { data: personalCalendar = null } = useGetPersonalCalendarQuery(undefined, {
    skip: skipUserQueries,
  });
  const [activeFamilyId, setActiveFamilyId] = useState<string | null>(null);
  const { data: unreadCount = 0 } = useGetUnreadCountQuery(undefined, { skip: skipUserQueries });
  useNotificationSocket(signedIn, isAdmin);

  const [soundOn, setSoundOn] = useState(true);

  const toggleSound = useCallback(() => {
    setSoundOn(on => {
      const next = !on;
      setSoundEnabled(next);
      if (next) {
        playSound('tap', 0.85);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    setSoundEnabled(soundOn);
  }, [soundOn]);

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
      personalCalendar,
      unreadCount,
      signOut,
      setActiveFamily: setActiveFamilyId,
      soundOn,
      toggleSound,
    }),
    [
      user,
      families,
      familiesLoading,
      activeFamily,
      personalCalendar,
      unreadCount,
      signOut,
      soundOn,
      toggleSound,
    ],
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
