import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import {
  ClientsList,
  type ClientSummary,
} from "@/components/admin/clients-list";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Клиенты — DishkoStudio",
  robots: { index: false },
};

interface Row {
  client_name: string;
  client_phone: string;
  starts_at: string;
  status: string;
  price_kzt: number;
}

async function ClientsAdmin() {
  await io();
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("appointments")
    .select("client_name, client_phone, starts_at, status, price_kzt")
    .order("starts_at", { ascending: false })
    .limit(1000);

  if (error) {
    return <p className="mt-8 text-destructive">Не удалось загрузить клиентов.</p>;
  }

  // Rows are newest first, so the first name seen for a phone is the latest one.
  const byPhone = new Map<string, ClientSummary>();
  for (const r of (data ?? []) as Row[]) {
    let c = byPhone.get(r.client_phone);
    if (!c) {
      c = {
        phone: r.client_phone,
        name: r.client_name,
        total: 0,
        completed: 0,
        noShow: 0,
        cancelled: 0,
        spent: 0,
        lastVisit: null,
      };
      byPhone.set(r.client_phone, c);
    }
    c.total += 1;
    if (r.status === "completed") {
      c.completed += 1;
      c.spent += r.price_kzt;
    }
    if (r.status === "no_show") c.noShow += 1;
    if (r.status === "cancelled") c.cancelled += 1;
    if (
      (r.status === "confirmed" || r.status === "completed") &&
      (!c.lastVisit || Date.parse(r.starts_at) > Date.parse(c.lastVisit))
    ) {
      c.lastVisit = r.starts_at;
    }
  }

  const clients = [...byPhone.values()].sort(
    (a, b) =>
      (b.lastVisit ? Date.parse(b.lastVisit) : 0) -
      (a.lastVisit ? Date.parse(a.lastVisit) : 0)
  );

  return <ClientsList clients={clients} />;
}

export default function AdminClientsPage() {
  return (
    <div>
      <h1 className="mt-8 font-heading text-3xl">Клиенты</h1>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">Загрузка…</p>}>
        <ClientsAdmin />
      </Suspense>
    </div>
  );
}