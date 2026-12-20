import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import classnames from 'classnames/bind';

import { myAxios } from '../../../../api/axios';
import { getAlert } from '../../../../redux/features/alertMessageSlice';
import { openPopupFormContainer } from '../../../../redux/features/popupFormContainerSlice';
import useTitle from '../../../../hook/useTitle';
import { getTimerLocal } from '../../../../utils/date-local';
import ColumnName from '../../../../components/Tables/Th/ColumnName';
import IconAdd from '../../../../components/icons/IconAdd';
import IconDelete from '../../../../components/icons/IconDelete';
import IconEdit from '../../../../components/icons/IconEdit';
import IconShowResults from '../../../../components/icons/IconShowResults';
import IconCupRank from '../../../../components/icons/IconCupRank';
import tableStyles from '../../../../components/Tables/Table.module.css';

import styles from './OrganizerPointsTables.module.css';

const cx = classnames.bind(tableStyles);

// Базовое распределение очков для новой таблицы.
const DEFAULT_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];

/**
 * Начальный набор правил новой таблицы.
 */
const getDefaultRules = () =>
  DEFAULT_POINTS.map((points, index) => ({ place: index + 1, points }));

/**
 * Сообщение об ошибке запроса.
 */
const getErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Не удалось выполнить запрос';

/**
 * Страница таблиц начисления очков за занятое место.
 */
