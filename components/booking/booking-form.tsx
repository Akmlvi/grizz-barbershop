"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getAvailableSlots, isoWeekday, type Slot } from "@/lib/booking/slots";
import type { Barber, Service } from "@/lib/data";
import type { BarberSchedule } from "@/lib/queries";

interface Props {
  services: Service[];
  barbers: Barber[];
  schedules: BarberSchedule[];
}

interface SlotsResult {
  key: string;
  slots: Slot[];
  failed: boolean;
}

interface Confirmation {
  service: string;
  barber: string;
  date: string;
  time: string;
  price: number;
}

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const MONTHS = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];
const DAYS_AHEAD = 14;

const ERRORS: Record<string, string> = {
  slot_taken: "Это время только что заняли. Выберите другое.",
  invalid_name: "Введите имя (от 2 до 60 символов).",
  invalid_phone: "Введите корректный номер телефона.",
  service_unavailable: "Эта услуга сейчас недоступна.",
  barber_unavailable: "Этот мастер сейчас недоступен.",
  too_soon: "На это время записаться уже нельзя. Выберите более позднее.",
  too_far: "Запись доступна не дальше чем на 60 дней вперёд.",
  bad_slot: "Выберите время из списка.",
  day_off: "В этот день мастер не работает.",
  outside_hours: "Услуга не помещается в рабочее время мастера.",
  too_many: "Слишком много активных записей на этот номер.",
};
const GENERIC_ERROR = "Не удалось выполнить запись. Попробуйте ещё раз.";

const subscribe = () => () => {};

// Today's date in the shop time zone, as YYYY-MM-DD.
function almatyToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty" }).format(
    new Date()
  );
}

function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

function dayNumber(date: string): number {
  return Number(date.slice(8, 10));
}

function monthName(date: string): string {
  return MONTHS[Number(date.slice(5, 7)) - 1];
}

function formatPrice(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₸";
}

const cardClass = (selected: boolean) =>
  `rounded-xl border p-4 text-left transition-colors ${
    selected
      ? "border-primary bg-primary/10"
      : "border-border bg-card hover:border-primary/50"
  }`;

function Step({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="mb-4 flex items-center gap-3 text-lg font-medium">
      <span className="flex size-7 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">
        {n}
      </span>
      {title}
    </h2>
  );
}

