"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const OPTIONS = [
  { value: "confirmed", label: "Подтверждена" },
  { value: "completed", label: "Завершена" },
  { value: "cancelled", label: "Отменена" },
  { value: "no_show", label: "Неявка" },
];

export function StatusSelect({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value;
    setSaving(true);
    setError("");

    // Access is enforced by the database: only admins can update appointments.
    const { data, error: err } = await createClient()
      .from("appointments")
      .update({ status: next })
      .eq("id", id)
      .select("id");

    setSaving(false);

    if (err) {
      setError(
        err.code === "23P01"
          ? "Это время уже занято другой записью."
          : "Не удалось изменить статус."
      );
      return;
    }
    if (!data || data.length === 0) {
      setError("Нет прав на изменение.");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <select
        value={status}
        onChange={onChange}
        disabled={saving}
        className="h-10 rounded-md border border-input bg-background px-2 text-sm disabled:opacity-50"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}