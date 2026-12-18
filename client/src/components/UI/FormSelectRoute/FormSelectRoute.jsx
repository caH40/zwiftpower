import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import classnames from 'classnames/bind';

import { worlds } from '../../../assets/zwift/lib/esm/worlds';
import useBlockParameters from '../../../hook/useBlockParameters';
import { closePopupFormContainer } from '../../../redux/features/popupFormContainerSlice';
import { getButtonPositionClassName } from '../../../utils/buttonClasses';
import ColumnName from '../../Tables/Th/ColumnName';
import IconArrows from '../../icons/IconArrows';
import Button from '../Button/Button';
import ButtonForFilter from '../Filters/ButtonForFilter/ButtonForFilter';
import selectStyles from '../SimpleSelect/SimpleSelect.module.css';
import tableStyles from '../../Tables/Table.module.css';

import styles from './FormSelectRoute.module.css';

const cx = classnames.bind(tableStyles);

const SPORT_OPTIONS = [
  { value: 'cycling', label: 'Вело' },
  { value: 'running', label: 'Бег' },
];

const SORT_COLUMNS = [
  { field: 'name', name: 'Название' },
  { field: 'distance', name: 'Расстояние' },
  { field: 'elevation', name: 'Подъем' },
];

/**
 * Выбор карты и маршрута для подгруппы заезда в попапе.
 */
export default function FormSelectRoute({ mapId, routeId, groupNumber, sport }) {
  const dispatch = useDispatch();
  const routes = useSelector((state) => state.assets.allRoutes);
  const { inputHandler } = useBlockParameters(groupNumber);

  const [selectedMapId, setSelectedMapId] = useState(Number(mapId));
  const [selectedRouteId, setSelectedRouteId] = useState(Number(routeId));
  const [sportFilter, setSportFilter] = useState(
    String(sport).toLowerCase() === 'running' ? 'running' : 'cycling'
  );
  const [sortField, setSortField] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');

  const mapOptions = useMemo(() => {
    const available = worlds.filter((world) =>
      routes.some(
        (route) =>
          route.world?.toLowerCase() === world.slug.toLowerCase() &&
          route.sports?.includes(sportFilter)
      )
    );

    return available.sort((a, b) =>
      a.name.toLowerCase().localeCompare(b.name.toLowerCase(), 'en')
    );
  }, [routes, sportFilter]);

  useEffect(() => {
    if (!mapOptions.some((world) => world.id === Number(selectedMapId))) {
      setSelectedMapId(mapOptions[0]?.id ?? null);
    }
  }, [mapOptions, selectedMapId]);

  const worldCurrent = worlds.find((world) => world.id === Number(selectedMapId));

  const routesForWorld = useMemo(() => {
    if (!worldCurrent?.slug) {
      return [];
    }

    return routes
      .filter(
        (route) =>
          route.world?.toLowerCase() === worldCurrent.slug.toLowerCase() &&
          route.sports?.includes(sportFilter)
      )
      .sort((a, b) => {
        let compareValue;

        if (sortField === 'distance') {
          compareValue = (Number(a.distance) || 0) - (Number(b.distance) || 0);
        } else if (sortField === 'elevation') {
          compareValue = (Number(a.elevation) || 0) - (Number(b.elevation) || 0);
        } else {
          compareValue = a.name.toLowerCase().localeCompare(b.name.toLowerCase(), 'en');
        }

        return sortDirection === 'asc' ? compareValue : -compareValue;
      });
  }, [routes, sportFilter, sortDirection, sortField, worldCurrent?.slug]);

  useEffect(() => {
    if (!routesForWorld.some((route) => route.id === selectedRouteId)) {
      setSelectedRouteId(routesForWorld[0]?.id ?? null);
    }
  }, [routesForWorld, selectedRouteId]);

  const selectedRoute = routesForWorld.find((route) => route.id === selectedRouteId);

  const handleSort = (field) => {
    if (field === sortField) {
      setSortDirection((previous) => (previous === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleApply = () => {
    if (!selectedRouteId) {
      return;
    }

    dispatch(
      inputHandler({
        mapId: Number(selectedMapId),
        routeId: Number(selectedRouteId),
        index: groupNumber,
      })
    );
    dispatch(closePopupFormContainer());
  };

  return (
    <div className={styles.wrapper}>
      <h3 className={styles.title}>Выбор маршрута</h3>

      <div className={styles.controls}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="route-select-map">
            Карта
          </label>
          <div className={selectStyles.wrapper__select}>
            <select
              id="route-select-map"
              className={selectStyles.select}
              value={selectedMapId ?? ''}
              onChange={(event) => setSelectedMapId(Number(event.target.value))}
            >
              {mapOptions.map((world) => (
                <option key={world.id} value={world.id}>
                  {world.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Вид спорта</span>
          <div className={styles.sports}>
            {SPORT_OPTIONS.map((option, index) => (
              <ButtonForFilter
                key={option.value}
                positionClassName={getButtonPositionClassName({
                  index,
                  quantityBtn: SPORT_OPTIONS.length,
                })}
                active={sportFilter === option.value}
                getClick={() => setSportFilter(option.value)}
              >
                {option.label}
              </ButtonForFilter>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.routes}>
        <table className={cx('table')}>
          <thead>
            <tr>
              {SORT_COLUMNS.map((column) => (
                <th key={column.field}>
                  <div className={styles.sortHeader}>
                    <ColumnName
                      columnName={column.name}
                      tooltip={column.field === 'elevation' ? 'Набор высоты' : undefined}
                    />
                    <IconArrows
                      columnName={column.field}
                      getClick={handleSort}
                      squareSize={16}
                      activeDate={{
                        isActive: sortField === column.field,
                        isRasing: sortDirection === 'asc',
                      }}
                    />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {routesForWorld.map((route) => (
              <tr
                key={route.id}
                className={cx('hover', { current: selectedRouteId === route.id })}
                onClick={() => setSelectedRouteId(route.id)}
              >
                <td>{route.name}</td>
                <td>{Math.round(Number(route.distance) * 100) / 100} км</td>
                <td>{route.elevation} м</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!routesForWorld.length && (
          <p className={styles.empty}>Для выбранной карты маршрутов нет.</p>
        )}
      </div>

      <div className={styles.footer}>
        <div className={styles.selected}>
          {selectedRoute?.imageUrl && (
            <img
              className={styles.mapImage}
              src={selectedRoute.imageUrl}
              alt={`Карта маршрута ${selectedRoute.name}`}
            />
          )}
        </div>
        <div className={styles.buttons}>
          <Button getClick={() => dispatch(closePopupFormContainer())} addCls="back">
            Отмена
          </Button>
          <Button getClick={handleApply} disabled={!selectedRouteId}>
            Применить
          </Button>
        </div>
      </div>
    </div>
  );
}
