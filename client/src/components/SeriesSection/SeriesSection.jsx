import { renderSkeletonCards } from '../../utils/skeleton-cards';
import SkeletonTable from '../SkeletonLoading/SkeletonTable/SkeletonTable';
import CardSeries from '../CardSeries/CardSeries';
import { SkeletonCardSeries } from '../SkeletonLoading/SkeletonCardSeries/SkeletonCardSeries';
import TitleWithUnderline from '../TitleWithUnderline/TitleWithUnderline';
import TableSeriesPublic from '../Tables/TableSeriesPublic/TableSeriesPublic';

import styles from './SeriesSection.module.css';

export default function SeriesSection({ title, series = [], fetchSeriesStatus, view = 'cards' }) {
  // Название таблицы — название раздела без слова «серии» (например, «Текущие»).
  const tableTitle = title?.replace(/\s+серии$/i, '');

  return (
    <div className={styles.wrapper}>
      {/* В табличном виде название раздела выводится подписью таблицы (как в кабинете организатора) */}
      {view === 'cards' &&
        (fetchSeriesStatus !== 'loading' && series.length === 0 ? null : (
          <TitleWithUnderline tag="h2" size="xl">
            {title}
          </TitleWithUnderline>
        ))}

      {view === 'cards' && (
        <section className={styles.wrapper__cards}>
          {!series.length
            ? renderSkeletonCards({
                count: 4,
                SkeletonComponent: SkeletonCardSeries,
                status: fetchSeriesStatus,
              })
            : null}

          {series.map((elm) => (
            <CardSeries
              key={elm._id}
              name={elm.name}
              urlSlug={elm.urlSlug}
              posterUrls={elm.posterUrls}
              dateStart={elm.dateStart}
              dateEnd={elm.dateEnd}
            />
          ))}
        </section>
      )}

      {view === 'table' && (
        <section>
          <SkeletonTable status={fetchSeriesStatus} rows={4} height={40} needCaption />

          {!!series.length && <TableSeriesPublic series={series} title={tableTitle} />}
        </section>
      )}
    </div>
  );
}