export function BookingForm({ services, barbers, schedules }: Props) {
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [barberId, setBarberId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState<Confirmation | null>(null);
  const [result, setResult] = useState<SlotsResult | null>(null);
  const [tick, setTick] = useState(0);

  // Empty string on the server, real date in the browser.
  const today = useSyncExternalStore(subscribe, almatyToday, () => "");
  const days = today
    ? Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i))
    : [];
  const date = selectedDate || days[0] || "";

  const service = services.find((s) => s.id === serviceId) ?? null;
  const barber = barbers.find((b) => b.id === barberId) ?? null;
  const key =
    serviceId && barberId && date ? `${barberId}|${serviceId}|${date}|${tick}` : "";

  useEffect(() => {
    if (!key || !serviceId || !barberId || !date) return;
    const svc = services.find((s) => s.id === serviceId);
    if (!svc) return;

    let cancelled = false;
    (async () => {
      const base = Date.parse(`${date}T00:00:00Z`);
      const from = new Date(base - 12 * 3_600_000).toISOString();
      const to = new Date(base + 36 * 3_600_000).toISOString();

      const { data, error } = await createClient().rpc("get_busy_intervals", {
        p_barber_id: barberId,
        p_from: from,
        p_to: to,
      });
      if (cancelled) return;
      if (error) {
        setResult({ key, slots: [], failed: true });
        return;
      }

      const busy = (data as { starts_at: string; ends_at: string }[]).map(
        (r) => ({ startsAt: r.starts_at, endsAt: r.ends_at })
      );
      const row = schedules.find(
        (s) => s.barberId === barberId && s.weekday === isoWeekday(date)
      );
      const slots = getAvailableSlots({
        date,
        durationMin: svc.duration,
        schedule: row ? { startTime: row.startTime, endTime: row.endTime } : null,
        busy,
      });
      setResult({ key, slots, failed: false });
    })();

    return () => {
      cancelled = true;
    };
  }, [key, serviceId, barberId, date, services, schedules]);

  const loading = Boolean(key) && result?.key !== key;
  const slots = result?.key === key ? result.slots : [];
  const failed = result?.key === key && result.failed;

  async function submit() {
    if (!service || !barber || !slot) return;
    const cleanName = name.trim();
    const cleanPhone = phone.replace(/[\s\-()]/g, "");

    if (cleanName.length < 2 || cleanName.length > 60) {
      setFormError(ERRORS.invalid_name);
      return;
    }
    if (!/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
      setFormError(ERRORS.invalid_phone);
      return;
    }

    setSubmitting(true);
    setFormError("");
    const { error } = await createClient().rpc("create_appointment", {
      p_barber_id: barber.id,
      p_service_id: service.id,
      p_starts_at: slot.startsAt,
      p_client_name: cleanName,
      p_client_phone: cleanPhone,
    });
    setSubmitting(false);

    if (error) {
      setFormError(ERRORS[error.message] ?? GENERIC_ERROR);
      if (error.message === "slot_taken") {
        setSlot(null);
        setTick((t) => t + 1);
      }
      return;
    }

    setDone({
      service: service.name,
      barber: barber.name,
      date: `${dayNumber(date)} ${monthName(date)}`,
      time: slot.label,
      price: service.price,
    });
  }

  function reset() {
    setServiceId(null);
    setBarberId(null);
    setSelectedDate("");
    setSlot(null);
    setName("");
    setPhone("");
    setFormError("");
    setDone(null);
    setResult(null);
  }

  if (done) {
    return (
      <div className="mt-10 rounded-xl border border-primary/50 bg-card p-8 text-center">
        <CheckCircle2 className="mx-auto size-12 text-primary" />
        <h2 className="font-heading mt-4 text-2xl">Вы записаны!</h2>
        <p className="mt-4 text-muted-foreground">
          {done.service} · мастер {done.barber}
        </p>
        <p className="mt-1 text-lg">
          {done.date}, {done.time}
        </p>
        <p className="mt-1 text-primary">{formatPrice(done.price)}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-8 inline-flex h-11 items-center justify-center rounded-md border border-border px-6 text-sm transition-colors hover:bg-secondary"
        >
          Записаться ещё
        </button>
      </div>
    );
  }

  return (
    <div className="mt-10 space-y-10">
      <section>
        <Step n={1} title="Услуга" />
        <div className="grid gap-3 sm:grid-cols-2">
          {services.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setServiceId(s.id);
                setSlot(null);
              }}
              className={cardClass(serviceId === s.id)}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="font-medium">{s.name}</span>
                <span className="text-primary">{formatPrice(s.price)}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {s.duration} мин
              </p>
            </button>
          ))}
        </div>
      </section>

      <section>
        <Step n={2} title="Мастер" />
        <div className="grid gap-3 sm:grid-cols-3">
          {barbers.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setBarberId(b.id);
                setSlot(null);
              }}
              className={cardClass(barberId === b.id)}
            >
              <span className="font-medium">{b.name}</span>
              <p className="mt-1 text-sm text-muted-foreground">{b.role}</p>
            </button>
          ))}
        </div>
      </section>

      <section>
        <Step n={3} title="Дата" />
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          {days.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setSelectedDate(d);
                setSlot(null);
              }}
              className={`flex min-w-[68px] flex-col items-center rounded-xl border px-3 py-3 transition-colors ${
                date === d
                  ? "border-primary bg-primary/10"
                  : "border-border bg-card hover:border-primary/50"
              }`}
            >
              <span className="text-xs text-muted-foreground">
                {WEEKDAYS[isoWeekday(d) - 1]}
              </span>
              <span className="text-lg font-medium">{dayNumber(d)}</span>
              <span className="text-xs text-muted-foreground">
                {monthName(d).slice(0, 3)}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <Step n={4} title="Время" />
        {!service || !barber ? (
          <p className="text-sm text-muted-foreground">
            Сначала выберите услугу и мастера.
          </p>
        ) : loading ? (
          <p className="text-sm text-muted-foreground">Загружаем свободное время…</p>
        ) : failed ? (
          <p className="text-sm text-destructive">
            Не удалось загрузить время. Обновите страницу.
          </p>
        ) : slots.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            На эту дату свободного времени нет. Выберите другую дату или мастера.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {slots.map((s) => (
              <button
                key={s.startsAt}
                type="button"
                onClick={() => setSlot(s)}
                className={`h-11 rounded-md border text-sm transition-colors ${
                  slot?.startsAt === s.startsAt
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:border-primary/50"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </section>

      <section>
        <Step n={5} title="Ваши данные" />
        <div className="space-y-4">
          <div>
            <label htmlFor="client-name" className="mb-1.5 block text-sm">
              Имя
            </label>
            <input
              id="client-name"
              type="text"
              autoComplete="name"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-12 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="client-phone" className="mb-1.5 block text-sm">
              Телефон
            </label>
            <input
              id="client-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+7 700 000 00 00"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-12 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus:border-primary"
            />
          </div>
        </div>

        {slot && service && barber && (
          <p className="mt-6 rounded-md bg-secondary p-3 text-sm">
            {service.name}, {barber.name}, {dayNumber(date)} {monthName(date)} в{" "}
            {slot.label} · {formatPrice(service.price)}
          </p>
        )}

        {formError && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {formError}
          </p>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={!slot || !name.trim() || !phone.trim() || submitting}
          className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-md bg-primary px-8 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? "Записываем…" : "Подтвердить запись"}
        </button>
      </section>
    </div>
  );
}