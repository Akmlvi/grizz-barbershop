import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import {
  ScheduleManager,
  type ScheduleBarber,
  type ScheduleRow,
} from "@/components/admin/schedule-manager";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Расписание — DishkoStudio",
  robots: { index: false },
};

async function ScheduleAdmin() {
  await io();
  const { supabase } = await requireAdmin();

  const [barbersRes, schedulesRes] = await Promise.all([
    supabase.from("barbers").select("id, name, is_active").order("id"),
    supabase
      .from("barber_schedules")
      .select("barber_id, weekday, start_time, end_time"),
  ]);

  if (barbersRes.error || schedulesRes.error) {
    return <p className="mt-8 text-destructive">Не удалось загрузить график.</p>;
  }

  return (
    <ScheduleManager
      barbers={(barbersRes.data ?? []) as ScheduleBarber[]}
      rows={(schedulesRes.data ?? []) as ScheduleRow[]}
    />
  );
}

export default function AdminSchedulePage() {
  return (
    <div>
      <h1 className="mt-8 font-heading text-3xl">Расписание мастеров</h1>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">Загрузка…</p>}>
        <ScheduleAdmin />
      </Suspense>
    </div>
  );
}