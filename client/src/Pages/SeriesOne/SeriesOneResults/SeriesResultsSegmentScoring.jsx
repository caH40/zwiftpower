import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import classnames from 'classnames/bind';

import { GENDERS } from '../../../assets/genders';
import { fetchSeriesSegmentStandings } from '../../../redux/features/api/series/fetchSeries';
import { resetSegmentScoringStandings } from '../../../redux/features/api/series/seriesPublicSlice';
import { HelmetSeriesSegmentScoring } from '../../../components/Helmets/HelmetSeriesSegmentScoring';
import CategoryBox from '../../../components/CategoryBox/CategoryBox';
import buttonStyles from '../../../components/UI/Filters/ButtonForFilter/ButtonForFilter.module.css';
import NavBarButtons from '../../../components/UI/NavBarButtons/NavBarButtons';
import SkeletonTable from '../../../components/SkeletonLoading/SkeletonTable/SkeletonTable';
import TdRider from '../../../components/Tables/Td/TdRider';
import ColumnName from '../../../components/Tables/Th/ColumnName';
import tableStyles from '../../../components/Tables/Table.module.css';
import MyTooltip from '../../../HOC/MyTooltip';
import { getButtonClasses } from '../../../utils/buttonClasses';
import { getTimerLocal } from '../../../utils/date-local';
import { getShortSegmentColumnName } from '../../../utils/segment-column-name';

import styles from './SeriesResultsPages.module.css';

const cx = classnames.bind(tableStyles);

const MODES = [
  { value: 'sprint', label: 'Спринт' },
  { value: 'climb', label: 'Гора' },
];

/**
 * Адрес страницы сегментного зачёта с выбранными параметрами.
 */
function getSegmentScoringPath({ urlSlug, scope, mode, gender }) {
  const scopePath = scope === 0 ? 'general' : String(scope);

  return `/series/${urlSlug}/results/segment-scoring/${scopePath}/${mode}/${gender}`;
}

/**
 * Страница «Сегментные зачёты» публичных результатов серии.
 */
