import { TourGCManager } from '../tour/TourGCManager.js';

/**
 * Сервис подсчёта очков в генеральной классификации серии заездов.
 *
 * Суммирует личные очки этапов (`points.personalPoints`), начисленные по таблице
 * очков серии. Классификация сортируется по сумме очков, при равенстве — по времени.
 * DSQ получает 0 очков и не участвует в распределении мест.
 */
export class SeriesPointsGCManager extends TourGCManager {
  /**
   * Для этого сервиса классификация всегда строится по очкам.
   */
  protected isPointsClassification(): boolean {
    return true;
  }
}
