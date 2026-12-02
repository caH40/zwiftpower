import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import cn from 'classnames';

import useTitle from '../../hook/useTitle';
import { fetchSegmentsCatalog } from '../../redux/features/api/segments/fetchSegments';
import { resetSegmentsCatalog } from '../../redux/features/api/segments/segmentsSlice';
import { HelmetComponent } from '../../components/Helmets/HelmetComponent';
import { STATISTICS_HELMET_PROPS } from '../../assets/helmet-props';

import styles from './Segments.module.css';

// Ключ хранения выбранного варианта отображения в localStorage.
const VIEW_STORAGE_KEY = 'segments-view';

// Типы сегментов для группировки в варианте «Карточками».
const SEGMENT_TYPES = ['Спринты', 'KOM', 'Круги и прочее'];

/**
 * Тип сегмента по его названию.
 *
 * @param {string} name - Название сегмента.
 * @returns {string} Тип сегмента.
 */
function getSegmentType(name) {
  if (/sprint/i.test(name)) {
    return 'Спринты';
  }

  if (/(kom|qom)/i.test(name)) {
    return 'KOM';
  }

  return 'Круги и прочее';
}

/**
 * Группировка сегментов мира по типам.
 *
 * @param {Array<Object>} segments - Сегменты мира.
 * @returns {Array<{ type: string, segments: Array<Object> }>} Группы сегментов.
 */
function groupByType(segments) {
  return SEGMENT_TYPES.map((type) => ({
    type,
    segments: segments.filter((segment) => getSegmentType(segment.name) === type),
  })).filter((group) => group.segments.length);
}

/**
 * Страница со всеми сегментами Zwift, разбитыми по мирам.
 */
export default function Segments() {
  useTitle('Сегменты');

  const dispatch = useDispatch();
  const { catalog, catalogStatus, error } = useSelector((state) => state.segments);

  // Выбранный вариант отображения хранится в localStorage.
  const [view, setView] = useState(
    () => (window.localStorage.getItem(VIEW_STORAGE_KEY) === 'cards' ? 'cards' : 'list')
  );

  const changeView = (nextView) => {
    setView(nextView);
    window.localStorage.setItem(VIEW_STORAGE_KEY, nextView);
  };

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

      {/* Переключение вариантов отображения страницы */}
      <div className={styles.switcher}>
        <button
          type="button"
          className={cn(styles.switchButton, { [styles.switchButton_active]: view === 'list' })}
          onClick={() => changeView('list')}
        >
          Списком
        </button>
        <button
          type="button"
          className={cn(styles.switchButton, { [styles.switchButton_active]: view === 'cards' })}
          onClick={() => changeView('cards')}
        >
          Карточками
        </button>
      </div>

      {catalogStatus === 'loading' && <p className={styles.message}>Загрузка сегментов…</p>}

      {catalogStatus === 'rejected' && (
        <p className={styles.message}>
          {error || 'Не удалось получить список сегментов.'}
        </p>
      )}

      {catalogStatus === 'resolved' && !worlds.length && (
        <p className={styles.message}>Сегменты не найдены.</p>
      )}

      {/* Вариант 1: компактный список по мирам */}
      {view === 'list' &&
        worlds.map((world) => (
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

      {/* Вариант 2: карточки миров с сегментами, сгруппированными по типам */}
      {view === 'cards' && (
        <div className={styles.cards}>
          {worlds.map((world) => {
            // Лёгкие локальные копии мини-карт миров (10–40 КБ) вместо тяжёлых оригиналов CDN.
            const imageSrc = world.worldSlug
              ? `/images/worlds/${world.worldSlug}.webp`
              : world.imageUrl;

            return (
            <article className={styles.card} key={world.worldId}>
              <header
                className={styles.cardHead}
                style={imageSrc ? { backgroundImage: `url("${imageSrc}")` } : undefined}
              >

                <div className={styles.cardHeadline}>
                  <span className={styles.cardTitle}>{world.worldName}</span>
                  <span className={styles.cardCount}>{world.segments.length}</span>
                </div>
              </header>

              <div className={styles.cardBody}>
                {groupByType(world.segments).map((group) => (
                  <div className={styles.typeGroup} key={group.type}>
                    <div className={styles.typeTitle}>
                      {group.type} — {group.segments.length}
                    </div>

                    <ul className={styles.typeList}>
                      {group.segments.map((segment) => (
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
                  </div>
                ))}
              </div>
            </article>
            );
          })}
        </div>
      )}
    </section>
  );
}




