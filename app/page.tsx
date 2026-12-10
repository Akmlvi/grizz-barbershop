import Image from "next/image";
import Link from "next/link";
import { BearMark } from "@/components/layout/logo";
import { Clock, MapPin, Phone, Star } from "lucide-react";
import { interiorPhotos, reviews, siteConfig } from "@/lib/data";
import { getBarbers, getServices } from "@/lib/queries";

export default async function HomePage() {
  const [services, barbers] = await Promise.all([getServices(), getBarbers()]);
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,oklch(0.25_0.03_80),transparent_60%)]" />
        <BearMark className="pointer-events-none absolute -right-10 top-1/2 -z-10 hidden size-[28rem] -translate-y-1/2 text-primary/10 md:block" />
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-36">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <p className="mb-4 text-sm uppercase tracking-[0.3em] text-primary">
              Барбершоп · Алматы
            </p>
            <h1 className="font-heading max-w-3xl text-5xl leading-tight sm:text-7xl">
              Стиль, который вы носите уверенно
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              Точные стрижки, ухоженная борода и атмосфера, в которую хочется
              возвращаться. Запишитесь онлайн за минуту.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/booking"
                className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Записаться онлайн
              </Link>
              <Link
                href="#services"
                className="inline-flex h-12 items-center justify-center rounded-md border border-border px-8 text-base transition-colors hover:bg-secondary"
              >
                Смотреть услуги
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* УСЛУГИ */}
      <section id="services" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-20 sm:px-6">
        <h2 className="font-heading text-3xl sm:text-4xl">Популярные услуги</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {services.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/50"
            >
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-lg font-medium">{s.name}</h3>
                <span className="font-heading text-xl text-primary">
                  {s.price.toLocaleString("ru-RU")} ₸
                </span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{s.description}</p>
              <p className="mt-4 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock className="size-4" /> {s.duration} мин
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* МАСТЕРА */}
      <section id="barbers" className="scroll-mt-16 border-y border-border/60 bg-card/40">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="font-heading text-3xl sm:text-4xl">Наши мастера</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {barbers.map((b) => (
              <div key={b.id} className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-gradient-to-br from-secondary to-background">
                  {b.photoUrl ? (
                    <Image
                      src={b.photoUrl}
                      alt={b.name}
                      fill
                      sizes="(min-width: 640px) 33vw, 100vw"
                      className="object-cover object-top"
                    />
                  ) : (
                    <span className="font-heading text-6xl text-primary/70">
                      {b.name[0]}
                    </span>
                  )}
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-medium">{b.name}</h3>
                  <p className="text-sm text-muted-foreground">{b.role}</p>
                  <p className="mt-1 text-sm text-primary">{b.experience}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ИНТЕРЬЕР */}
      {interiorPhotos.length > 0 && (
<section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="font-heading text-3xl sm:text-4xl">Атмосфера студии</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {interiorPhotos.map((photo) => (
            <div
              key={photo.src}
              className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border"
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 640px) 33vw, 100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
      </section>
)}

      {/* ОТЗЫВЫ */}
      {reviews.length > 0 && (
<section id="reviews" className="scroll-mt-16 border-y border-border/60 bg-card/40">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="font-heading text-3xl sm:text-4xl">Отзывы клиентов</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="rounded-xl border border-border bg-card p-6">
                <div className="flex gap-0.5 text-primary">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="size-4 fill-current" />
                  ))}
                </div>
                <blockquote className="mt-4 text-sm leading-relaxed">
                  {r.text}
                </blockquote>
                <figcaption className="mt-4 text-sm text-muted-foreground">
                  {r.author}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
)}

      {/* КОНТАКТЫ */}
      <section id="contacts" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-20 sm:px-6">
        <h2 className="font-heading text-3xl sm:text-4xl">Контакты</h2>
        <ul className="mt-10 space-y-4 text-muted-foreground">
          <li className="flex items-center gap-3">
            <MapPin className="size-5 text-primary" /> {siteConfig.address}
          </li>
          {siteConfig.phone && (
<li className="flex items-center gap-3">
            <Phone className="size-5 text-primary" />{" "}<a href={`tel:${siteConfig.phone.replace(/\s/g, "")}`} className="hover:text-foreground">{siteConfig.phone}</a>
          </li>
)}
          <li className="flex items-center gap-3">
            <Clock className="size-5 text-primary" /> {siteConfig.hours}
          </li>
        </ul>
      </section>
    </>
  );
}