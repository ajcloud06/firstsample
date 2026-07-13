import { createClient } from '@supabase/supabase-js';

// Only the publishable key ships here — it's meant to be public (RLS is what
// actually protects data, not secrecy of this key). The Supabase secret key
// must never appear in frontend code.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      // In dev, a persisted session in localStorage outlives every `npm run
      // dev` restart, so you're permanently logged in and can never see what
      // a fresh visitor sees without manually clearing storage. Scoping
      // persistence to production keeps a session alive for the length of
      // one tab/dev-server session (fine for testing logged-in flows) while
      // a hard refresh gives you a clean, logged-out slate on demand. Real
      // users in production are unaffected — they still get normal
      // persisted sessions across browser restarts.
      persistSession: import.meta.env.PROD,
    },
  }
);
