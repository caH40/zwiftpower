export const teamColumns = [
  { name: '№', id: 0 },
  { name: 'Команда', id: 1, sortable: true },
  { name: 'Короткое название', id: 2 },
  { name: 'Участники', id: 3 },
  // На мобильных экранах столбец скрывается (см. hideOnMobile в CSS).
  { name: 'Описание', id: 4, hideOnMobile: true },
];
