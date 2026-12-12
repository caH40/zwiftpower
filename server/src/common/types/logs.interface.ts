import { LogsErrorSchema } from '../../types/model.interface.js';

/**
 * Группа важности ошибки: критическая, мажорная, минорная.
 */
export type TSeverity = 'critical' | 'major' | 'minor';

/**
 * Выбранная группа важности при фильтрации логов ошибок.
 */
export type TSeverityFilter = TSeverity | 'all';

/**
 * Причина отнесения ошибки к группе важности.
 */
export interface TSeverityInfo {
  severity: TSeverity; // группа важности ошибки
  severityReason: string; // почему ошибка отнесена к этой группе
}

/**
 * Запись лога ошибок с признаком важности (вычисляется при чтении логов).
 */
export type TLogsErrorWithSeverity = LogsErrorSchema & TSeverityInfo;

/**
 * Количество ошибок по группам важности.
 */
export type TSeverityCounts = Record<TSeverity, number> & { total: number };

/**
 * Логи по действиям админов(модераторов)
 */
export interface LogsFetch {
  logs: {
    userId: { username: string };
    date: number;
    description: string;
    event: {
      id: number;
      name: string;
      start: number;
    };
  }[];
  quantityPages: number;
  page: number;
  message: string;
}
/**
 * Логи по Ошибкам на сервере
 */
export interface LogsErrorFetch {
  logs: TLogsErrorWithSeverity[];
  quantityPages: number;
  page: number;
  severityCounts: TSeverityCounts; // количество ошибок по группам важности (с учетом поиска)
  message: string;
}
