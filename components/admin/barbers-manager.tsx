"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActiveToggle, Field, inputClass } from "@/components/admin/fields";
import { createClient } from "@/lib/supabase/client";

export interface AdminBarber {
  id: number;
  name: string;
  role_title: string | null;
  experience: string | null;
  is_active: boolean;
}

interface Draft {
  name: string;
  roleTitle: string;
  experience: string;
  active: boolean;
}

const EMPTY: Draft = { name: "", roleTitle: "", experience: "", active: true };

const primaryBtn =
  "h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50";
const secondaryBtn =
  "h-10 rounded-md border border-border px-4 text-sm transition-colors hover:bg-secondary disabled:opacity-50";

export function BarbersManager({ barbers }: { barbers: AdminBarber[] }) {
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

  function startEdit(b: AdminBarber) {
    setDraft({
      name: b.name,
      roleTitle: b.role_title ?? "",
      experience: b.experience ?? "",
      active: b.is_active,
    });
    setEditing(b.id);
    setError("");
  }

  async function save() {
    const name = draft.name.trim();
    const roleTitle = draft.roleTitle.trim();
    const experience = draft.experience.trim();

    if (name.length < 2 || name.length > 60) {
      setError("Имя: от 2 до 60 символов.");
      return;
    }
    if (roleTitle.length > 60 || experience.length > 60) {
      setError("Должность и опыт: не более 60 символов.");
      return;
    }

    const payload = {
      name,
      role_title: roleTitle || null,
      experience: experience || null,
      is_active: draft.active,
    };

    setBusy(true);
    setError("");
    const supabase = createClient();

    if (editing === "new") {
      const { data, error: err } = await supabase
        .from("barbers")
        .insert(payload)
        .select("id")
        .single();
      if (err || !data) {
        setBusy(false);
        setError("Не удалось сохранить.");
        return;
      }
      // Default working hours so the new barber has bookable slots right away.
      const days = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        barber_id: data.id,
        weekday,
        start_time: "10:00",
        end_time: "21:00",
      }));
      const { error: schedErr } = await supabase
        .from("barber_schedules")
        .insert(days);
      setBusy(false);
      if (schedErr) {
        setError("Мастер создан, но график не добавлен. Задайте его вручную.");
        router.refresh();
        return;
      }
    } else {
      const { data, error: err } = await supabase
        .from("barbers")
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
    }

    setEditing(null);
    router.refresh();
  }

  async function toggleActive(b: AdminBarber) {
    setBusy(true);
    setError("");
    const { error: err } = await createClient()
      .from("barbers")
      .update({ is_active: !b.is_active })
      .eq("id", b.id);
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
      .from("barbers")
      .delete()
      .eq("id", id)
      .select("id");
    setBusy(false);
    setConfirmId(null);
    if (err) {
      setError(
        err.code === "23503"
          ? "Нельзя удалить: у мастера есть записи. Скройте его."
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
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="br-name" label="Имя">
          <input
            id="br-name"
            type="text"
            maxLength={60}
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field id="br-role" label="Должность">
          <input
            id="br-role"
            type="text"
            maxLength={60}
            value={draft.roleTitle}
            onChange={(e) => setDraft({ ...draft, roleTitle: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field id="br-exp" label="Опыт">
          <input
            id="br-exp"
            type="text"
            maxLength={60}
            placeholder="5 лет опыта"
            value={draft.experience}
            onChange={(e) => setDraft({ ...draft, experience: e.target.value })}
            className={inputClass}
          />
        </Field>
      </div>
      <div className="mt-4">
        <ActiveToggle
          checked={draft.active}
          onChange={(v) => setDraft({ ...draft, active: v })}
          label="Показывать на сайте и в записи"
        />
      </div>
      {editing === "new" && (
        <p className="mt-3 text-xs text-muted-foreground">
          Новому мастеру автоматически создаётся график 10:00-21:00 на все дни.
        </p>
      )}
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
          Добавить мастера
        </button>
      )}
      {editing === "new" && form}
      {editing === null && error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-6 space-y-3">
        {barbers.map((b) =>
          editing === b.id ? (
            <div key={b.id}>{form}</div>
          ) : (
            <div
              key={b.id}
              className={`rounded-xl border border-border bg-card p-4 ${
                b.is_active ? "" : "opacity-60"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {b.name}
                    {!b.is_active && (
                      <span className="ml-2 rounded bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                        Скрыт
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {[b.role_title, b.experience].filter(Boolean).join(" · ") ||
                      "Без описания"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(b)}
                    disabled={busy}
                    className={secondaryBtn}
                  >
                    Изменить
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(b)}
                    disabled={busy}
                    className={secondaryBtn}
                  >
                    {b.is_active ? "Скрыть" : "Показать"}
                  </button>
                  {confirmId === b.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => remove(b.id)}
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
                      onClick={() => setConfirmId(b.id)}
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
        {barbers.length === 0 && (
          <p className="text-muted-foreground">Мастеров пока нет.</p>
        )}
      </div>
    </div>
  );
}