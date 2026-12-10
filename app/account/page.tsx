import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { CancelButton, LogoutButton } from "@/components/account/account-actions";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Личный кабинет — DishkoStudio" };

interface AppointmentRow {
  id: string;
  starts_at: string;
  ends_at: string;
  price_kzt: number;
  status: string;
  services: { name: string } | null;
  barbers: { name: string } | null;
}

const STATUS_LABELS: Record<string, string> = {
  confirmed: "Подтверждена",
  completed: "Завершена",
  cancelled: "Отменена",
  no_show: "Неявка",
};

// This page is rendered once per request on the server, so reading the clock is safe.
function getNow(): number {
  return Date.now();
}

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Almaty",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

function formatPrice(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₸";
}

function AppointmentCard({
  a,
  canCancel,
}: {
  a: AppointmentRow;
  canCancel: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium">{a.services?.name ?? "Услуга"}</p>
          <p className="text-sm text-muted-foreground">
            Мастер: {a.barbers?.name ?? "—"}
          </p>
        </div>
        <span className="text-primary">{formatPrice(a.price_kzt)}</span>
      </div>
      <p className="mt-3 text-lg">{dateFormat.format(new Date(a.starts_at))}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {STATUS_LABELS[a.status] ?? a.status}
      </p>
      {canCancel && (
        <div className="mt-4">
          <CancelButton id={a.id} />
        </div>
      )}
    </div>
  );
}

async function AccountContent() {
  // Request time only: the page shows the current user and the current time.
  await io();
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) redirect("/login");

  const [{ data: profile }, { data: rows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", claims.sub)
      .maybeSingle(),
    supabase
      .from("appointments")
      .select("id, starts_at, ends_at, price_kzt, status, services(name), barbers(name)")
      .order("starts_at", { ascending: false }),
  ]);

  const appointments = (rows ?? []) as unknown as AppointmentRow[];
  const now = getNow();
  const upcoming = appointments
    .filter((a) => a.status === "confirmed" && Date.parse(a.ends_at) > now)
    .sort((x, y) => Date.parse(x.starts_at) - Date.parse(y.starts_at));
  const upcomingIds = new Set(upcoming.map((a) => a.id));
  const history = appointments.filter((a) => !upcomingIds.has(a.id));

  return (
    <>
      <div className="mt-8 flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-card p-5">
        <div>
          <p className="text-lg font-medium">{profile?.full_name || "Клиент"}</p>
          <p className="text-sm text-muted-foreground">{claims.email}</p>
          {profile?.phone && (
            <p className="text-sm text-muted-foreground">{profile.phone}</p>
          )}
        </div>
        <LogoutButton />
      </div>

      <section className="mt-10">
        <h2 className="font-heading text-2xl">Предстоящие записи</h2>
        {upcoming.length === 0 ? (
          <p className="mt-4 text-muted-foreground">
            Предстоящих записей нет.{" "}
            <Link href="/booking" className="text-primary hover:underline">
              Записаться
            </Link>
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {upcoming.map((a) => (
              <AppointmentCard
                key={a.id}
                a={a}
                canCancel={Date.parse(a.starts_at) > now + 2 * 3_600_000}
              />
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-heading text-2xl">История</h2>
        {history.length === 0 ? (
          <p className="mt-4 text-muted-foreground">Пока пусто.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {history.map((a) => (
              <AppointmentCard key={a.id} a={a} canCancel={false} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="font-heading text-3xl sm:text-4xl">Личный кабинет</h1>
      <Suspense
        fallback={<p className="mt-8 text-muted-foreground">Загрузка…</p>}
      >
        <AccountContent />
      </Suspense>
    </div>
  );
}