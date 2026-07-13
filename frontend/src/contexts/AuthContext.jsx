import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/services/supabase/client.js';

const AuthContext = createContext(undefined);

async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('barber_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const isMounted = useRef(true);

  // Lives here (not in DashboardLayout) so any dashboard page can trigger an
  // immediate refresh right after changing an appointment's status —
  // otherwise the nav's pending-count dot would only catch up on the next
  // poll tick, which read like "I have to reload to see it update."
  const refreshPendingCount = useCallback(async () => {
    const { count } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'PENDING');
    if (isMounted.current) setPendingCount(count ?? 0);
  }, []);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session) {
        const profile = await fetchProfile(session.user.id).catch(() => null);
        if (!isMounted.current) return;
        setSession(session);
        setProfile(profile);
      }
      if (isMounted.current) setIsLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
      }
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  // Kept fresh mainly via explicit refreshPendingCount() calls right after a
  // mutation; this poll is just a safety net for changes made elsewhere
  // (e.g. a different tab/device).
  useEffect(() => {
    if (!profile) {
      setPendingCount(0);
      return;
    }
    refreshPendingCount();
    const interval = setInterval(refreshPendingCount, 60_000);
    return () => clearInterval(interval);
  }, [profile, refreshPendingCount]);

  const login = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const profile = await fetchProfile(data.user.id);
    setSession(data.session);
    setProfile(profile);
    return profile;
  }, []);

  const register = useCallback(async ({ name, businessName, email, password }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) throw error;
    if (!data.session) {
      throw new Error('EMAIL_CONFIRMATION_REQUIRED');
    }

    const { data: profile, error: profileError } = await supabase
      .from('barber_profiles')
      .insert({ user_id: data.user.id, business_name: businessName })
      .select()
      .single();
    if (profileError) throw profileError;

    setSession(data.session);
    setProfile(profile);
    return profile;
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ session, profile, isLoading, pendingCount, refreshPendingCount, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
