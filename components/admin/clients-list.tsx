"use client";

import { useState } from "react";

export interface ClientSummary {
  phone: string;
  name: string;
  total: number;
  completed: number;
  noShow: number;
  cancelled: number;
  spent: number;
  lastVisit: string | null;
}

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Almaty",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatPrice(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₸";
}

export function ClientsList({ clients }: { clients: ClientSummary[] }) {
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, "");
  const visible = q
    ? clients.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (digits.length > 0 && c.phone.replace(/\D/g, "").includes(digits))
      )
    : clients;

  return (
    <div className="mt-8">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Поиск по имени или телефону"
        aria-label="Поиск клиентов"
        className="h-11 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus:border-primary sm:max-w-sm"
      />
      <p className="mt-3 text-sm text-muted-foreground">
        Клиентов: {visible.length}
      </p>

      {visible.length === 0 ? (
        <p className="mt-6 text-muted-foreground">Никого не найдено.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {visible.map((c) => (
            <div
              key={c.phone}
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div className="min-w-0">
                <p className="font-medium">{c.name}</p>
                <a
                  href={`tel:${c.phone}`}
                  className="text-sm text-primary hover:underline"
                >
                  {c.phone}
                </a>
                <p className="mt-2 text-sm text-muted-foreground">
                  Записей: {c.total} · завершено: {c.completed} · отмен:{" "}
                  {c.cancelled} · неявок: {c.noShow}
                </p>
              </div>
              <div className="text-right">
                <p className="text-primary">{formatPrice(c.spent)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.lastVisit
                    ? `Последний визит: ${dateFormat.format(new Date(c.lastVisit))}`
                    : "Визитов не было"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}