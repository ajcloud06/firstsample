import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/services/supabase/client.js';

const ClientAuthContext = createContext(undefined);

function deriveName(user) {
  return (
    user.user_metadata?.name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Client'
  );
}

function derivePhone(user) {
  return user.user_metadata?.phone ?? null;
}

// Supabase emits a SIGNED_IN auth event as part of signUp()/signInWithPassword()
// itself, so the onAuthStateChange listener below and an explicit caller (login/
// register) can both race to create this row for the same brand-new user. Both
// derive the name identically (from user_metadata, set at signUp time), so
// whichever wins the race produces the same result; the loser just catches the
// unique-violation (23505) on user_id and reads back the row the winner created.
async function getOrCreateProfile(user) {
  const { data: existing, error } = await supabase
    .from('client_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw error;
  if (existing) return existing;

  const { data: created, error: insertError } = await supabase
    .from('client_profiles')
    .insert({ user_id: user.id, name: deriveName(user), phone: derivePhone(user) })
    .select()
    .single();

  if (insertError) {
    if (insertError.code === '23505') {
      const { data: retried, error: retryError } = await supabase
        .from('client_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      if (retryError) throw retryError;
      return retried;
    }
    throw insertError;
  }
  return created;
}

export function ClientAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [clientProfile, setClientProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session) {
        const profile = await getOrCreateProfile(session.user).catch(() => null);
        if (!isMounted.current) return;
        setSession(session);
        setClientProfile(profile);
      }
      if (isMounted.current) setIsLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setClientProfile(null);
        return;
      }
      const profile = await getOrCreateProfile(nextSession.user).catch(() => null);
      if (isMounted.current) setClientProfile(profile);
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  const login = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const profile = await getOrCreateProfile(data.user);
    setSession(data.session);
    setClientProfile(profile);
    return profile;
  }, []);

  // redirectPath defaults to the standalone login page (its own effect
  // handles routing from there); callers that need Google to land back on a
  // specific in-progress page (e.g. mid-booking) can override it — a real
  // OAuth redirect leaves the SPA entirely, so this is the only way to get
  // the browser back to the right place.
  const loginWithGoogle = useCallback(async (redirectPath = '/client/login') => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${redirectPath}` },
    });
    if (error) throw error;
  }, []);

  const register = useCallback(async ({ name, email, password, phone }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, phone } },
    });
    if (error) throw error;
    if (!data.session) {
      throw new Error('EMAIL_CONFIRMATION_REQUIRED');
    }

    const profile = await getOrCreateProfile(data.user);
    setSession(data.session);
    setClientProfile(profile);
    return profile;
  }, []);

  // Stub for phone+name sign-in — OTP verification isn't wired up yet, so
  // this doesn't actually confirm the caller owns `phone`. It exists so the
  // surrounding flow (collect name+phone -> account exists -> proceed to
  // booking) is real and testable today, with a clean seam to drop
  // signInWithOtp/verifyOtp into later without reworking anything above
  // this function. Anonymous auth gives us a genuine session/user_id so
  // every existing RLS-gated code path (booking, etc.) works unchanged.
  const confirmPhoneLogin = useCallback(async ({ name, phone }) => {
    const { data, error } = await supabase.auth.signInAnonymously({
      options: { data: { name, phone } },
    });
    if (error) throw error;
    const profile = await getOrCreateProfile(data.user);
    setSession(data.session);
    setClientProfile(profile);
    return profile;
  }, []);

  const completeProfile = useCallback(async (phone) => {
    if (!session) throw new Error('Not authenticated');
    const { data, error } = await supabase
      .from('client_profiles')
      .update({ phone })
      .eq('user_id', session.user.id)
      .select()
      .single();
    if (error) throw error;
    setClientProfile(data);
    return data;
  }, [session]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setClientProfile(null);
  }, []);

  return (
    <ClientAuthContext.Provider
      value={{
        session,
        clientProfile,
        isLoading,
        login,
        loginWithGoogle,
        register,
        confirmPhoneLogin,
        completeProfile,
        logout,
      }}
    >
      {children}
    </ClientAuthContext.Provider>
  );
}

export function useClientAuth() {
  const context = useContext(ClientAuthContext);
  if (context === undefined) {
    throw new Error('useClientAuth must be used within a ClientAuthProvider');
  }
  return context;
}
