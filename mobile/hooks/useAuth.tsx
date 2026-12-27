import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import type { UserProfile } from '@shared/types';
import {
  fetchMobileUserProfile,
  signInMobile,
  signOutMobile,
  signUpCustomer,
  subscribeToMobileAuth,
} from '@/services/authService';

interface MobileAuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isApprovedDealer: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: {
    email: string;
    password: string;
    displayName: string;
    phone?: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const MobileAuthContext = createContext<MobileAuthContextValue | undefined>(undefined);

export function MobileAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = subscribeToMobileAuth((nextUser, nextProfile) => {
      setUser(nextUser);
      setProfile(nextProfile);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signIn = async (email: string, password: string) => {
    const nextProfile = await signInMobile(email, password);
    setProfile(nextProfile);
  };

  const signUp = async (params: {
    email: string;
    password: string;
    displayName: string;
    phone?: string;
  }) => {
    const nextProfile = await signUpCustomer(params);
    setProfile(nextProfile);
  };

  const signOut = async () => {
    await signOutMobile();
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (!user) return;
    const latest = await fetchMobileUserProfile(user.uid);
    setProfile(latest);
  };

  const isApprovedDealer =
    profile?.role === 'dealer' && profile?.dealerDetails?.approvalStatus === 'approved';

  return (
    <MobileAuthContext.Provider
      value={{ user, profile, loading, isApprovedDealer, signIn, signUp, signOut, refreshProfile }}
    >
      {children}
    </MobileAuthContext.Provider>
  );
}

export function useMobileAuth(): MobileAuthContextValue {
  const context = useContext(MobileAuthContext);
  if (!context) {
    throw new Error('useMobileAuth must be used inside a MobileAuthProvider.');
  }
  return context;
}
