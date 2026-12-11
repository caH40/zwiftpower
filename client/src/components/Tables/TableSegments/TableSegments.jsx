import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import classnames from 'classnames/bind';

import IconOpenClose from '../../icons/IconOpenClose';
import IconResultsSmall from '../../icons/IconResultsSmall';
import FinishTime from '../../FinishTime/FinishTime';
import HighlightValueMax from '../Td/HighlightValueMax';
import TdRider from '../Td/TdRider';
import CategoryBox from '../../CategoryBox/CategoryBox';
import SegmentParams from '../../SegmentParams/SegmentParams';
import { secondesToTimeThousandths } from '../../../utils/date-convert';

import styles from '../Table.module.css';

import Thead from './Thead';

import ownStyles from './TableSegments.module.css';

const cx = classnames.bind(styles);

// Количество результатов, отображаемых до раскрытия таблицы.
const VISIBLE_RESULTS_COUNT = 10;

/**
 * Подпись прохождения сегмента в таблице: круг и, если сегмент встречается
 * на круге несколько раз, номер прохождения.
 *
 * @param {Object} result - Результат райдера на сегменте.
 * @returns {string|number} Подпись прохождения.
 */
function getPassageLabel(result) {
  const passCount = result.passCount ?? 1;

  if (passCount > 1) {
    return `${result.lap} / ${result.pass ?? 1}`;
  }

  return result.lap ?? result.attempt;
}

/**
 * Таблица лучших результатов райдеров на одном сегменте заезда.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {Object} props.segment - Сегмент заезда с лучшими результатами райдеров.
 * @param {Array<Object>} [props.results] - Результаты для таблицы (по умолчанию лучшие за весь заезд).
 * @param {(athleteId: number) => void} props.onRiderClick - Обработчик клика по строке райдера.
 * @param {boolean} [props.showCaption] - Показывать название сегмента и его параметры.
 */
export default function TableSegments({
  segment,
  results,
  onRiderClick,
  showCaption = true,
}) {
  // Раскрыта ли скрытая часть таблицы.
  const [isOpened, setIsOpened] = useState(false);

  // zwiftId авторизованного райдера для подсвечивания его результата.
  const { zwiftId } = useSelector((state) => state.checkAuth.value.user);

  // Сортировка по времени: сначала лучший результат.
  const sortedResults = [...(results ?? segment.results ?? [])].sort(
    (a, b) => a.elapsedSeconds - b.elapsedSeconds
  );
  const hasHiddenResults = sortedResults.length > VISIBLE_RESULTS_COUNT;
  const visibleResults = isOpened
    ? sortedResults
    : sortedResults.slice(0, VISIBLE_RESULTS_COUNT);

  return (
    <table className={cx('table', ownStyles.tableLeft)}>
      {showCaption && (
        <caption className={styles.caption}>
          <Link
            className={styles.link}
            to={`/race/statistics/segments/${segment.segmentId}`}
            title="Открыть страницу сегмента со всеми результатами"
          >
            {segment.segmentName || `Сегмент ${segment.segmentId}`}
          </Link>

          {/* Строка параметров сегмента под его названием. */}
          <SegmentParams
            params={segment.params}
            iconSize={16}
            className={ownStyles.params}
          />
        </caption>
      )}
      <colgroup>
        <col className={ownStyles.colRank} />
        <col className={ownStyles.colTime} />
        <col className={ownStyles.colCategory} />
      </colgroup>
      <Thead />
      <tbody>
        {visibleResults.map((result, index) => (
          <tr
            className={cx('hover', { current: zwiftId === result.athleteId })}
            key={result.athleteId}
            onClick={(e) => {
              // Клик по ссылке райдера ведёт в профиль и не открывает окно сегментов.
              if (e.target instanceof Element && e.target.closest('a')) {
                return;
              }

              onRiderClick?.(result.athleteId);
            }}
            title="Показать все сегменты райдера"
          >
            <td className={cx('centerTd')}>{index + 1}</td>
            <td>
              <FinishTime time={secondesToTimeThousandths(result.elapsedSeconds * 1000)} />
            </td>
            <td>
              {result.category ? (
                <CategoryBox showLabel={true} label={result.category} circle={true} />
              ) : (
                '—'
              )}
            </td>
            <TdRider
              profile={{
                firstName: result.profile?.firstName ?? result.firstName ?? '—',
                lastName: result.profile?.lastName ?? result.lastName ?? '',
                imageSrc: result.profile?.imageSrc ?? null,
                countryAlpha3: result.profile?.countryAlpha3 ?? null,
                gender: result.profile?.gender ?? null,
              }}
              profileId={result.athleteId}
            />
            <td>
              {result.avgPower != null ? (
                <HighlightValueMax valueCPRounded={result.avgPower} dimensionValue={'вт'} />
              ) : (
                '—'
              )}
            </td>
            <td>
              {result.wattsPerKg != null ? (
                <HighlightValueMax
                  valueCPRounded={result.wattsPerKg}
                  dimensionValue={'вт/кг'}
                />
              ) : (
                '—'
              )}
            </td>
            <td className={ownStyles.passageCell}>
              <button
                type="button"
                className={ownStyles.passageButton}
                onClick={(e) => {
                  // Кнопка открывает окно сегментов райдера, не дублируя клик по строке.
                  e.stopPropagation();
                  onRiderClick?.(result.athleteId);
                }}
                title="Показать все прохождения сегментов райдера"
                aria-label={`Показать все прохождения сегментов райдера ${[
                  result.profile?.firstName ?? result.firstName,
                  result.profile?.lastName ?? result.lastName,
                ]
                  .filter(Boolean)
                  .join(' ')}`.trim()}
              >
                <span>{getPassageLabel(result)}</span>
                <span className={ownStyles.passageIcon}>
                  <IconResultsSmall squareSize={16} tooltip="" />
                </span>
              </button>
            </td>
          </tr>
        ))}

        {hasHiddenResults && (
          <tr>
            <td className={ownStyles.expand} colSpan={7}>
              <div
                className={ownStyles.expand__icon}
                onClick={() => setIsOpened((prev) => !prev)}
                title={
                  isOpened ? 'Скрыть остальные результаты' : 'Показать остальные результаты'
                }
              >
                <IconOpenClose isOpened={isOpened} />
              </div>
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
