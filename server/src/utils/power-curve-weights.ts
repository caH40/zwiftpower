import { CriticalPower, PowerCurveSchema } from '../types/model.interface.js';

/**
 * Вес для точек удельной мощности. Если в точке нет веса (кривая сохранена до появления поля),
 * вес вычисляется по паре «ватты / вт/кг» одного и того же результата (совпадают длительность и дата).
 *
 * @param {CriticalPower[]} pointsWattsPerKg - Точки удельной мощности.
 * @param {CriticalPower[]} pointsWatts - Точки абсолютной мощности.
 * @returns {CriticalPower[]} Точки удельной мощности с весом.
 */
const addWeightInGrams = (
  pointsWattsPerKg: CriticalPower[] = [],
  pointsWatts: CriticalPower[] = []
): CriticalPower[] =>
  pointsWattsPerKg.map((cp) => {
    if (cp.weightInGrams != null) {
      return cp;
    }

    const wattsPoint = pointsWatts.find(
      (watts) => watts.duration === cp.duration && watts.date === cp.date
    );

    if (!wattsPoint?.value || !cp.value) {
      return cp;
    }

    return { ...cp, weightInGrams: Math.round((wattsPoint.value / cp.value) * 1000) };
  });

/**
 * Кривая мощности с весом райдера в точках удельной мощности.
 *
 * @param {PowerCurveSchema | null} powerCurve - Кривая мощности из БД.
 * @returns {PowerCurveSchema | null} Кривая мощности с весом.
 */
export const addWeightInGramsToPowerCurve = (
  powerCurve: PowerCurveSchema | null
): PowerCurveSchema | null =>
  powerCurve
    ? {
        ...powerCurve,
        pointsWattsPerKg: addWeightInGrams(powerCurve.pointsWattsPerKg, powerCurve.pointsWatts),
      }
    : null;
