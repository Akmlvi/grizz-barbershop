import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Call this at the top of every admin page. Redirects anyone who is not an admin.
export async function requireAdmin() {
  const supabase = await createClient();

  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (profile?.role !== "admin") redirect("/");

  return { supabase, userId };
}