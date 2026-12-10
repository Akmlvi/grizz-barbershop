export interface SiteConfig {
  name: string;
  address: string;
  phone: string;
  hours: string;
}

export interface Service {
  id: number;
  name: string;
  price: number; // в тенге
  duration: number; // в минутах
  description: string;
}

export interface Barber {
  id: number;
  name: string;
  role: string;
  experience: string;
  photoUrl: string | null;
}

export interface Review {
  id: number;
  author: string;
  text: string;
  rating: number; // от 1 до 5
}

export interface InteriorPhoto {
  src: string; // путь внутри папки public, например "/interior/1.jpg"
  alt: string; // краткое описание для незрячих пользователей
}

export const siteConfig: SiteConfig = {
  name: "GRIZZ",
  address: "Алматы, Ауэзова 129, 1 этаж",
  phone: "+7 747 777 27 77",
  hours: "Ежедневно, 10:00 – 21:00",
};

// Пока пусто: раздел «Отзывы» на главной скрыт.
// Добавляйте только реальные отзывы с согласия клиентов.
export const reviews: Review[] = [];

// Пока пусто: раздел «Атмосфера студии» скрыт.
// Положите фото в папку public/interior и добавьте строки, например:
//   { src: "/interior/1.jpg", alt: "Рабочие места барбершопа GRIZZ" },
export const interiorPhotos: InteriorPhoto[] = [
  { src: "/interior/1.jpg", alt: "Рабочие места барбершопа GRIZZ" },
  { src: "/interior/2.jpg", alt: "Зона ожидания" },
  { src: "/interior/3.jpg", alt: "Детали интерьера" },
];