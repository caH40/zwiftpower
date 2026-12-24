/**
 * Форматирование знаковой корректировки времени в секундах.
 */
export const formatFinishTimeCorrection = (timeInMilliseconds) => {
  const seconds = timeInMilliseconds / 1000;
  const formattedSeconds = Math.abs(seconds).toFixed(3).replace(/\.?0+$/, '');

  return `${seconds < 0 ? '-' : seconds > 0 ? '+' : ''}${formattedSeconds} с`;
};

/**
 * Подсказка для скорректированного финишного времени.
 */
export const finishTimeCorrectionDescription = (correction) => {
  if (!correction) {
    return null;
  }

  return `Корректировка финишного времени: ${formatFinishTimeCorrection(
    correction.timeInMilliseconds
  )}. Причина: ${correction.reason}.`;
};
