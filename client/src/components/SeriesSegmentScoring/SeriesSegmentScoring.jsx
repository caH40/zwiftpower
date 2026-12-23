import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import { myAxios } from '../../api/axios';
import { serverExpress } from '../../config/environment';
import { getAlert } from '../../redux/features/alertMessageSlice';
import {
  fetchSegmentScoring,
  fetchUpdateSegmentScoring,
  fetchSegmentPointsTables,
  fetchSegmentStandings,
} from '../../redux/features/api/series/segmentScoring/fetchSegmentScoring';
import { resetSegmentScoring } from '../../redux/features/api/series/segmentScoring/segmentScoringSlice';
import Button from '../UI/Button/Button';
import ButtonSimple from '../UI/ButtonSimple/ButtonSimple';
import CheckboxSimple from '../UI/Checkbox/CheckboxSimple';
import ButtonForFilter from '../UI/Filters/ButtonForFilter/ButtonForFilter';
import CategoryBox from '../CategoryBox/CategoryBox';
import ColumnName from '../Tables/Th/ColumnName';
import MyTooltip from '../../HOC/MyTooltip';
import { getShortSegmentColumnName } from '../../utils/segment-column-name';

import styles from './SeriesSegmentScoring.module.css';

const MODES = [
  { id: 'sprint', name: 'Спринт' },
  { id: 'climb', name: 'Гора' },
];

// Номера проездов по умолчанию, если по сегменту ещё нет фактических данных.
const getAttemptsList = (segment) =>
  segment.attempts?.length
    ? segment.attempts
    : Array.from({ length: 10 }, (_, index) => index + 1);

/**
 * Вкладка «Сегментные зачёты»: выбор этапов, сегментов и проездов (попыток),
 * за которые начисляются очки в спринтерский и горный зачёты (М/Ж).
 * @param {Object} props - Пропсы компонента.
 * @param {string} props.seriesId - _id серии.
 * @param {Array<Object>} props.stages - Этапы серии из seriesOne.stages.
 * @param {Function} props.setTrigger - Триггер обновления данных серии.
 */
