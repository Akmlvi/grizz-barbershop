"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const CANCEL_ERRORS: Record<string, string> = {
  too_late: "Отменить можно не позднее чем за 2 часа до визита. Позвоните нам.",
  not_cancellable: "Эту запись уже нельзя отменить.",
  not_found: "Запись не найдена.",
  not_authenticated: "Войдите в аккаунт заново.",
};

export function CancelButton({ id }: { id: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    setLoading(true);
    setError("");
    const { error: err } = await createClient().rpc("cancel_appointment", {
      p_id: id,
    });
    setLoading(false);
    if (err) {
      setError(CANCEL_ERRORS[err.message] ?? "Не удалось отменить запись.");
      setConfirming(false);
      return;
    }
    router.refresh();
  }

  if (!confirming) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="h-10 rounded-md border border-border px-4 text-sm transition-colors hover:bg-secondary"
        >
          Отменить запись
        </button>
        {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={cancel}
        disabled={loading}
        className="h-10 rounded-md bg-destructive px-4 text-sm text-white disabled:opacity-50"
      >
        {loading ? "Отменяем…" : "Да, отменить"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="h-10 rounded-md border border-border px-4 text-sm hover:bg-secondary"
      >
        Нет
      </button>
    </div>
  );
}

export function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logout}
      className="h-10 rounded-md border border-border px-4 text-sm transition-colors hover:bg-secondary"
    >
      Выйти
    </button>
  );
}