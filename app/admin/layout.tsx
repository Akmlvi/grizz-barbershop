import Link from "next/link";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-border pb-4">
        <span className="font-heading text-xl">Админ-панель</span>
        <nav className="flex flex-wrap gap-5 text-sm text-muted-foreground">
          <Link href="/admin" className="hover:text-foreground">
            Обзор
          </Link>
          <Link href="/admin/appointments" className="hover:text-foreground">
            Записи
          </Link>
          <Link href="/admin/services" className="hover:text-foreground">
            Услуги
          </Link>
          <Link href="/admin/barbers" className="hover:text-foreground">
            Мастера
          </Link>
        </nav>
      </div>
      {children}
    </div>
  );
}