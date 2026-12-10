"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "register";

const ERRORS: Record<string, string> = {
  invalid_credentials: "Неверный email или пароль.",
  user_already_exists: "Этот email уже зарегистрирован. Попробуйте войти.",
  weak_password: "Пароль слишком простой. Используйте не менее 8 символов.",
  email_not_confirmed: "Подтвердите email: мы отправили вам письмо.",
  over_email_send_rate_limit: "Слишком много попыток. Подождите немного.",
  over_request_rate_limit: "Слишком много попыток. Подождите немного.",
};
const GENERIC_ERROR = "Не удалось выполнить действие. Попробуйте ещё раз.";

const inputClass =
  "h-12 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus:border-primary";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setInfo("");

    const cleanEmail = email.trim();
    if (isRegister) {
      const name = fullName.trim();
      const cleanPhone = phone.replace(/[\s\-()]/g, "");
      if (name.length < 2 || name.length > 60) {
        setError("Введите имя (от 2 до 60 символов).");
        return;
      }
      if (!/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
        setError("Введите корректный номер телефона.");
        return;
      }
      if (password.length < 8) {
        setError("Пароль должен быть не короче 8 символов.");
        return;
      }
    }

    setLoading(true);
    const supabase = createClient();

    if (!isRegister) {
      const { data: signIn, error: err } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      setLoading(false);
      if (err) {
        setError(ERRORS[err.code ?? ""] ?? GENERIC_ERROR);
        return;
      }
      let target = "/account";
      if (signIn?.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", signIn.user.id)
          .maybeSingle();
        if (profile?.role === "admin") target = "/admin";
      }
      router.push(target);
      router.refresh();
      return;
    }

    const { data, error: err } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone: phone.replace(/[\s\-()]/g, ""),
        },
      },
    });
    setLoading(false);
    if (err) {
      setError(ERRORS[err.code ?? ""] ?? GENERIC_ERROR);
      return;
    }
    if (data.session) {
      router.push("/account");
      router.refresh();
    } else {
      setInfo("Мы отправили письмо для подтверждения. Перейдите по ссылке в нём, затем войдите.");
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-4">
      {isRegister && (
        <>
          <div>
            <label htmlFor="full-name" className="mb-1.5 block text-sm">
              Имя
            </label>
            <input
              id="full-name"
              type="text"
              autoComplete="name"
              maxLength={60}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="phone" className="mb-1.5 block text-sm">
              Телефон
            </label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+7 700 000 00 00"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </div>
        </>
      )}

      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm">
          Пароль
        </label>
        <input
          id="password"
          type="password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {info && <p className="text-sm text-primary">{info}</p>}

      <button
        type="submit"
        disabled={loading || !email.trim() || !password}
        className="inline-flex h-12 w-full items-center justify-center rounded-md bg-primary text-base font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading ? "Подождите…" : isRegister ? "Зарегистрироваться" : "Войти"}
      </button>

      <p className="text-center text-sm text-muted-foreground">
        {isRegister ? (
          <>
            Уже есть аккаунт?{" "}
            <Link href="/login" className="text-primary hover:underline">
              Войти
            </Link>
          </>
        ) : (
          <>
            Нет аккаунта?{" "}
            <Link href="/register" className="text-primary hover:underline">
              Зарегистрироваться
            </Link>
          </>
        )}
      </p>
    </form>
  );
}