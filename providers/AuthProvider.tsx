import type { Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import {
  getGoogleProviderToken,
  saveGoogleProviderToken,
} from '@/lib/googleDriveBackup';
import {
  isNetworkError,
  loadOfflineCache,
  markOffline,
  markOnline,
  refreshPendingCount,
  saveOfflineCache,
  syncPendingOperations,
} from '@/lib/offlineSync';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/database';

WebBrowser.maybeCompleteAuthSession();

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  googleToken: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  verifySignUpOtp: (email: string, code: string) => Promise<{ error: string | null }>;
  resendSignUpOtp: (email: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function parseUrlParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const queryPart = url.split('?')[1]?.split('#')[0] ?? '';
  const hashPart = url.split('#')[1] ?? '';

  for (const part of [queryPart, hashPart]) {
    if (!part) continue;
    for (const pair of part.split('&')) {
      const eqIdx = pair.indexOf('=');
      if (eqIdx <= 0) continue;
      const k = pair.slice(0, eqIdx);
      const v = pair.slice(eqIdx + 1);
      params[safeDecode(k)] = safeDecode(v);
    }
  }
  return params;
}

export function isValidAuthCallbackUrl(url: string | null): boolean {
  if (!url) return false;
  const normalized = url.trim().toLowerCase();
  const hasAllowedScheme =
    normalized.startsWith('gymhabs://') ||
    normalized.startsWith('exp://') ||
    normalized.startsWith('https://');
  return hasAllowedScheme && normalized.includes('auth/callback');
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId: string) => {
    const cacheKey = `profile_${userId}`;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        markOnline();
        setProfile(data as Profile);
        await saveOfflineCache(cacheKey, data);
        return;
      }
      if (error && isNetworkError(error)) {
        markOffline();
      }
    } catch (err) {
      if (isNetworkError(err)) markOffline();
    }

    const cached = await loadOfflineCache<Profile>(cacheKey);
    if (cached) {
      setProfile(cached);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    Promise.all([supabase.auth.getSession(), getGoogleProviderToken()]).then(
      ([{ data: { session: initialSession } }, storedGoogleToken]) => {
        if (!mounted) return;
        setSession(initialSession);
        const token = initialSession?.provider_token ?? storedGoogleToken ?? null;
        if (token) setGoogleToken(token);
        if (initialSession?.user) {
          refreshPendingCount().then(() => {
            syncPendingOperations(initialSession.user.id).catch(() => {});
          });
          loadProfile(initialSession.user.id).finally(() => {
            if (mounted) setLoading(false);
          });
        } else {
          setLoading(false);
        }
      }
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.provider_token) {
        setGoogleToken(nextSession.provider_token);
        saveGoogleProviderToken(nextSession.provider_token);
      }
      if (nextSession?.user) {
        loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
    });

    const appStateSub =
      Platform.OS !== 'web'
        ? AppState.addEventListener('change', (state) => {
            if (state === 'active') {
              syncPendingOperations().catch(() => {});
            }
          })
        : null;

    return () => {
      mounted = false;
      subscription.unsubscribe();
      appStateSub?.remove();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return { error: error ? error.message : null };
  }, []);

  const handleAuthCallbackUrl = useCallback(async (url: string | null) => {
    if (!isValidAuthCallbackUrl(url) || !url) return;
    const params = parseUrlParams(url);

    if (params.provider_token) {
      setGoogleToken(params.provider_token);
      await saveGoogleProviderToken(params.provider_token);
    }

    if (params.access_token && params.refresh_token) {
      const { error } = await supabase.auth.setSession({
        access_token: params.access_token,
        refresh_token: params.refresh_token,
      });
      if (error) {
        console.warn('[GymHabs] Error estableciendo sesión desde deep link');
      }
      return;
    }

    if (params.code) {
      const { data: exchangeData, error } = await supabase.auth.exchangeCodeForSession(
        params.code
      );
      if (error) {
        console.warn('[GymHabs] Error intercambiando código de autenticación');
        return;
      }
      if (exchangeData?.session?.provider_token) {
        setGoogleToken(exchangeData.session.provider_token);
        await saveGoogleProviderToken(exchangeData.session.provider_token);
      }
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    Linking.getInitialURL().then(handleAuthCallbackUrl).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => {
      handleAuthCallbackUrl(url).catch(() => {});
    });
    return () => sub.remove();
  }, [handleAuthCallbackUrl]);

  const signUp = useCallback(
    async (email: string, password: string, displayName?: string) => {
      const emailRedirectTo =
        Platform.OS === 'web'
          ? window.location.origin
          : Linking.createURL('auth/callback');

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo,
          data: displayName ? { display_name: displayName.trim() } : undefined,
        },
      });
      if (error) {
        return { error: error.message, needsConfirmation: false };
      }
      return { error: null, needsConfirmation: !data.session };
    },
    []
  );

  const verifySignUpOtp = useCallback(
    async (email: string, code: string): Promise<{ error: string | null }> => {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: 'signup',
      });
      return { error: error ? error.message : null };
    },
    []
  );

  const resendSignUpOtp = useCallback(
    async (email: string): Promise<{ error: string | null }> => {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
      });
      return { error: error ? error.message : null };
    },
    []
  );

  const signInWithGoogle = useCallback(async (): Promise<{ error: string | null }> => {
    try {
      const redirectTo =
        Platform.OS === 'web'
          ? window.location.origin
          : Linking.createURL('auth/callback');

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          scopes: 'https://www.googleapis.com/auth/drive.file',
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
          skipBrowserRedirect: Platform.OS !== 'web',
        },
      });

      if (error) return { error: error.message };
      if (Platform.OS === 'web') return { error: null };
      if (!data?.url) return { error: 'No se pudo iniciar la autenticación con Google.' };

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type !== 'success' || !result.url) {
        return { error: null }; // User cancelled
      }

      const params = parseUrlParams(result.url);

      if (params.provider_token) {
        setGoogleToken(params.provider_token);
        await saveGoogleProviderToken(params.provider_token);
      }

      if (params.access_token && params.refresh_token) {
        const { error: setErr } = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
        if (setErr) return { error: setErr.message };
        return { error: null };
      }

      if (params.code) {
        const { data: exchangeData, error: exErr } =
          await supabase.auth.exchangeCodeForSession(params.code);
        if (exErr) return { error: exErr.message };
        if (exchangeData?.session?.provider_token) {
          setGoogleToken(exchangeData.session.provider_token);
          await saveGoogleProviderToken(exchangeData.session.provider_token);
        }
        return { error: null };
      }

      if (params.error_description || params.error) {
        return { error: params.error_description || params.error };
      }

      return { error: null };
    } catch (err) {
      return {
        error:
          err instanceof Error
            ? err.message
            : 'Error iniciando sesión con Google.',
      };
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    await saveGoogleProviderToken(null);
    setGoogleToken(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (session?.user) {
      await loadProfile(session.user.id);
    }
  }, [session?.user, loadProfile]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        googleToken,
        loading,
        signIn,
        signUp,
        verifySignUpOtp,
        resendSignUpOtp,
        signInWithGoogle,
        signOut,
        refreshProfile,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return ctx;
}
