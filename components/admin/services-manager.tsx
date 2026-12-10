"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActiveToggle, Field, inputClass } from "@/components/admin/fields";
import { createClient } from "@/lib/supabase/client";

export interface AdminService {
  id: number;
  name: string;
  description: string | null;
  price_kzt: number;
  duration_min: number;
  is_active: boolean;
}

interface Draft {
  name: string;
  description: string;
  price: string;
  duration: string;
  active: boolean;
}

const EMPTY: Draft = {
  name: "",
  description: "",
  price: "",
  duration: "60",
  active: true,
};

function formatPrice(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₸";
}

const primaryBtn =
  "h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50";
const secondaryBtn =
  "h-10 rounded-md border border-border px-4 text-sm transition-colors hover:bg-secondary disabled:opacity-50";

export function ServicesManager({ services }: { services: AdminService[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState<number | null>(null);

  function startNew() {
    setDraft(EMPTY);
    setEditing("new");
    setError("");
  }

  function startEdit(s: AdminService) {
    setDraft({
      name: s.name,
      description: s.description ?? "",
      price: String(s.price_kzt),
      duration: String(s.duration_min),
      active: s.is_active,
    });
    setEditing(s.id);
    setError("");
  }

  async function save() {
    const name = draft.name.trim();
    const description = draft.description.trim();
    const price = Number(draft.price);
    const duration = Number(draft.duration);

    if (name.length < 2 || name.length > 80) {
      setError("Название: от 2 до 80 символов.");
      return;
    }
    if (description.length > 300) {
      setError("Описание: не более 300 символов.");
      return;
    }
    if (!Number.isInteger(price) || price < 0 || price > 1_000_000) {
      setError("Цена: целое число от 0 до 1 000 000.");
      return;
    }
    if (!Number.isInteger(duration) || duration < 5 || duration > 480) {
      setError("Длительность: целое число минут от 5 до 480.");
      return;
    }

    const payload = {
      name,
      description: description || null,
      price_kzt: price,
      duration_min: duration,
      is_active: draft.active,
    };

    setBusy(true);
    setError("");
    const supabase = createClient();
    const { data, error: err } =
      editing === "new"
        ? await supabase.from("services").insert(payload).select("id")
        : await supabase
            .from("services")
            .update(payload)
            .eq("id", editing)
            .select("id");
    setBusy(false);

    if (err) {
      setError("Не удалось сохранить.");
      return;
    }
    if (!data || data.length === 0) {
      setError("Нет прав на изменение.");
      return;
    }
    setEditing(null);
    router.refresh();
  }

  async function toggleActive(s: AdminService) {
    setBusy(true);
    setError("");
    const { error: err } = await createClient()
      .from("services")
      .update({ is_active: !s.is_active })
      .eq("id", s.id);
    setBusy(false);
    if (err) {
      setError("Не удалось изменить видимость.");
      return;
    }
    router.refresh();
  }

  async function remove(id: number) {
    setBusy(true);
    setError("");
    const { data, error: err } = await createClient()
      .from("services")
      .delete()
      .eq("id", id)
      .select("id");
    setBusy(false);
    setConfirmId(null);
    if (err) {
      setError(
        err.code === "23503"
          ? "Нельзя удалить: на эту услугу есть записи. Скройте её."
          : "Не удалось удалить."
      );
      return;
    }
    if (!data || data.length === 0) {
      setError("Нет прав на удаление.");
      return;
    }
    router.refresh();
  }

  const form = (
    <div className="rounded-xl border border-primary/50 bg-card p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field id="svc-name" label="Название">
            <input
              id="svc-name"
              type="text"
              maxLength={80}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field id="svc-desc" label="Описание">
            <textarea
              id="svc-desc"
              maxLength={300}
              value={draft.description}
              onChange={(e) =>
                setDraft({ ...draft, description: e.target.value })
              }
              className="min-h-20 w-full rounded-md border border-input bg-background p-3 text-base outline-none focus:border-primary"
            />
          </Field>
        </div>
        <Field id="svc-price" label="Цена, ₸">
          <input
            id="svc-price"
            type="number"
            inputMode="numeric"
            min={0}
            value={draft.price}
            onChange={(e) => setDraft({ ...draft, price: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field id="svc-duration" label="Длительность, мин">
          <input
            id="svc-duration"
            type="number"
            inputMode="numeric"
            min={5}
            max={480}
            step={5}
            value={draft.duration}
            onChange={(e) => setDraft({ ...draft, duration: e.target.value })}
            className={inputClass}
          />
        </Field>
      </div>
      <div className="mt-4">
        <ActiveToggle
          checked={draft.active}
          onChange={(v) => setDraft({ ...draft, active: v })}
          label="Показывать на сайте"
        />
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={save} disabled={busy} className={primaryBtn}>
          {busy ? "Сохраняем…" : "Сохранить"}
        </button>
        <button
          type="button"
          onClick={() => setEditing(null)}
          disabled={busy}
          className={secondaryBtn}
        >
          Отмена
        </button>
      </div>
    </div>
  );

  return (
    <div className="mt-8">
      {editing !== "new" && (
        <button type="button" onClick={startNew} className={primaryBtn}>
          Добавить услугу
        </button>
      )}
      {editing === "new" && form}
      {editing === null && error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-6 space-y-3">
        {services.map((s) =>
          editing === s.id ? (
            <div key={s.id}>{form}</div>
          ) : (
            <div
              key={s.id}
              className={`rounded-xl border border-border bg-card p-4 ${
                s.is_active ? "" : "opacity-60"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {s.name}
                    {!s.is_active && (
                      <span className="ml-2 rounded bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                        Скрыта
                      </span>
                    )}
                  </p>
                  {s.description && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {s.description}
                    </p>
                  )}
                  <p className="mt-2 text-sm">
                    <span className="text-primary">{formatPrice(s.price_kzt)}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      · {s.duration_min} мин
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(s)}
                    disabled={busy}
                    className={secondaryBtn}
                  >
                    Изменить
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(s)}
                    disabled={busy}
                    className={secondaryBtn}
                  >
                    {s.is_active ? "Скрыть" : "Показать"}
                  </button>
                  {confirmId === s.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => remove(s.id)}
                        disabled={busy}
                        className="h-10 rounded-md bg-destructive px-4 text-sm text-white disabled:opacity-50"
                      >
                        Да, удалить
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className={secondaryBtn}
                      >
                        Нет
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(s.id)}
                      disabled={busy}
                      className={secondaryBtn}
                    >
                      Удалить
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        )}
        {services.length === 0 && (
          <p className="text-muted-foreground">Услуг пока нет.</p>
        )}
      </div>
    </div>
  );
}