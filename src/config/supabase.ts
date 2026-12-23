import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://wubtzanxrhvzgrjvrnxb.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_3qrDNF2eoMuE-3e0k21pMg_YEFoGdH3';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
