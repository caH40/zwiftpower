// types
import { LogsAdminUsername } from '../../types/types.interface.js';

/**
 *  Фильтрация найденных логов по ключевому слову search
 */
export const filterLogs = (logs: LogsAdminUsername[], search: string | undefined) => {
  if (!search) {
    return logs;
  }

  const query = search.toLowerCase();

  return logs.filter((log) => {
    if (log.description?.toLowerCase()?.includes(query)) {
      return true;
    }

    if (log.userId?.username?.toLowerCase().includes(query)) {
      return true;
    }

    if (log.role?.toLowerCase().includes(query)) {
      return true;
    }

    if (log.entity?.name?.toLowerCase().includes(query)) {
      return true;
    }

    if (String(log.entity?.id ?? '').includes(search)) {
      return true;
    }

    if (log.event?.name?.toLowerCase().includes(query)) {
      return true;
    }

    if (String(log.event?.id ?? '').includes(search)) {
      return true;
    }

    if (log.details && JSON.stringify(log.details).toLowerCase().includes(query)) {
      return true;
    }

    return false;
  });
};
