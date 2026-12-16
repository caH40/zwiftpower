import IconDateTime from '../../icons/IconDateTime';
import IconRaceType from '../../icons/IconRaceType';

export const seriesPublicColumns = [
  // Столбец с номером строки: заголовок пустой, иконка не выводится.
  { name: '', id: 0 },
  { name: 'Серия заездов', id: 1 },
  { name: 'Тип серии', id: 2, Icon: IconRaceType },
  // На мобильных экранах столбцы организатора и дат скрываются (см. hideOnMobile в CSS).
  { name: 'Организатор', id: 3, hideOnMobile: true },
  { name: 'Дата старта', id: 4, Icon: IconDateTime, hideOnMobile: true },
  { name: 'Дата окончания', id: 5, Icon: IconDateTime, hideOnMobile: true },
];
