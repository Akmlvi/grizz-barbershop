import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Админ-панель — DishkoStudio",
  robots: { index: false },
};

interface Row {
  id: string;
  starts_at: string;
  price_kzt: number;
  status: string;
  client_name: string;
  client_phone: string;
  services: { name: string } | null;
  barbers: { name: string } | null;
}

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty" });
const dateTimeFormat = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Almaty",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function dayKey(value: string | number): string {
  return dayFormat.format(new Date(value));
}

// The admin pages are rendered per request, so reading the clock is safe here.
function getNow(): number {
  return Date.now();
}

function formatPrice(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₸";
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-heading mt-2 text-3xl text-primary">{value}</p>
    </div>
  );
}

async function Dashboard() {
  await io();
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("appointments")
    .select(
      "id, starts_at, price_kzt, status, client_name, client_phone, services(name), barbers(name)"
    )
    .order("starts_at", { ascending: false })
    .limit(1000);

  if (error) {
    return <p className="mt-8 text-destructive">Не удалось загрузить данные.</p>;
  }

  const rows = (data ?? []) as unknown as Row[];
  const now = getNow();
  const today = dayKey(now);
  const month = today.slice(0, 7);

  const todayCount = rows.filter(
    (r) =>
      (r.status === "confirmed" || r.status === "completed") &&
      dayKey(r.starts_at) === today
  ).length;

  const upcoming = rows
    .filter((r) => r.status === "confirmed" && Date.parse(r.starts_at) > now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));

  const completed = rows.filter((r) => r.status === "completed");
  const monthRevenue = completed
    .filter((r) => dayKey(r.starts_at).startsWith(month))
    .reduce((sum, r) => sum + r.price_kzt, 0);
  const totalRevenue = completed.reduce((sum, r) => sum + r.price_kzt, 0);
  const cancelledCount = rows.filter((r) => r.status === "cancelled").length;

  return (
    <>
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Записей сегодня" value={String(todayCount)} />
        <Stat label="Предстоящих" value={String(upcoming.length)} />
        <Stat label="Выручка за месяц" value={formatPrice(monthRevenue)} />
        <Stat label="Выручка всего" value={formatPrice(totalRevenue)} />
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        В выручку входят только записи со статусом «Завершена». Отменённых: {cancelledCount}.
        Всего записей в выборке: {rows.length}.
      </p>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-2xl">Ближайшие записи</h2>
          <Link
            href="/admin/appointments"
            className="text-sm text-primary hover:underline"
          >
            Все записи
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="mt-4 text-muted-foreground">Предстоящих записей нет.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {upcoming.slice(0, 5).map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-4"
              >
                <div>
                  <p className="font-medium">
                    {dateTimeFormat.format(new Date(r.starts_at))}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {r.client_name}, {r.client_phone}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {r.services?.name ?? "Услуга"} · {r.barbers?.name ?? "—"}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="mt-8 text-muted-foreground">Загрузка…</p>}>
      <Dashboard />
    </Suspense>
  );
}