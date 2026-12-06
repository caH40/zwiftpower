/**
 * Источники данных о мощности в результатах заезда:
 * FIT-файл (`cpBestEfforts`) и протокол Zwift (`cpBestEffortsProtocol`).
 */

// Интервалы, которые заполняет протокол Zwift: 15 с, 1 мин, 5 мин, 20 мин.
const PROTOCOL_CP_DURATIONS = [15, 60, 300, 1200];

// Цвета иконки мощности: FIT-файл — синий, протокол — светло-зелёный.
export const POWER_SOURCE_COLORS = {
  fit: '#0f4fa8',
  protocol: '#8ce99a',
};

export const POWER_SOURCE_TITLES = {
  fit: 'Мощность из FIT-файла',
  protocol: 'Мощность из протокола Zwift',
};

/**
 * Есть ли в результате мощность, рассчитанная по FIT-файлу.
 * Протокол заполняет только 4 основных интервала, поэтому значения
 * на остальных интервалах — признак данных из FIT-файла.
 *
 * @param {Object} result - Результат райдера в заезде.
 * @returns {boolean} true, если мощность рассчитана по FIT-файлу.
 */
export const hasFitPower = (result) =>
  (result.cpBestEfforts ?? []).some(
    (cp) => cp.watts?.value != null && !PROTOCOL_CP_DURATIONS.includes(cp.duration)
  );

/**
 * Массив CP на интервалах для выбранного источника мощности.
 *
 * @param {Object} result - Результат райдера в заезде.
 * @param {'fit' | 'protocol'} powerSource - Выбранный источник мощности.
 * @returns {Array<Object>} CP на интервалах.
 */
export const getCpBestEfforts = (result, powerSource) => {
  if (powerSource === 'protocol') {
    if (result.cpBestEffortsProtocol?.length) {
      return result.cpBestEffortsProtocol;
    }

    // Старые документы без протокольного массива: у райдера без FIT в cpBestEfforts уже протокол.
    return hasFitPower(result) ? [] : (result.cpBestEfforts ?? []);
  }

  return result.cpBestEfforts ?? [];
};

/**
 * Источник мощности, данные которого отображаются у райдера.
 *
 * @param {Object} result - Результат райдера в заезде.
 * @param {'fit' | 'protocol'} powerSource - Выбранный источник мощности.
 * @returns {'fit' | 'protocol' | null} Источник данных или null, если данных нет.
 */
export const getPowerSource = (result, powerSource) => {
  const hasProtocolData =
    (result.cpBestEffortsProtocol ?? []).some((cp) => cp.watts?.value != null) ||
    (!hasFitPower(result) &&
      (result.cpBestEfforts ?? []).some((cp) => cp.watts?.value != null));

  if (powerSource === 'protocol') {
    return hasProtocolData ? 'protocol' : null;
  }

  return hasFitPower(result) ? 'fit' : hasProtocolData ? 'protocol' : null;
};
