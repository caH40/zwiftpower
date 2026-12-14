/**
 * Интервалы Critical Power для настройки столбцов таблиц.
 * Значения по умолчанию совпадают с columnsCPSlice.
 */
export const CP_COLUMN_GROUP = {
  id: 'cp',
  title: 'Интервалы CP',
  columns: [
    { key: 'cp-5', interval: 5, name: '5с', nameInMenu: '5 секунд', isVisible: true },
    { key: 'cp-15', interval: 15, name: '15с', nameInMenu: '15 секунд', isVisible: false },
    { key: 'cp-30', interval: 30, name: '30с', nameInMenu: '30 секунд', isVisible: true },
    { key: 'cp-60', interval: 60, name: '1м', nameInMenu: '1 минута', isVisible: true },
    { key: 'cp-180', interval: 180, name: '3м', nameInMenu: '3 минуты', isVisible: false },
    { key: 'cp-300', interval: 300, name: '5м', nameInMenu: '5 минут', isVisible: true },
    { key: 'cp-720', interval: 720, name: '12м', nameInMenu: '12 минут', isVisible: true },
    { key: 'cp-1200', interval: 1200, name: '20м', nameInMenu: '20 минут', isVisible: true },
    { key: 'cp-1800', interval: 1800, name: '30м', nameInMenu: '30 минут', isVisible: false },
    { key: 'cp-2400', interval: 2400, name: '40м', nameInMenu: '40 минут', isVisible: true },
    { key: 'cp-3600', interval: 3600, name: '60м', nameInMenu: '60 минут', isVisible: false },
  ],
};
