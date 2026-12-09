import { createClient } from "@supabase/supabase-js";

// Клиент для публичных данных (услуги, мастера). Не использует cookies,
// поэтому его результаты безопасно кэшировать.
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}