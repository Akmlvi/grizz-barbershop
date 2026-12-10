import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import {
  ServicesManager,
  type AdminService,
} from "@/components/admin/services-manager";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Услуги — DishkoStudio",
  robots: { index: false },
};

async function ServicesAdmin() {
  await io();
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("services")
    .select("id, name, description, price_kzt, duration_min, is_active")
    .order("id");

  if (error) {
    return <p className="mt-8 text-destructive">Не удалось загрузить услуги.</p>;
  }
  return <ServicesManager services={(data ?? []) as AdminService[]} />;
}

export default function AdminServicesPage() {
  return (
    <div>
      <h1 className="mt-8 font-heading text-3xl">Услуги</h1>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">Загрузка…</p>}>
        <ServicesAdmin />
      </Suspense>
    </div>
  );
}