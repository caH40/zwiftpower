export const logsAdminsColumnsFull = [
  { name: '', id: 0 },
  { name: 'Дата', id: 1 },
  { name: 'User', id: 2 },
  { name: 'Роль', id: 3 },
  { name: 'Действие', id: 4 },
  { name: 'Тип', id: 5 },
  { name: 'Id', id: 6 },
  { name: 'Название', id: 7 },
  { name: 'Старт / детали', id: 8 },
];
export const logsAdminsColumnsLg = [
  { name: '', id: 10 },
  { name: 'Дата', id: 0 },
  { name: 'User', id: 1 },
  { name: 'Роль', id: 2 },
  { name: 'Действие', id: 3 },
  { name: 'Тип', id: 4 },
  { name: 'Id', id: 5 },
  { name: 'Название', id: 6 },
  { name: 'Старт / детали', id: 7 },
];
export const logsAdminsColumnsSm = [
  { name: '', id: 10 },
  { name: 'Дата', id: 0 },
  // { name: 'User', id: 1 },
  { name: 'Действие', id: 2 },
  { name: 'Назв.', id: 4 },
];

export const logsAdminsColumns = (isScreenLg, isScreenSm) => {
  if (!isScreenLg && isScreenSm) return logsAdminsColumnsLg;
  if (!isScreenSm) return logsAdminsColumnsSm;
  return logsAdminsColumnsFull;
};