export default function OrganizerPointsTables({ tableKind = 'race' }) {
  const isSegment = tableKind === 'segment';
  const baseUrl = isSegment
    ? '/api/organizer/segment-points-tables'
    : '/api/organizer/points-tables';
  const pageTitle = isSegment
    ? 'Таблицы начисления очков за место на сегменте'
    : 'Таблицы начисления очков';

  useTitle(pageTitle);

  const dispatch = useDispatch();

  const [tables, setTables] = useState([]);
  const [status, setStatus] = useState('loading');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fallbackPoints, setFallbackPoints] = useState('');
  const [rules, setRules] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  const loadTables = useCallback(async () => {
    setStatus('loading');

    try {
      const response = await myAxios({
        url: baseUrl,
        method: 'get',
      });

      setTables(response.data.tables ?? []);
      setStatus('resolved');
    } catch (error) {
      setStatus('error');
      dispatch(getAlert({ message: getErrorMessage(error), type: 'error', isOpened: true }));
    }
  }, [dispatch, baseUrl]);

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setFallbackPoints('');
    setRules(getDefaultRules());
    setIsFormOpen(true);
  };

  const openEdit = (table) => {
    setEditingId(table._id);
    setName(table.name);
    setDescription(table.description ?? '');
    setFallbackPoints(table.fallbackPoints ?? '');
    setRules(table.rules.map((rule) => ({ ...rule })));
    setIsFormOpen(true);
  };

  const closeForm = () => {
    if (isSaving) {
      return;
    }

    setIsFormOpen(false);
    setEditingId(null);
  };

  const changeRule = (index, property, value) => {
    setRules((previous) =>
      previous.map((rule, ruleIndex) =>
        ruleIndex === index ? { ...rule, [property]: value } : rule
      )
    );
  };

  const addRule = () => {
    setRules((previous) => {
      const maxPlace = previous.reduce(
        (max, rule) => Math.max(max, Number(rule.place) || 0),
        0
      );

      return [...previous, { place: maxPlace + 1, points: 1 }];
    });
  };

  const removeRule = (index) => {
    setRules((previous) => previous.filter((_, ruleIndex) => ruleIndex !== index));
  };

  const saveTable = async (event) => {
    event.preventDefault();

    if (!name.trim()) {
      dispatch(getAlert({ message: 'Укажите название таблицы', type: 'error', isOpened: true }));
      return;
    }

    if (!rules.length) {
      dispatch(getAlert({ message: 'Добавьте хотя бы одно место', type: 'error', isOpened: true }));
      return;
    }

    setIsSaving(true);

    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        fallbackPoints: fallbackPoints === '' ? null : Number(fallbackPoints),
        rules: rules.map((rule) => ({
          place: Number(rule.place),
          points: Number(rule.points),
        })),
      };

      await myAxios({
        url: editingId
          ? `${baseUrl}/${editingId}`
          : baseUrl,
        method: editingId ? 'put' : 'post',
        data: payload,
      });

      dispatch(
        getAlert({
          message: editingId ? 'Таблица обновлена' : 'Таблица создана',
          type: 'success',
          isOpened: true,
        })
      );

      setIsFormOpen(false);
      setEditingId(null);
      await loadTables();
    } catch (error) {
      dispatch(getAlert({ message: getErrorMessage(error), type: 'error', isOpened: true }));
    } finally {
      setIsSaving(false);
    }
  };

  const deleteTable = async (table) => {
    if (!window.confirm(`Удалить таблицу «${table.name}»?`)) {
      return;
    }

    try {
      await myAxios({
        url: `${baseUrl}/${table._id}`,
        method: 'delete',
      });

      dispatch(getAlert({ message: 'Таблица удалена', type: 'success', isOpened: true }));
      await loadTables();
    } catch (error) {
      dispatch(getAlert({ message: getErrorMessage(error), type: 'error', isOpened: true }));
    }
  };

  const openPreview = (table) => {
    dispatch(
      openPopupFormContainer({
        formType: 'pointsTablePreview',
        formProps: { table },
      })
    );
  };

  return (
    <section className={styles.wrapper}>
      <header className={styles.header}>
        <div>
          <h2 className={styles.title}>{pageTitle}</h2>
          <p className={styles.subtitle}>
            {isSegment
              ? 'Общая таблица начисления очков за место на сегменте (спринт и гора, мужчины и женщины).'
              : 'Таблицы начисления очков за занятые места в протоколе.'}
          </p>
        </div>
        <button className={styles.button} type="button" onClick={openCreate}>
          <IconAdd squareSize={18} />
          Создать таблицу
        </button>
      </header>

      {isFormOpen && (
        <form className={styles.form} onSubmit={saveTable}>
          <h3 className={styles.formTitle}>
            {editingId ? 'Редактирование таблицы' : 'Новая таблица начисления очков'}
          </h3>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="points-table-name">
              Название
            </label>
            <input
              className={styles.input}
              id="points-table-name"
              value={name}
              maxLength={100}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="points-table-description">
              Описание
            </label>
            <textarea
              className={styles.textarea}
              id="points-table-description"
              value={description}
              maxLength={500}
              rows={2}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Начисление очков за места</span>
            <div className={styles.rules}>
              <div className={styles.rulesHead}>
                <span>Место</span>
                <span>Очки</span>
                <span />
              </div>
              {rules.map((rule, index) => (
                <div className={styles.ruleRow} key={`${rule.place}-${index}`}>
                  <input
                    className={styles.input}
                    type="number"
                    min={1}
                    value={rule.place}
                    onChange={(event) => changeRule(index, 'place', event.target.value)}
                  />
                  <input
                    className={styles.input}
                    type="number"
                    min={0}
                    value={rule.points}
                    onChange={(event) => changeRule(index, 'points', event.target.value)}
                  />
                  <button
                    className={styles.buttonRemove}
                    type="button"
                    onClick={() => removeRule(index)}
                  >
                    Удалить
                  </button>
                </div>
              ))}
            </div>
            <button className={styles.buttonSecondary} type="button" onClick={addRule}>
              Добавить место
            </button>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="points-table-fallback">
              Остальные (очки для мест, не указанных в таблице)
            </label>
            <input
              className={styles.input}
              id="points-table-fallback"
              type="number"
              min={0}
              placeholder="Не начислять"
              value={fallbackPoints}
              onChange={(event) => setFallbackPoints(event.target.value)}
            />
          </div>

          <div className={styles.formActions}>
            <button className={styles.button} type="submit" disabled={isSaving}>
              {isSaving ? 'Сохранение...' : 'Сохранить'}
            </button>
            <button
              className={styles.buttonSecondary}
              type="button"
              onClick={closeForm}
              disabled={isSaving}
            >
              Отмена
            </button>
          </div>
        </form>
      )}

      {status === 'loading' && <p className={styles.message}>Загрузка таблиц...</p>}

      {status === 'error' && (
        <p className={styles.message}>Не удалось загрузить таблицы.</p>
      )}

      {status === 'resolved' && tables.length === 0 && (
        <p className={styles.message}>
          Таблиц пока нет. Создайте первую таблицу распределения очков.
        </p>
      )}

      {status === 'resolved' && tables.length > 0 && (
        <div className={styles.tableBox}>
          <table className={cx('table')}>
            <thead>
              <tr>
                <th>
                  <ColumnName columnName="Название" />
                </th>
                <th>
                  <ColumnName columnName="Описание" />
                </th>
                <th>
                  <IconCupRank tooltip="Количество мест" />
                </th>
                <th>
                  <ColumnName columnName="Дата" tooltip="Изменена" />
                </th>
                <th>
                  <ColumnName columnName="Управление" />
                </th>
              </tr>
            </thead>
            <tbody>
              {tables.map((table) => (
                <tr className={cx('hover')} key={table._id}>
                    <td>{table.name}</td>
                    <td>{table.description || '—'}</td>
                    <td>{table.rules.length}</td>
                    <td>{getTimerLocal(table.updatedAt, 'DDMMYYHm')}</td>
                    <td>
                      <div className={styles.actions}>
                        <IconShowResults
                          tooltip="Просмотр таблицы очков"
                          getClick={() => openPreview(table)}
                          squareSize={20}
                        />
                        <IconEdit
                          tooltip="Редактировать таблицу"
                          getClick={() => openEdit(table)}
                          squareSize={20}
                        />
                        <IconDelete
                          tooltip="Удалить таблицу"
                          getClick={() => deleteTable(table)}
                          squareSize={20}
                        />
                      </div>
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
