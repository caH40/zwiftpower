import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';
import classnames from 'classnames/bind';

import { GENDERS } from '../../../assets/genders';
import { fetchSeriesSegmentStandings } from '../../../redux/features/api/series/fetchSeries';
import { resetSegmentScoringStandings } from '../../../redux/features/api/series/seriesPublicSlice';
import ButtonForFilter from '../../../components/UI/Filters/ButtonForFilter/ButtonForFilter';
import NavBarButtons from '../../../components/UI/NavBarButtons/NavBarButtons';
import SkeletonTable from '../../../components/SkeletonLoading/SkeletonTable/SkeletonTable';
import TdRider from '../../../components/Tables/Td/TdRider';
import ColumnName from '../../../components/Tables/Th/ColumnName';
import tableStyles from '../../../components/Tables/Table.module.css';
import { getButtonPositionClassName } from '../../../utils/buttonClasses';
import { getShortSegmentColumnName } from '../../../utils/segment-column-name';

import styles from './SeriesResultsPages.module.css';

const cx = classnames.bind(tableStyles);

const MODES = [
  { value: 'sprint', label: 'Спринт' },
  { value: 'climb', label: 'Гора' },
];

/**
 * Страница «Сегментные зачёты» публичных результатов серии.
 */
export default function SeriesResultsSegmentScoring() {
  const { urlSlug } = useParams();
  const dispatch = useDispatch();
  const { segmentScoringStandings, segmentScoringStandingsStatus } = useSelector(
    (state) => state.seriesPublic
  );
  const { zwiftId } = useSelector((state) => state.checkAuth.value.user);

  const [scope, setScope] = useState(0);
  const [mode, setMode] = useState('sprint');
  const [gender, setGender] = useState('male');
  const [stageOrders, setStageOrders] = useState([]);

  useEffect(() => {
    if (Array.isArray(segmentScoringStandings?.stageOrders)) {
      setStageOrders(segmentScoringStandings.stageOrders);
    }
  }, [segmentScoringStandings]);

  useEffect(() => {
    dispatch(
      fetchSeriesSegmentStandings({
        urlSlug,
        stageOrder: scope || undefined,
      })
    );

    return () => dispatch(resetSegmentScoringStandings());
  }, [dispatch, urlSlug, scope]);

  const standingsTable = segmentScoringStandings?.tables?.[mode]?.[gender];
  const columns = standingsTable?.columns ?? [];
  const rows = standingsTable?.rows ?? [];

  return (
    <section className={styles.wrapper}>
      <div className={styles.filters}>
        <NavBarButtons
          items={[
            { id: 0, name: 'Общий зачёт' },
            ...stageOrders.map((order) => ({ id: order, name: `Этап ${order}` })),
          ]}
          activeId={scope}
          onSelect={setScope}
          ariaLabel="Этап сегментного зачёта"
          selectButtonClassName={styles.selectButton}
        />

        <div className={styles.secondaryGroups}>
          <div className={styles.group}>
            {MODES.map((item, index) => (
              <ButtonForFilter
                key={item.value}
                positionClassName={getButtonPositionClassName({
                  index,
                  quantityBtn: MODES.length,
                })}
                active={mode === item.value}
                getClick={() => setMode(item.value)}
              >
                {item.label}
              </ButtonForFilter>
            ))}
          </div>
          <div className={styles.group}>
            {GENDERS.map((item, index) => (
              <ButtonForFilter
                key={item.value}
                positionClassName={getButtonPositionClassName({
                  index,
                  quantityBtn: GENDERS.length,
                })}
                active={gender === item.value}
                getClick={() => setGender(item.value)}
              >
                {item.label}
              </ButtonForFilter>
            ))}
          </div>
        </div>
      </div>

      <SkeletonTable status={segmentScoringStandingsStatus} rows={10} height={44} />

      {segmentScoringStandingsStatus === 'rejected' && (
        <p className={styles.message}>
          Не удалось получить таблицы сегментных зачётов серии.
        </p>
      )}

      {segmentScoringStandingsStatus === 'resolved' && !columns.length && (
        <p className={styles.message}>Данных сегментных зачётов пока нет.</p>
      )}

      {!!columns.length && (
        <div className={styles.tableWrap}>
          <table className={cx('table')}>
            <thead>
              <tr>
                <th>
                  <div className={cx('th__box')}>
                    <ColumnName columnName="Место" />
                  </div>
                </th>
                <th>
                  <div className={cx('th__box')}>
                    <ColumnName columnName="Райдер" />
                  </div>
                </th>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    title={[column.fullName || column.name, column.subName]
                      .filter(Boolean)
                      .join(' · ')}
                  >
                    <span className={styles.thLine}>
                      {column.fullName
                        ? getShortSegmentColumnName(column.name)
                        : column.name}
                    </span>
                    {column.subName ? (
                      <span className={styles.thSubLine}>{column.subName}</span>
                    ) : null}
                  </th>
                ))}
                <th>
                  <div className={cx('th__box')}>
                    <ColumnName columnName="Итого" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={row.profileId}
                  className={cx('hover', { current: zwiftId === row.profileId })}
                >
                  <td className={cx('centerTd')}>{index + 1}</td>
                  <TdRider
                    profile={{
                      firstName: row.profileData?.firstName ?? '—',
                      lastName: row.profileData?.lastName ?? '',
                      imageSrc: row.profileData?.imageSrc ?? null,
                      countryAlpha3: row.profileData?.countryAlpha3 ?? null,
                      gender: row.profileData?.gender ?? null,
                    }}
                    profileId={row.profileId}
                  />
                  {columns.map((column) => (
                    <td key={column.key}>{row.cells?.[column.key] ?? 0}</td>
                  ))}
                  <td className={cx('column--points')}>{row.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
