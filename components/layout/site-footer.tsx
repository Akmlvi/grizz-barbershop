import { siteConfig } from "@/lib/data";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>© 2026 {siteConfig.name}. Все права защищены.</p>
        <p>{siteConfig.hours}</p>
      </div>
    </footer>
  );
}