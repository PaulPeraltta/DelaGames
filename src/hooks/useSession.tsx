'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createDefaultProfile,
  validateProfileInput,
  type UserProfileData,
} from '@/auth/profile-validation';
import { DEFAULT_AVATAR_KEY } from '@/auth/avatars';
import { getSupabaseBrowserClient } from '@/services/supabase/client';
import { isSupabaseConfigured } from '@/services/supabase/config';

const GUEST_STORAGE_KEY = 'delagames-guest-profile';

export type SessionKind = 'anonymous' | 'guest' | 'account';

export interface ClientSessionState {
  kind: SessionKind;
  loading: boolean;
  supabaseReady: boolean;
  email: string | null;
  profile: UserProfileData | null;
}

interface SessionContextValue extends ClientSessionState {
  saveGuestProfile: (data: UserProfileData) => void;
  clearGuestProfile: () => void;
  setAccountProfile: (data: UserProfileData) => void;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

function readStoredGuest(): UserProfileData | null {
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const check = validateProfileInput(parsed);
    return check.ok && check.data ? check.data : null;
  } catch {
    return null;
  }
}

function writeStoredGuest(profile: UserProfileData | null): void {
  try {
    if (!profile) {
      window.localStorage.removeItem(GUEST_STORAGE_KEY);
    } else {
      window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(profile));
    }
  } catch {
    // Ignorar errores en modo privado restrictivo.
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const supabaseReady = isSupabaseConfigured();
  const [state, setState] = useState<ClientSessionState>({
    kind: 'anonymous',
    loading: true,
    supabaseReady,
    email: null,
    profile: null,
  });

  const refreshSession = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const res = await fetch('/api/profile', { cache: 'no-store' });
          let profile: UserProfileData | null = null;
          if (res.ok) {
            const payload = (await res.json()) as { profile?: UserProfileData | null };
            profile = payload.profile ?? null;
          }
          if (!profile) {
            const fallbackNick =
              (typeof user.user_metadata?.full_name === 'string' &&
                user.user_metadata.full_name.trim().slice(0, 25)) ||
              (user.email ? user.email.split('@')[0]?.slice(0, 25) : '') ||
              'Jugador';
            profile = createDefaultProfile(fallbackNick, DEFAULT_AVATAR_KEY);
          }
          setState({
            kind: 'account',
            loading: false,
            supabaseReady: true,
            email: user.email ?? null,
            profile,
          });
          return;
        }
      } catch {
        // Fallback a invitado si falla la consulta de red.
      }
    }

    const guest = readStoredGuest();
    setState({
      kind: guest ? 'guest' : 'anonymous',
      loading: false,
      supabaseReady,
      email: null,
      profile: guest,
    });
  }, [supabaseReady]);

  useEffect(() => {
    void refreshSession();

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refreshSession();
    });

    return () => subscription.unsubscribe();
  }, [refreshSession]);

  const saveGuestProfile = useCallback(
    (data: UserProfileData) => {
      writeStoredGuest(data);
      setState((prev) => ({
        ...prev,
        kind: 'guest',
        loading: false,
        email: null,
        profile: data,
      }));
    },
    [],
  );

  const clearGuestProfile = useCallback(() => {
    writeStoredGuest(null);
    setState((prev) => ({
      ...prev,
      kind: 'anonymous',
      loading: false,
      email: null,
      profile: null,
    }));
  }, []);

  const setAccountProfile = useCallback((data: UserProfileData) => {
    setState((prev) => ({
      ...prev,
      profile: data,
    }));
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    writeStoredGuest(null);
    setState({
      kind: 'anonymous',
      loading: false,
      supabaseReady,
      email: null,
      profile: null,
    });
  }, [supabaseReady]);

  const value = useMemo<SessionContextValue>(
    () => ({
      ...state,
      saveGuestProfile,
      clearGuestProfile,
      setAccountProfile,
      signOut,
      refreshSession,
    }),
    [state, saveGuestProfile, clearGuestProfile, setAccountProfile, signOut, refreshSession],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession debe usarse dentro de SessionProvider.');
  }
  return ctx;
}
