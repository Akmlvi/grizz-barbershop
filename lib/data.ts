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
}

export interface Review {
  id: number;
  author: string;
  text: string;
  rating: number; // от 1 до 5
}

// Тестовые данные: адрес и телефон замените на настоящие.
export const siteConfig: SiteConfig = {
  name: "DishkoStudio",
  address: "г. Алматы, адрес уточняется",
  phone: "+7 700 000 00 00",
  hours: "Ежедневно, 10:00 – 21:00",
};

export const services: Service[] = [
  {
    id: 1,
    name: "Мужская стрижка",
    price: 7000,
    duration: 60,
    description: "Консультация, стрижка, мытьё головы и укладка.",
  },
  {
    id: 2,
    name: "Стрижка + борода",
    price: 11000,
    duration: 90,
    description: "Полный комплекс для аккуратного и цельного образа.",
  },
  {
    id: 3,
    name: "Оформление бороды",
    price: 5000,
    duration: 30,
    description: "Подбор формы, чёткий контур и уход за кожей.",
  },
  {
    id: 4,
    name: "Королевское бритьё",
    price: 8000,
    duration: 45,
    description: "Горячее полотенце и классическое бритьё опасной бритвой.",
  },
  {
    id: 5,
    name: "Детская стрижка",
    price: 5000,
    duration: 45,
    description: "Стрижка для мальчиков до 12 лет.",
  },
  {
    id: 6,
    name: "Камуфляж седины",
    price: 6000,
    duration: 40,
    description: "Деликатное тонирование волос и бороды.",
  },
];

export const barbers: Barber[] = [
  {
    id: 1,
    name: "Данияр",
    role: "Старший барбер",
    experience: "8 лет опыта",
  },
  {
    id: 2,
    name: "Арман",
    role: "Барбер",
    experience: "5 лет опыта",
  },
  {
    id: 3,
    name: "Тимур",
    role: "Барбер",
    experience: "3 года опыта",
  },
];

export const reviews: Review[] = [
  {
    id: 1,
    author: "Азамат",
    text: "Лучшая стрижка за последнее время. Атмосфера на высоте.",
    rating: 5,
  },
  {
    id: 2,
    author: "Руслан",
    text: "Записался онлайн за минуту, пришёл вовремя, ждать не пришлось.",
    rating: 5,
  },
  {
    id: 3,
    author: "Ерлан",
    text: "Борода оформлена идеально. Буду ходить постоянно.",
    rating: 5,
  },
];