export default function SeriesResultsSegmentScoring() {
  const { urlSlug, scope: scopeParam, mode: modeParam, gender: genderParam } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { seriesPublicOne, segmentScoringStandings, segmentScoringStandingsStatus } =
    useSelector((state) => state.seriesPublic);
  const { zwiftId } = useSelector((state) => state.checkAuth.value.user);

  const scope =
    scopeParam === 'general'
      ? 0
      : /^\d+$/.test(scopeParam ?? '')
        ? Number(scopeParam)
        : null;
  const mode = MODES.some((item) => item.value === modeParam) ? modeParam : null;
  const gender = GENDERS.some((item) => item.value === genderParam) ? genderParam : null;
  const isCanonicalPath = scope !== null && mode !== null && gender !== null;
  const [stageOrders, setStageOrders] = useState([]);

  useEffect(() => {
    if (Array.isArray(segmentScoringStandings?.stageOrders)) {
      setStageOrders(segmentScoringStandings.stageOrders);
    }
  }, [segmentScoringStandings]);

  useEffect(() => {
    if (!isCanonicalPath) {
      return undefined;
    }

    dispatch(
      fetchSeriesSegmentStandings({
        urlSlug,
        stageOrder: scope || undefined,
      })
    );

    return () => dispatch(resetSegmentScoringStandings());
  }, [dispatch, urlSlug, scope, isCanonicalPath]);

  if (!isCanonicalPath) {
    return (
      <Navigate
        replace
        to={getSegmentScoringPath({
          urlSlug,
          scope: 0,
          mode: 'sprint',
          gender: 'male',
        })}
      />
    );
  }

  const standingsTable = segmentScoringStandings?.tables?.[mode]?.[gender];
  const columns = standingsTable?.columns ?? [];
  const rows = standingsTable?.rows ?? [];

  return (
    <section className={styles.wrapper}>
      {seriesPublicOne && (
        <HelmetSeriesSegmentScoring
          urlSlug={urlSlug}
          name={seriesPublicOne.name}
          dateStart={getTimerLocal(seriesPublicOne.dateStart, 'DDMMYY')}
          dateEnd={getTimerLocal(seriesPublicOne.dateEnd, 'DDMMYY')}
          organizer={seriesPublicOne.organizer?.name}
          description={seriesPublicOne.mission}
          imageSrc={
            seriesPublicOne.posterUrls?.medium ||
            seriesPublicOne.posterUrls?.original
          }
          scope={scope}
          mode={mode}
          gender={gender}
        />
      )}

      <div className={styles.filters}>
        <NavBarButtons
          items={[
            { id: 0, name: 'Общий зачёт' },
            ...stageOrders.map((order) => ({ id: order, name: `Этап ${order}` })),
          ]}
          activeId={scope}
          onSelect={(nextScope) =>
            navigate(getSegmentScoringPath({ urlSlug, scope: nextScope, mode, gender }))
          }
          ariaLabel="Этап сегментного зачёта"
          selectButtonClassName={styles.selectButton}
        />

        <div className={styles.secondaryGroups}>
          <div className={styles.group}>
            {MODES.map((item, index) => (
              <Link
                key={item.value}
                className={getButtonClasses({
                  styles: buttonStyles,
                  index,
                  quantityBtn: MODES.length,
                  isActive: mode === item.value,
                })}
                to={getSegmentScoringPath({
                  urlSlug,
                  scope,
                  mode: item.value,
                  gender,
                })}
                aria-current={mode === item.value ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className={styles.group}>
            {GENDERS.map((item, index) => (
              <Link
                key={item.value}
                className={getButtonClasses({
                  styles: buttonStyles,
                  index,
                  quantityBtn: GENDERS.length,
                  isActive: gender === item.value,
                })}
                to={getSegmentScoringPath({
                  urlSlug,
                  scope,
                  mode,
                  gender: item.value,
                })}
                aria-current={gender === item.value ? 'page' : undefined}
              >
                {item.label}
              </Link>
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
                <th className={cx('onlyContent')}>
                  <div className={cx('th__box')}>
                    <ColumnName columnName="Место" />
                  </div>
                </th>
                <th className={cx('onlyContent', styles.categoryColumn)}>
                  <div className={cx('th__box')}>
                    <ColumnName columnName="Категория" />
                  </div>
                </th>
                <th className={cx('onlyContent')}>
                  <div className={cx('th__box')}>
                    <ColumnName columnName="Райдер" />
                  </div>
                </th>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    className={cx('centerTd', styles.centerTh)}
                  >
                    <MyTooltip
                      tooltip={[column.fullName || column.name, column.subName]
                        .filter(Boolean)
                        .join(' · ')}
                    >
                      <div>
                        {column.segmentId ? (
                          <Link
                            className={`link ${styles.thLine}`}
                            to={`/race/statistics/segments/${encodeURIComponent(
                              column.segmentId
                            )}?gender=${gender}`}
                          >
                            {column.fullName
                              ? getShortSegmentColumnName(column.name)
                              : column.name}
                          </Link>
                        ) : (
                          <span className={styles.thLine}>
                            {column.fullName
                              ? getShortSegmentColumnName(column.name)
                              : column.name}
                          </span>
                        )}
                        {column.subName ? (
                          <span className={styles.thSubLine}>{column.subName}</span>
                        ) : null}
                      </div>
                    </MyTooltip>
                  </th>
                ))}
                <th
                  className={cx('centerTd', styles.centerTh, 'onlyContent')}
                >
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
                  <td className={cx('centerTd', 'onlyContent')}>{index + 1}</td>
                  <td className={cx('onlyContent', styles.categoryColumn)}>
                    {row.profileData?.category ? (
                      <CategoryBox
                        showLabel={true}
                        label={row.profileData.category}
                        circle={true}
                      />
                    ) : (
                      '—'
                    )}
                  </td>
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
                    <td key={column.key} className={cx('centerTd')}>
                      {row.cells?.[column.key] ? row.cells[column.key] : '-'}
                    </td>
                  ))}
                  <td
                    className={cx(
                      'column--points',
                      'bold',
                      'onlyContent',
                      'centerTd'
                    )}
                  >
                    {row.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
