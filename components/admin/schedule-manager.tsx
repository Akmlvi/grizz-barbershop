"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export interface ScheduleBarber {
  id: number;
  name: string;
  is_active: boolean;
}

export interface ScheduleRow {
  barber_id: number;
  weekday: number;
  start_time: string;
  end_time: string;
}

interface DayState {
  working: boolean;
  start: string;
  end: string;
}

const DAYS = [
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
  "Воскресенье",
];

function initialDays(barberId: number, rows: ScheduleRow[]): DayState[] {
  return DAYS.map((_, i) => {
    const row = rows.find((r) => r.barber_id === barberId && r.weekday === i + 1);
    return row
      ? {
          working: true,
          start: row.start_time.slice(0, 5),
          end: row.end_time.slice(0, 5),
        }
      : { working: false, start: "10:00", end: "21:00" };
  });
}

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function BarberSchedule({
  barber,
  rows,
}: {
  barber: ScheduleBarber;
  rows: ScheduleRow[];
}) {
  const router = useRouter();
  const [days, setDays] = useState<DayState[]>(() =>
    initialDays(barber.id, rows)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  function update(index: number, patch: Partial<DayState>) {
    setDays((prev) => prev.map((d, i) => (i === index ? { ...d, ...patch } : d)));
    setSaved(false);
  }

  async function save() {
    setError("");
    setSaved(false);

    for (let i = 0; i < days.length; i++) {
      const d = days[i];
      if (!d.working) continue;
      if (!/^\d{2}:\d{2}$/.test(d.start) || !/^\d{2}:\d{2}$/.test(d.end)) {
        setError(`${DAYS[i]}: укажите время начала и конца.`);
        return;
      }
      const s = toMinutes(d.start);
      const e = toMinutes(d.end);
      if (s % 30 !== 0 || e % 30 !== 0) {
        setError(`${DAYS[i]}: время только кратно 30 минутам (10:00, 10:30...).`);
        return;
      }
      if (e - s < 30) {
        setError(`${DAYS[i]}: конец должен быть позже начала минимум на 30 минут.`);
        return;
      }
    }

    const upserts = days
      .map((d, i) => ({ d, weekday: i + 1 }))
      .filter((x) => x.d.working)
      .map((x) => ({
        barber_id: barber.id,
        weekday: x.weekday,
        start_time: x.d.start,
        end_time: x.d.end,
      }));
    const offDays = days
      .map((d, i) => ({ d, weekday: i + 1 }))
      .filter((x) => !x.d.working)
      .map((x) => x.weekday);

    setBusy(true);
    const supabase = createClient();

    if (upserts.length > 0) {
      const { error: err } = await supabase
        .from("barber_schedules")
        .upsert(upserts, { onConflict: "barber_id,weekday" });
      if (err) {
        setBusy(false);
        setError("Не удалось сохранить график.");
        return;
      }
    }
    if (offDays.length > 0) {
      const { error: err } = await supabase
        .from("barber_schedules")
        .delete()
        .eq("barber_id", barber.id)
        .in("weekday", offDays);
      if (err) {
        setBusy(false);
        setError("Не удалось сохранить выходные.");
        return;
      }
    }

    setBusy(false);
    setSaved(true);
    router.refresh();
  }

  return (
    <div
      className={`rounded-xl border border-border bg-card p-5 ${
        barber.is_active ? "" : "opacity-60"
      }`}
    >
      <p className="text-lg font-medium">
        {barber.name}
        {!barber.is_active && (
          <span className="ml-2 rounded bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
            Скрыт
          </span>
        )}
      </p>

      <div className="mt-4 space-y-2">
        {days.map((d, i) => (
          <div
            key={DAYS[i]}
            className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 sm:grid-cols-[170px_auto_auto_auto]"
          >
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={d.working}
                onChange={(e) => update(i, { working: e.target.checked })}
                className="size-4 accent-[var(--primary)]"
              />
              {DAYS[i]}
            </label>
            {d.working ? (
              <div className="flex items-center gap-2 sm:contents">
                <input
                  type="time"
                  step={1800}
                  value={d.start}
                  onChange={(e) => update(i, { start: e.target.value })}
                  aria-label={`${DAYS[i]}: начало`}
                  className="h-10 rounded-md border border-input bg-background px-2 text-sm outline-none focus:border-primary"
                />
                <span className="hidden text-muted-foreground sm:inline">–</span>
                <input
                  type="time"
                  step={1800}
                  value={d.end}
                  onChange={(e) => update(i, { end: e.target.value })}
                  aria-label={`${DAYS[i]}: конец`}
                  className="h-10 rounded-md border border-input bg-background px-2 text-sm outline-none focus:border-primary"
                />
              </div>
            ) : (
              <span className="text-sm text-muted-foreground sm:col-span-3">
                Выходной
              </span>
            )}
          </div>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}
      {saved && <p className="mt-4 text-sm text-primary">Сохранено.</p>}

      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="mt-5 h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {busy ? "Сохраняем…" : "Сохранить график"}
      </button>
    </div>
  );
}

export function ScheduleManager({
  barbers,
  rows,
}: {
  barbers: ScheduleBarber[];
  rows: ScheduleRow[];
}) {
  if (barbers.length === 0) {
    return <p className="mt-8 text-muted-foreground">Мастеров пока нет.</p>;
  }
  return (
    <div className="mt-8 space-y-5">
      <p className="text-sm text-muted-foreground">
        Время указывается по Алматы, шаг 30 минут. Уже созданные записи при
        изменении графика не отменяются.
      </p>
      {barbers.map((b) => (
        <BarberSchedule key={b.id} barber={b} rows={rows} />
      ))}
    </div>
  );
}