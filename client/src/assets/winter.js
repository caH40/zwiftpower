/**
 * Зимнее оформление: конфигурация снежинок.
 * left — позиция по ширине, %; delay/duration — анимация, сек;
 * size — размер, px; opacity — прозрачность.
 */
export const snowflakes = Array.from({ length: 50 }, (_, index) => ({
  id: index,
  left: Math.round((index * 37) % 100),
  delay: -Math.round(((index * 53) % 120) / 10),
  duration: 9 + (index % 7),
  size: 6 + (index % 5) * 2,
  opacity: 0.35 + ((index * 13) % 6) / 10,
}));
