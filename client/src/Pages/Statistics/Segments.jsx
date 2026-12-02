import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import useTitle from '../../hook/useTitle';
import { fetchSegmentsCatalog } from '../../redux/features/api/segments/fetchSegments';
import { resetSegmentsCatalog } from '../../redux/features/api/segments/segmentsSlice';
import { HelmetComponent } from '../../components/Helmets/HelmetComponent';
import { STATISTICS_HELMET_PROPS } from '../../assets/helmet-props';

import styles from './Segments.module.css';

/**
 * Страница со всеми сегментами Zwift, разбитыми по мирам.
 */
export default function Segments() {
  useTitle('Сегменты');

  const dispatch = useDispatch();
  const { catalog, catalogStatus, error } = useSelector((state) => state.segments);

  useEffect(() => {
    dispatch(fetchSegmentsCatalog());

    return () => dispatch(resetSegmentsCatalog());
  }, [dispatch]);

  const worlds = catalog?.worlds ?? [];

  return (
    <section>
      <HelmetComponent {...STATISTICS_HELMET_PROPS.SEGMENTS} />

      <h2 className={styles.title}>Сегменты Zwift</h2>

      <p className={styles.subtitle}>
        Все спринты и KOM, разбитые по мирам. Выберите сегмент, чтобы посмотреть все
        результаты на нём.
      </p>

      {catalogStatus === 'loading' && <p className={styles.message}>Загрузка сегментов…</p>}

      {catalogStatus === 'rejected' && (
        <p className={styles.message}>
          {error || 'Не удалось получить список сегментов.'}
        </p>
      )}

      {catalogStatus === 'resolved' && !worlds.length && (
        <p className={styles.message}>Сегменты не найдены.</p>
      )}

      {worlds.map((world) => (
        <section className={styles.world} key={world.worldId}>
          <h3 className={styles.worldTitle}>
            {world.worldName} — {world.segments.length}
          </h3>

          <ul className={styles.list}>
            {world.segments.map((segment) => (
              <li className={styles.item} key={segment.segmentId}>
                <Link
                  className={styles.link}
                  to={`/race/statistics/segments/${segment.segmentId}`}
                >
                  {segment.name}
                </Link>

                {segment.direction === 'reverse' && (
                  <span className={styles.direction}>reverse</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
