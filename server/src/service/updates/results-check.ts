import { ZwiftEvent } from '../../Model/ZwiftEvent.js';
import { handleAndLogError } from '../../errors/error.js';
import { getResultsUpdateWindow } from './results_event/update-window.js';

// types
import { EventWithSubgroup } from '../../types/types.interface.js';

// Время после окончания окна, в течение которого повторяется последнее (полное)
// обновление результатов. Если обновление не удалось, попытки прекращаются.
const FINAL_UPDATE_RETRY_MS = 60 * 60 * 1000;

/**
 * Проверка необходимости обновления результатов в Эвенте.
 *
 * Окно обновления рассчитывается по времени финиша групп Эвента
 * (дистанция, набор высоты, категория группы) в сервисе getResultsUpdateWindow.
 *
 * isLastUpdate: true => произойдет полное обновление CriticalPower в результатах
 * с сохранением PowerCurve и FitFiles райдеров в БД.
 * После успешного полного обновления hasResults изменяется на true
 * и Эвент больше не попадёт в данный блок.
 *
 * @param event Эвент в котором происходит автоматическое обновление результатов
 * @returns необходимость обновления и признак последнего (полного) обновления
 */
export const checkDurationUpdating = async (event: EventWithSubgroup) => {
  try {
    const window = getResultsUpdateWindow({
      eventStart: event.eventStart,
      eventSubgroups: event.eventSubgroups,
      accessExpressionName: event.accessExpressionObj?.name,
    });

    // Не удалось определить время старта Эвента.
    if (!window) {
      return { isLastUpdate: false, needUpdate: false };
    }

    const timeCurrent = Date.now();

    // Время обновления результатов еще не наступило.
    if (timeCurrent < window.start) {
      return { isLastUpdate: false, needUpdate: false };
    }

    // Время обновления результатов закончилось: последнее полное обновление.
    if (timeCurrent > window.end) {
      // Полное обновление не удалось за отведенное время — прекращаем попытки.
      if (timeCurrent > window.end + FINAL_UPDATE_RETRY_MS) {
        await ZwiftEvent.findOneAndUpdate(
          { _id: event._id },
          { $set: { hasResults: true } }
        );

        return { isLastUpdate: false, needUpdate: false };
      }

      return { isLastUpdate: true, needUpdate: true };
    }

    return { isLastUpdate: false, needUpdate: true };
  } catch (error) {
    handleAndLogError(error);
    // при возникновении ошибки не обновлять результаты Эвента
    return { isLastUpdate: false, needUpdate: false };
  }
};