export default function SeriesSegmentScoring({ seriesId, stages, setTrigger }) {
  const dispatch = useDispatch();

  const { settings, pointsTables, standings } = useSelector((state) => state.seriesSegmentScoring);

  // Этапы с сегментами (по маршрутам заездов).
  const [stageSegments, setStageSegments] = useState([]);
  const [loadingSegments, setLoadingSegments] = useState(true);

  // Выбранный этап и выбранные сегменты/проезды.
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [checked, setChecked] = useState({}); // segmentId -> Set(attempt)
  const [pointsTable, setPointsTable] = useState('');
  const [saving, setSaving] = useState(false);

  // Просмотр таблиц зачётов: генеральный зачёт или конкретный этап.
  const [standingsScope, setStandingsScope] = useState(0); // 0 — генеральный
  const [standingsMode, setStandingsMode] = useState('sprint');
  const [standingsGender, setStandingsGender] = useState('male');

  useEffect(() => {
    dispatch(fetchSegmentScoring({ seriesId }));
    dispatch(fetchSegmentPointsTables());

    return () => dispatch(resetSegmentScoring());
  }, [dispatch, seriesId]);

  useEffect(() => {
    const load = async () => {
      setLoadingSegments(true);
      try {
        const response = await myAxios({
          url: `${serverExpress}/api/organizer/series/segment-scoring/${seriesId}/stage-segments`,
          method: 'get',
        });
        setStageSegments(response.data.stages ?? []);
      } catch (error) {
        dispatch(
          getAlert({
            message: error?.response?.data?.message || 'Не удалось загрузить сегменты этапов',
            type: 'error',
            isOpened: true,
          })
        );
      } finally {
        setLoadingSegments(false);
      }
    };

    if (seriesId) {
      load();
    }
  }, [dispatch, seriesId]);

  // Инициализация формы из настроек сервера.
  useEffect(() => {
    if (!settings) {
      return;
    }

    const map = {};
    for (const stage of settings.stages ?? []) {
      for (const segment of stage.segments ?? []) {
        map[`${stage.order}:${segment.segmentId}`] = new Set(
          (segment.attempts ?? []).map((a) => Number(a.attempt))
        );
      }
    }
    setChecked(map);
    setPointsTable(settings.pointsTable ? String(settings.pointsTable) : '');
  }, [settings]);

  const stageOptions = useMemo(
    () => stageSegments.filter((s) => s.segments?.length),
    [stageSegments]
  );

  const activeStage = stageSegments.find((s) => s.order === selectedOrder) ?? stageOptions[0];

  const toggleAttempt = (segmentId, attempt) => {
    const key = `${activeStage.order}:${segmentId}`;
    setChecked((prev) => {
      const next = { ...prev };
      const set = new Set(prev[key] ?? []);
      if (set.has(attempt)) {
        set.delete(attempt);
      } else {
        set.add(attempt);
      }
      next[key] = set;
      return next;
    });
  };

  // Отметить все проезды сегментов выбранного этапа.
  const handleSelectAllAttempts = () => {
    if (!activeStage) {
      return;
    }

    setChecked((prev) => {
      const next = { ...prev };
      for (const segment of activeStage.segments) {
        next[`${activeStage.order}:${segment.segmentId}`] = new Set(getAttemptsList(segment));
      }
      return next;
    });
  };

  // Снять все отметки с проездов сегментов выбранного этапа.
  const handleClearAllAttempts = () => {
    if (!activeStage) {
      return;
    }

    setChecked((prev) => {
      const next = { ...prev };
      for (const segment of activeStage.segments) {
        next[`${activeStage.order}:${segment.segmentId}`] = new Set();
      }
      return next;
    });
  };

  const handleSave = async () => {
    if (!activeStage) {
      return;
    }

    setSaving(true);
    try {
      const stagesPayload = stageSegments.map((stage) => {
        const segments = (stage.segments ?? [])
          .map((segment) => {
            const set = checked[`${stage.order}:${segment.segmentId}`];
            return {
              segmentId: segment.segmentId,
              name: segment.name,
              mode: segment.type,
              attempts: [...(set ?? [])]
                .sort((a, b) => a - b)
                .map((attempt) => ({ attempt })),
            };
          })
          .filter((segment) => segment.attempts.length > 0);

        return { order: stage.order, segments };
      });

      await dispatch(
        fetchUpdateSegmentScoring({
          seriesId,
          pointsTable: pointsTable || null,
          stages: stagesPayload,
        })
      ).unwrap();

      setTrigger((prev) => !prev);
      dispatch(fetchSegmentStandings({ seriesId, stageOrder: standingsScope || undefined }));
    } catch (error) {
      console.log(error); // eslint-disable-line
    } finally {
      setSaving(false);
    }
  };

  // Загрузка таблиц зачётов при изменении области просмотра.
  useEffect(() => {
    if (!seriesId) {
      return;
    }
    dispatch(fetchSegmentStandings({ seriesId, stageOrder: standingsScope || undefined }));
  }, [dispatch, seriesId, standingsScope]);

  const standingsTable = standings?.tables?.[standingsMode]?.[standingsGender];

  const isAllAttemptsChecked =
    !!activeStage &&
    activeStage.segments.every((segment) => {
      const checkedAttempts = checked[`${activeStage.order}:${segment.segmentId}`];
      return getAttemptsList(segment).every((attempt) => checkedAttempts?.has(attempt));
    });

  const hasCheckedAttempts =
    !!activeStage &&
    activeStage.segments.some(
      (segment) => (checked[`${activeStage.order}:${segment.segmentId}`]?.size ?? 0) > 0
    );

  return (
    <div className={styles.wrapper}>
      <h3 className={styles.title}>Сегментные зачёты</h3>

      <p className={styles.hint}>
        Выберите этап, отметьте сегменты его маршрута и проезды (попытки), за которые
        начисляются очки в спринтерский и горный зачёты. Очками считается место в каждом
        выбранном проезде, отдельно по полу.
      </p>

      <div className={styles.box__table}>
        <label className={styles.label} htmlFor={'pointsTable-SeriesSegmentScoring'}>
          Таблица начисления очков за место на сегменте:
        </label>
        <select
          id="pointsTable-SeriesSegmentScoring"
          className={styles.select}
          value={pointsTable}
          onChange={(e) => setPointsTable(e.target.value)}
          disabled={saving}
        >
          <option value="">— не выбрана —</option>
          {pointsTables.map((table) => (
            <option key={table._id} value={table._id}>
              {table.name}
            </option>
          ))}
        </select>
      </div>

      {loadingSegments ? (
        <p>Загрузка сегментов этапов…</p>
      ) : !stageOptions.length ? (
        <p>У этапов серии нет сегментов на маршрутах.</p>
      ) : (
        <>
          <div className={styles.menu}>
            {stageOptions.map((stage, index) => (
              <ButtonForFilter
                key={stage.order}
                positionClassName={
                  index === 0
                    ? stageOptions.length === 1
                      ? 'button__solo'
                      : 'button__left'
                    : index === stageOptions.length - 1
                      ? 'button__right'
                      : 'button__center'
                }
                active={(selectedOrder ?? stageOptions[0].order) === stage.order}
                getClick={() => setSelectedOrder(stage.order)}
              >
                {`Этап ${stage.order}`}
              </ButtonForFilter>
            ))}
          </div>

          {activeStage && (
            <div className={styles.stage}>
              <div className={styles.stage__head}>
                <h4 className={styles.stage__title}>
                  Этап {activeStage.order}
                  {stages?.find((s) => s.order === activeStage.order)?.label
                    ? `: ${stages.find((s) => s.order === activeStage.order).label}`
                    : ''}
                </h4>

                <div className={styles.stage__actions}>
                  <ButtonSimple
                    type="button"
                    onClick={handleSelectAllAttempts}
                    disabled={isAllAttemptsChecked}
                    title="Отметить все проезды этого этапа"
                    aria-label="Отметить все проезды этого этапа"
                  >
                    Отметить
                  </ButtonSimple>
                  <ButtonSimple
                    type="button"
                    theme="orange"
                    onClick={handleClearAllAttempts}
                    disabled={!hasCheckedAttempts}
                    title="Снять все отметки на этом этапе"
                    aria-label="Снять все отметки на этом этапе"
                  >
                    Снять
                  </ButtonSimple>
                </div>
              </div>

              {MODES.map((mode) => {
                const modeSegments = activeStage.segments.filter((s) => s.type === mode.id);

                if (!modeSegments.length) {
                  return null;
                }

                return (
                  <div key={mode.id} className={styles.mode}>
                    <h5 className={styles.mode__title}>{mode.name}</h5>
                    {modeSegments.map((segment) => {
                      const checkedAttempts =
                        checked[`${activeStage.order}:${segment.segmentId}`] ?? new Set();
                      // Номера проездов: фактические из заездов этапа, иначе 1..10.
                      const attemptsList = getAttemptsList(segment);

                      return (
                        <div key={segment.segmentId} className={styles.segment}>
                          <span className={styles.segment__name}>{segment.name}</span>
                          <div className={styles.segment__attempts}>
                            {attemptsList.map((attempt) => (
                              <label key={attempt} className={styles.attempt}>
                                <CheckboxSimple
                                  checked={checkedAttempts.has(attempt)}
                                  handleCheckboxChange={() =>
                                    toggleAttempt(segment.segmentId, attempt)
                                  }
                                  name={`${activeStage.order}:${segment.segmentId}:${attempt}`}
                                  aria-label={`${segment.name}: проезд ${attempt}`}
                                />
                                <span>{attempt}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <div className={styles.box__btn}>
        <Button getClick={handleSave} disabled={saving || !activeStage}>
          Сохранить
        </Button>
      </div>

      <section className={styles.standings}>
        <h3 className={styles.title}>Таблицы зачётов</h3>

        <div className={styles.standings__filters}>
          <div className={styles.menu}>
            <ButtonForFilter
              positionClassName={'button__left'}
              active={standingsScope === 0}
              getClick={() => setStandingsScope(0)}
            >
              Общий зачёт
            </ButtonForFilter>
            {stageOptions.map((stage, index) => (
              <ButtonForFilter
                key={stage.order}
                positionClassName={
                  index === stageOptions.length - 1 ? 'button__right' : 'button__center'
                }
                active={standingsScope === stage.order}
                getClick={() => setStandingsScope(stage.order)}
              >
                {`Этап ${stage.order}`}
              </ButtonForFilter>
            ))}
          </div>

          <div className={styles.menu}>
            {MODES.map((mode) => (
              <ButtonForFilter
                key={mode.id}
                positionClassName={'button__center'}
                active={standingsMode === mode.id}
                getClick={() => setStandingsMode(mode.id)}
              >
                {mode.name}
              </ButtonForFilter>
            ))}
            <ButtonForFilter
              positionClassName={'button__center'}
              active={standingsGender === 'male'}
              getClick={() => setStandingsGender('male')}
            >
              Мужчины
            </ButtonForFilter>
            <ButtonForFilter
              positionClassName={'button__right'}
              active={standingsGender === 'female'}
              getClick={() => setStandingsGender('female')}
            >
              Женщины
            </ButtonForFilter>
          </div>
        </div>

        {!standingsTable?.columns?.length ? (
          <p className={styles.hint}>Данных зачёта пока нет.</p>
        ) : (
          <div className={styles.standings__table}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.onlyContent}>
                    <ColumnName columnName="Место" />
                  </th>
                  <th className={`${styles.onlyContent} ${styles.categoryColumn}`}>
                    <ColumnName columnName="Категория" />
                  </th>
                  <th className={styles.riderColumn}>
                    <ColumnName columnName="Райдер" />
                  </th>
                  {standingsTable.columns.map((column) => (
                    <th key={column.key}>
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
                              )}?gender=${standingsGender}`}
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
                  <th className={styles.onlyContent}>Итого</th>
                </tr>
              </thead>
              <tbody>
                {standingsTable.rows.map((row, index) => (
                  <tr key={row.profileId}>
                    <td className={styles.onlyContent}>{index + 1}</td>
                    <td className={`${styles.onlyContent} ${styles.categoryColumn}`}>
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
                    <td className={styles.riderColumn}>
                      {`${row.profileData?.firstName ?? ''} ${row.profileData?.lastName ?? ''}`.trim() ||
                        row.profileId}
                    </td>
                    {standingsTable.columns.map((column) => (
                      <td key={column.key}>
                        {row.cells?.[column.key] ? row.cells[column.key] : '-'}
                      </td>
                    ))}
                    <td className={`${styles.totalBold} ${styles.onlyContent}`}>
                      {row.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
