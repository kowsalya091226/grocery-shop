import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  checkIsAdmin,
  createShop,
  createUserProfile,
  fetchUserProfile,
} from '../lib/firestoreService';
import type { UserProfile, UserRole } from '../types/domain';

export interface PendingShopRegistration {
  ownerName: string;
  shopName: string;
  businessPhone: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  photoUrl: string;
}

interface PendingOnboarding {
  fullName: string;
  phone: string;
  role: Extract<UserRole, 'customer' | 'shop_owner'>;
  shopDraft?: PendingShopRegistration;
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  authLoading: boolean;
  needsVerification: boolean;
  signInWithGoogle: (role?: Extract<UserRole, 'customer' | 'shop_owner'>) => Promise<{
    user: User;
    profile: UserProfile | null;
    isAdmin: boolean;
  }>;
  registerWithEmail: (input: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    role: Extract<UserRole, 'customer' | 'shop_owner'>;
    shopDraft?: PendingShopRegistration;
  }) => Promise<{ emailSent: boolean }>;
  loginWithEmail: (email: string, password: string) => Promise<{
    user: User;
    profile: UserProfile | null;
    isAdmin: boolean;
  }>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationAndSync: () => Promise<boolean>;
  completeOnboardingProfile: (input: {
    fullName: string;
    phone: string;
    role: Extract<UserRole, 'customer' | 'shop_owner'>;
  }) => Promise<UserProfile>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PENDING_STORAGE_KEY = 'np_pending_onboarding_v1';

function readPendingOnboarding(): PendingOnboarding | null {
  try {
    const raw = sessionStorage.getItem(PENDING_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingOnboarding;
  } catch {
    return null;
  }
}

function writePendingOnboarding(data: PendingOnboarding | null) {
  try {
    if (!data) {
      sessionStorage.removeItem(PENDING_STORAGE_KEY);
    } else {
      sessionStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage restriction
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const syncUserRecords = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      setIsAdmin(false);
      return { profile: null, admin: false };
    }

    const adminFlag = await checkIsAdmin(user.uid, user.email, user.emailVerified);
    setIsAdmin(adminFlag);

    if (!user.emailVerified) {
      setProfile(null);
      return { profile: null, admin: adminFlag };
    }

    let existingProfile = await fetchUserProfile(user.uid);
    const pending = readPendingOnboarding();

    if (!existingProfile && pending && !adminFlag) {
      existingProfile = await createUserProfile({
        uid: user.uid,
        fullName: pending.fullName || user.displayName || 'Chennai Shopper',
        email: user.email || '',
        phone: pending.phone || '',
        role: pending.role,
      });
      if (pending.role === 'shop_owner' && pending.shopDraft) {
        await createShop({
          ownerUid: user.uid,
          ...pending.shopDraft,
        });
      }
      writePendingOnboarding(null);
    }

    setProfile(existingProfile);
    return { profile: existingProfile, admin: adminFlag };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      try {
        await syncUserRecords(user);
      } catch (err) {
        console.error('Auth sync error:', err);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, [syncUserRecords]);

  const signInWithGoogle = useCallback(
    async (role: Extract<UserRole, 'customer' | 'shop_owner'> = 'customer') => {
      writePendingOnboarding(null);
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      await user.getIdToken(true);
      let existingProfile = await fetchUserProfile(user.uid);
      const adminFlag = await checkIsAdmin(user.uid, user.email, user.emailVerified);

      if (!existingProfile && !adminFlag) {
        existingProfile = await createUserProfile({
          uid: user.uid,
          fullName: user.displayName || 'Chennai User',
          email: user.email || '',
          phone: user.phoneNumber || '',
          role,
        });
      }
      setFirebaseUser(user);
      setProfile(existingProfile);
      setIsAdmin(adminFlag);
      return { user, profile: existingProfile, isAdmin: adminFlag };
    },
    []
  );

  const registerWithEmail = useCallback(
    async (input: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      role: Extract<UserRole, 'customer' | 'shop_owner'>;
      shopDraft?: PendingShopRegistration;
    }) => {
      writePendingOnboarding({
        fullName: input.fullName,
        phone: input.phone,
        role: input.role,
        shopDraft: input.shopDraft,
      });
      const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
      await updateProfile(cred.user, { displayName: input.fullName.trim() });
      await sendEmailVerification(cred.user);
      setFirebaseUser(cred.user);
      return { emailSent: true };
    },
    []
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await cred.user.reload();
      const refreshed = auth.currentUser || cred.user;
      if (refreshed.emailVerified) {
        await refreshed.getIdToken(true);
      }
      setFirebaseUser(refreshed);
      const synced = await syncUserRecords(refreshed);
      return { user: refreshed, profile: synced.profile, isAdmin: synced.admin };
    },
    [syncUserRecords]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('No active user session found.');
    }
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshVerificationAndSync = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const updatedUser = auth.currentUser;
    setFirebaseUser(updatedUser);
    if (updatedUser.emailVerified) {
      await updatedUser.getIdToken(true);
      await syncUserRecords(updatedUser);
      return true;
    }
    return false;
  }, [syncUserRecords]);

  const completeOnboardingProfile = useCallback(
    async (input: {
      fullName: string;
      phone: string;
      role: Extract<UserRole, 'customer' | 'shop_owner'>;
    }) => {
      if (!auth.currentUser) {
        throw new Error('Please sign in first.');
      }
      const created = await createUserProfile({
        uid: auth.currentUser.uid,
        fullName: input.fullName,
        email: auth.currentUser.email || '',
        phone: input.phone,
        role: input.role,
      });
      setProfile(created);
      return created;
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    await syncUserRecords(auth.currentUser);
  }, [syncUserRecords]);

  const logout = useCallback(async () => {
    writePendingOnboarding(null);
    await signOut(auth);
    setFirebaseUser(null);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const needsVerification = Boolean(firebaseUser && !firebaseUser.emailVerified);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        isAdmin,
        authLoading,
        needsVerification,
        signInWithGoogle,
        registerWithEmail,
        loginWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        refreshVerificationAndSync,
        completeOnboardingProfile,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
