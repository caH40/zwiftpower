import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import useTitle from '../../hook/useTitle';
import { useViewSwitch } from '../../hook/useViewSwitch';
import { HelmetSeries } from '../../components/Helmets/HelmetSeries';
import { fetchGetSeries } from '../../redux/features/api/series/fetchSeries';
import SeriesSection from '../../components/SeriesSection/SeriesSection';
import { resetPublicSeries } from '../../redux/features/api/series/seriesPublicSlice';
import { getButtonClasses } from '../../utils/buttonClasses';
import IconOpenClose from '../../components/icons/IconOpenClose';

import buttonStyles from '../../components/UI/Filters/ButtonForFilter/ButtonForFilter.module.css';

import styles from './Series.module.css';

export default function Series() {
  const { seriesPublic, status: fetchSeriesStatus } = useSelector(
    (state) => state.seriesPublic
  );
  useTitle('Серии и Туры заездов');

  // Выбранный вариант отображения (карточки/таблица) хранится в localStorage.
  const { view, changeView, viewOptions } = useViewSwitch('series-view');

  // Организатор для фильтрации серий (пустое значение — все организаторы).
  const [organizerId, setOrganizerId] = useState('');

  // Организаторы, серии которых есть в списке (для выбора в селекте).
  const organizers = useMemo(() => {
    const allSeries = [
      seriesPublic?.ongoing,
      seriesPublic?.upcoming,
      seriesPublic?.completed,
    ].flatMap((group) => group ?? []);

    const uniqueOrganizers = new Map();
    for (const { organizer } of allSeries) {
      if (organizer?._id) {
        uniqueOrganizers.set(String(organizer._id), organizer.name);
      }
    }

    return [...uniqueOrganizers.entries()].sort((a, b) =>
      a[1].localeCompare(b[1], undefined, { sensitivity: 'base' })
    );
  }, [seriesPublic]);

  // Серии выбранного организатора; при пустом значении возвращаются все серии.
  const getFilteredSeries = (series) =>
    organizerId ? series?.filter((elm) => String(elm.organizer?._id) === organizerId) : series;

  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchGetSeries());

    return () => dispatch(resetPublicSeries());
  }, [dispatch]);

  return (
    <>
      <HelmetSeries />
      <section className={styles.wrapper}>
        {/* Переключение вариантов отображения страницы */}
        <div className={styles.toolbar}>
          <div className={styles.switcher}>
            {viewOptions.map(({ value, label }, index) => (
              <button
                type="button"
                key={value}
                className={getButtonClasses({
                  styles: buttonStyles,
                  index,
                  quantityBtn: viewOptions.length,
                  isActive: view === value,
                })}
                onClick={() => changeView(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {!!organizers.length && (
            <div className={styles.selectBox}>
              <select
                className={styles.select}
                aria-label="Организатор"
                value={organizerId}
                onChange={(event) => setOrganizerId(event.target.value)}
              >
                <option value="">Все организаторы</option>
                {organizers.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>

              {/* Стрелка (галка) как в остальных селектах проекта */}
              <IconOpenClose />
            </div>
          )}
        </div>

        <SeriesSection
          title="Текущие серии"
          fetchSeriesStatus={fetchSeriesStatus}
          series={getFilteredSeries(seriesPublic?.ongoing)}
          view={view}
        />
        <SeriesSection
          title="Анонсированные серии"
          fetchSeriesStatus={fetchSeriesStatus}
          series={getFilteredSeries(seriesPublic?.upcoming)}
          view={view}
        />
        <SeriesSection
          title="Завершенные серии"
          fetchSeriesStatus={fetchSeriesStatus}
          series={getFilteredSeries(seriesPublic?.completed)}
          view={view}
        />
      </section>
    </>
  );
}
