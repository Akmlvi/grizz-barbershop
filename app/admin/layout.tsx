import Link from "next/link";

const links = [
  { href: "/admin", label: "Обзор" },
  { href: "/admin/appointments", label: "Записи" },
  { href: "/admin/services", label: "Услуги" },
  { href: "/admin/barbers", label: "Мастера" },
  { href: "/admin/schedule", label: "Расписание" },
  { href: "/admin/clients", label: "Клиенты" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-border pb-4">
        <span className="font-heading text-xl">Админ-панель</span>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}