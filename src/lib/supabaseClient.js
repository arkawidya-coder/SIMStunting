import { createClient } from '@supabase/supabase-js';
import { ENV } from './env';

export const supabase = ENV.IS_SUPABASE_MODE
  ? createClient(ENV.SUPABASE_URL, ENV.SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
