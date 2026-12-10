import type { Metadata } from "next";
import { BookingForm } from "@/components/booking/booking-form";
import { getBarbers, getSchedules, getServices } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Онлайн-запись — DishkoStudio",
};

export default async function BookingPage() {
  const [services, barbers, schedules] = await Promise.all([
    getServices(),
    getBarbers(),
    getSchedules(),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="font-heading text-3xl sm:text-4xl">Онлайн-запись</h1>
      <p className="mt-3 text-muted-foreground">
        Выберите услугу, мастера и удобное время. Это займёт минуту.
      </p>
      <BookingForm services={services} barbers={barbers} schedules={schedules} />
    </div>
  );
}