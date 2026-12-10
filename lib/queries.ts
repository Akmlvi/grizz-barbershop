import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Barber, Service } from "@/lib/data";

interface ServiceRow {
  id: number;
  name: string;
  description: string | null;
  price_kzt: number;
  duration_min: number;
}

interface BarberRow {
  id: number;
  name: string;
  role_title: string | null;
  experience: string | null;
  photo_url: string | null;
}

export async function getServices(): Promise<Service[]> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("services")
    .select("id, name, description, price_kzt, duration_min")
    .eq("is_active", true)
    .order("id");

  if (error) throw new Error(`Failed to load services: ${error.message}`);

  return (data as ServiceRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    price: row.price_kzt,
    duration: row.duration_min,
  }));
}

export async function getBarbers(): Promise<Barber[]> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("barbers")
    .select("id, name, role_title, experience, photo_url")
    .eq("is_active", true)
    .order("id");

  if (error) throw new Error(`Failed to load barbers: ${error.message}`);

  return (data as BarberRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    role: row.role_title ?? "",
    experience: row.experience ?? "",
    photoUrl: row.photo_url,
  }));
}

export interface BarberSchedule {
  barberId: number;
  weekday: number;
  startTime: string;
  endTime: string;
}

interface ScheduleRow {
  barber_id: number;
  weekday: number;
  start_time: string;
  end_time: string;
}

export async function getSchedules(): Promise<BarberSchedule[]> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("barber_schedules")
    .select("barber_id, weekday, start_time, end_time");

  if (error) throw new Error(`Failed to load schedules: ${error.message}`);

  return (data as ScheduleRow[]).map((row) => ({
    barberId: row.barber_id,
    weekday: row.weekday,
    startTime: row.start_time,
    endTime: row.end_time,
  }));
}