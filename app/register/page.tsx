import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Регистрация — DishkoStudio" };

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="font-heading text-3xl">Регистрация</h1>
      <p className="mt-2 text-muted-foreground">
        Аккаунт нужен, чтобы управлять своими записями.
      </p>
      <AuthForm mode="register" />
    </div>
  );
}