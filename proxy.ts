import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

// Only routes that depend on the signed-in user.
export const config = {
  matcher: ["/account/:path*", "/admin/:path*", "/login", "/register"],
};