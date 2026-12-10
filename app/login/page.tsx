import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Вход — DishkoStudio" };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="font-heading text-3xl">Вход</h1>
      <p className="mt-2 text-muted-foreground">
        Войдите, чтобы видеть свои записи.
      </p>
      <AuthForm mode="login" />
    </div>
  );
}