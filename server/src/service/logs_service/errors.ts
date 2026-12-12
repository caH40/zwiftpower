import { LogsErrorSchema } from '../../types/model.interface.js';
import { filterLogsErrors } from './filter-errors.js';
import { getCurrentDocsOnPage } from '../../utils/pagination.js';
import { getLogSeverity, getSeverityCounts } from './severity.js';

// types
import { LogsError } from '../../Model/LogsError.js';
import { GetLogsAdmins } from '../../types/http.interface.js';
import { TLogsErrorWithSeverity, TSeverityFilter } from '../../common/types/logs.interface.js';

/**
 * Проверка значения фильтра важности из query параметров.
 */
const isSeverityFilter = (value: unknown): value is TSeverityFilter =>
  value === 'all' || value === 'critical' || value === 'major' || value === 'minor';

/**
 * Сервис по обработке запроса логов Ошибок
 */
export async function getLogsErrorsService({
  page = 1,
  docsOnPage = 20,
  search,
  severity = 'all',
}: GetLogsAdmins) {
  const logsDB: LogsErrorSchema[] = await LogsError.find().lean().sort({ timestamp: -1 });

  // фильтрация найденных логов по ключевому слову search
  const logsFiltered = filterLogsErrors(logsDB, search);

  // группа важности для каждой ошибки (critical, major, minor)
  const logsWithSeverity: TLogsErrorWithSeverity[] = logsFiltered.map((log) => ({
    ...log,
    ...getLogSeverity(log),
  }));

  // количество ошибок в группах считается по всем найденным логам, без учета фильтра важности
  const severityCounts = getSeverityCounts(logsWithSeverity);

  const severityFilter: TSeverityFilter = isSeverityFilter(severity) ? severity : 'all';

  const logsBySeverity: TLogsErrorWithSeverity[] =
    severityFilter === 'all'
      ? logsWithSeverity
      : logsWithSeverity.filter((log) => log.severity === severityFilter);

  const { currentDocs, currentPage, quantityPages } = getCurrentDocsOnPage(
    logsBySeverity,
    page,
    docsOnPage
  );

  return {
    logs: currentDocs,
    quantityPages,
    page: currentPage,
    severityCounts,
    message: 'Логи ошибок на сервере',
  };
}

/**
 * Сервис по обработке запроса логов Ошибок
 */
export async function getLogErrorService(id: string) {
  const logsDB: LogsErrorSchema | null = await LogsError.findById(id).lean();

  return logsDB;
}

/**
 * Сервис удаления лого ошибок
 */
export async function deleteLogErrorService(ids: string[]) {
  const response = await LogsError.deleteMany({ _id: ids });

  return { message: `Удалено логов ошибок: ${response?.deletedCount} шт.` };
}
