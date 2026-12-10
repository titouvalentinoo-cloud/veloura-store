import { localDb } from './local-adapter';
import { isSupabaseConfigured, supabaseDb } from './supabase-adapter';

export const db = isSupabaseConfigured() ? supabaseDb : localDb;
export { isSupabaseConfigured, getSupabaseClient } from './supabase-adapter';
export { normalizePhone } from './local-adapter';
