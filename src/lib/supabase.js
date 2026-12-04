
import { createClient } from '@supabase/supabase-js';

// import.meta.env متاح في Vite فقط — نستخدم process.env كاحتياطي لبيئات الاختبار (tsx/node)
const env = (typeof import.meta.env !== 'undefined' && import.meta.env) ||
  (typeof process !== 'undefined' ? process.env : {});

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabasePublishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('Supabase environment variables are missing.');
}

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey
);
