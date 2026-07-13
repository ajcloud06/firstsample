import axios from 'axios';

// Not currently used by anything (auth and dashboard data go through Supabase
// directly — see services/supabase/client.js). Kept for whatever non-Supabase
// HTTP need shows up later (e.g. a contact/waitlist form endpoint).
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});
