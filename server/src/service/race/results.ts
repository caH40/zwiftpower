import { ZwiftEvent } from '../../Model/ZwiftEvent.js';
import { getResultsCatchup } from '../preparation/catchup.js';
import { getResultsClassicCommon } from '../preparation/classic-common.js';
import { getResultsClassicGroups } from '../preparation/classic-groups.js';
import { getCurrentDocsOnPage } from '../../utils/pagination.js';

// types
import { EventWithSubgroup } from '../../types/types.interface.js';
import { eventResultsDto } from '../../dto/eventResults.dto.js';
import { addRacingScores } from '../preparation/racingscore.js';
import { addTeamAppearance } from '../preparation/teamAppearance.js';

// Количество результатов заезда на одной странице пагинации.
const RESULTS_ON_PAGE = 50;

/**
 * Параметры пагинации и фильтрации результатов заезда.
 */
type TResultsPagination = {
  page?: number; // номер страницы (1...), без номера отдаются все результаты
  category?: string; // категория (подгруппа) для фильтрации протокола
  docsOnPage?: number; // количество результатов на странице
};

/**
 * Получение результатов райдеров в Эвенте из БД
 */
export async function getResultsService(
  eventId: number,
  { page, category, docsOnPage = RESULTS_ON_PAGE }: TResultsPagination = {}
) {
  const eventDB = await ZwiftEvent.findOne({ id: eventId })
    .populate('eventSubgroups')
    .populate({ path: 'seriesId', select: ['name', 'urlSlug'] })
    .lean<EventWithSubgroup>();

  if (!eventDB) {
    throw new Error(`Заезд id=${eventId} не найден на zwiftpower.ru`);
  }

  let eventPrepared = {} as EventWithSubgroup;

  switch (eventDB.typeRaceCustom) {
    case 'catchUp':
      eventPrepared = await getResultsCatchup(eventDB);
      break;
    case 'newbies': // FIXME: в настройках сейчас не используется, если не задействовано в бывших заездах, то убрать!
      eventPrepared = await getResultsClassicGroups(eventDB);
      break;
    case 'classicGroup':
      eventPrepared = await getResultsClassicGroups(eventDB);
      break;
    default: // все остальные обрабатывать как 'classicCommon'
      eventPrepared = await getResultsClassicCommon(eventDB);
  }

  await addRacingScores(eventPrepared);

  // Добавление данных стилизации иконки команды в результаты.
  const resultsWithTeamAppearance = await addTeamAppearance(eventPrepared.results);

  const message = 'Эвент с результаты заезда';

  // Категории всего протокола, а не только текущей страницы: по ним строятся фильтры.
  const categories = [
    ...new Set(
      resultsWithTeamAppearance
        .map((result) => result.subgroupLabel)
        .filter((label): label is string => Boolean(label))
    ),
  ];

  // Фильтрация по категории выполняется на сервере, чтобы пагинация считалась
  // по результатам выбранной категории, а не по всему протоколу.
  const resultsFilteredByCategory =
    category && category !== 'All'
      ? resultsWithTeamAppearance.filter((result) => result.subgroupLabel === category)
      : resultsWithTeamAppearance;

  const resultsDnf = resultsFilteredByCategory.filter(
    (result) => result.disqualification === 'DNF'
  );

  // Без номера страницы отдаются все результаты (редактирование результатов, розыгрыши призов).
  if (!page) {
    return eventResultsDto({
      event: { ...eventPrepared, results: resultsFilteredByCategory },
      message,
      categories,
    });
  }

  // Пагинируются только результаты заезда, сошедшие райдеры отдаются целиком:
  // вкладка «Сход» показывает их без отдельного запроса (иначе при переключении
  // вкладок страница уходила в состояние загрузки и мигала).
  const results = resultsFilteredByCategory.filter(
    (result) => result.disqualification !== 'DNF'
  );

  const pageSize =
    Number.isFinite(docsOnPage) && docsOnPage > 0
      ? Math.trunc(docsOnPage)
      : RESULTS_ON_PAGE;
  const pagination = getCurrentDocsOnPage(results, page, pageSize);

  return eventResultsDto({
    event: { ...eventPrepared, results: pagination.currentDocs, resultsDnf },
    message,
    categories,
    quantityPages: pagination.quantityPages,
    currentPage: pagination.quantityPages ? pagination.currentPage : 1,
    dnfTotal: resultsDnf.length,
  });
}
