import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import {
  BarbersManager,
  type AdminBarber,
} from "@/components/admin/barbers-manager";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Мастера — GRIZZ",
  robots: { index: false },
};

async function BarbersAdmin() {
  await io();
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("barbers")
    .select("id, name, role_title, experience, photo_url, is_active")
    .order("id");

  if (error) {
    return <p className="mt-8 text-destructive">Не удалось загрузить мастеров.</p>;
  }
  return <BarbersManager barbers={(data ?? []) as AdminBarber[]} />;
}

export default function AdminBarbersPage() {
  return (
    <div>
      <h1 className="mt-8 font-heading text-3xl">Мастера</h1>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">Загрузка…</p>}>
        <BarbersAdmin />
      </Suspense>
    </div>
  );
}