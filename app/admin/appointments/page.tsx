import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { StatusSelect } from "@/components/admin/status-select";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Записи — DishkoStudio",
  robots: { index: false },
};

interface Row {
  id: string;
  starts_at: string;
  ends_at: string;
  price_kzt: number;
  status: string;
  client_name: string;
  client_phone: string;
  services: { name: string } | null;
  barbers: { name: string } | null;
}

const dateTimeFormat = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Almaty",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

// The admin pages are rendered per request, so reading the clock is safe here.
function getNow(): number {
  return Date.now();
}

function formatPrice(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₸";
}

function AppointmentRow({ r }: { r: Row }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card p-4">
      <div className="min-w-0">
        <p className="font-medium">
          {dateTimeFormat.format(new Date(r.starts_at))}
        </p>
        <p className="mt-1 text-sm">
          {r.client_name},{" "}
          <a href={`tel:${r.client_phone}`} className="text-primary hover:underline">
            {r.client_phone}
          </a>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {r.services?.name ?? "Услуга"} · {r.barbers?.name ?? "—"} ·{" "}
          {formatPrice(r.price_kzt)}
        </p>
      </div>
      <StatusSelect id={r.id} status={r.status} />
    </div>
  );
}

async function AppointmentsList() {
  await io();
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("appointments")
    .select(
      "id, starts_at, ends_at, price_kzt, status, client_name, client_phone, services(name), barbers(name)"
    )
    .order("starts_at", { ascending: false })
    .limit(300);

  if (error) {
    return <p className="mt-8 text-destructive">Не удалось загрузить записи.</p>;
  }

  const rows = (data ?? []) as unknown as Row[];
  const now = getNow();

  const upcoming = rows
    .filter((r) => r.status === "confirmed" && Date.parse(r.ends_at) > now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const upcomingIds = new Set(upcoming.map((r) => r.id));
  const other = rows.filter((r) => !upcomingIds.has(r.id));

  return (
    <>
      <section className="mt-8">
        <h2 className="font-heading text-2xl">Предстоящие</h2>
        {upcoming.length === 0 ? (
          <p className="mt-4 text-muted-foreground">Предстоящих записей нет.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {upcoming.map((r) => (
              <AppointmentRow key={r.id} r={r} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-heading text-2xl">Прошедшие и отменённые</h2>
        {other.length === 0 ? (
          <p className="mt-4 text-muted-foreground">Пока пусто.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {other.map((r) => (
              <AppointmentRow key={r.id} r={r} />
            ))}
          </div>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          Показаны последние 300 записей.
        </p>
      </section>
    </>
  );
}

export default function AdminAppointmentsPage() {
  return (
    <div>
      <h1 className="mt-8 font-heading text-3xl">Записи</h1>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">Загрузка…</p>}>
        <AppointmentsList />
      </Suspense>
    </div>
  );
}