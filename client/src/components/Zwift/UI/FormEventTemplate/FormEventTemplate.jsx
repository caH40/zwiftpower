import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { fetchEventsForTemplate } from '../../../../redux/features/api/event-template/fetchEventsForTemplate';
import { resetEventsTemplate } from '../../../../redux/features/api/event-template/eventsTemplateSlice';
import { fetchZwiftEventParamsForModerator } from '../../../../redux/features/api/zwift_event_params/fetchZwiftEventParams';
import {
  setMainParams,
  setSubgroupParams,
} from '../../../../redux/features/api/zwift_event_params/zwiftEventParamsSlice';
import { getAlert } from '../../../../redux/features/alertMessageSlice';
import { getTimerLocal } from '../../../../utils/date-local';
import SimpleSelectFunction from '../../../UI/SimpleSelect/SimpleSelectFunction';

import styles from './FormEventTemplate.module.css';

/**
 * Выбор уже созданного заезда из выбранного клуба в качестве шаблона при создании нового Эвента.
 * Копируются все настройки заезда, кроме даты и времени старта.
 */
function FormEventTemplate() {
  const dispatch = useDispatch();
  const { events, status } = useSelector((state) => state.eventsTemplate);
  const { eventMainParams } = useSelector((state) => state.eventParams);

  // Клуб, в котором создается Эвент. Заезды для шаблона берутся из него.
  const clubZwiftId = eventMainParams.microserviceExternalResourceId;

  const [templateId, setTemplateId] = useState('');

  // Получение списка заездов выбранного клуба.
  useEffect(() => {
    if (!clubZwiftId) {
      dispatch(resetEventsTemplate());

      return undefined;
    }

    dispatch(fetchEventsForTemplate({ clubId: clubZwiftId }));

    return () => dispatch(resetEventsTemplate());
  }, [dispatch, clubZwiftId]);

  const options = events.map((event) => ({
    id: event.id,
    name: String(event.id),
    label: `${event.name || 'Без названия'}${
      event.eventStart ? ` · ${getTimerLocal(event.eventStart, 'DDMMYYHm')}` : ''
    }`,
  }));

  /**
   * Применение настроек выбранного заезда к создаваемому Эвенту.
   *
   * @param {string} value - id выбранного заезда.
   */
  const applyTemplate = async (value) => {
    setTemplateId(value);

    if (!value) {
      return;
    }

    // Дата и время старта и клуб в создаваемом Эвенте не изменяются.
    const eventStartBefore = eventMainParams.eventStart;
    const clubBefore = eventMainParams.microserviceExternalResourceId;

    const action = await dispatch(
      fetchZwiftEventParamsForModerator({ eventId: Number(value) })
    );

    if (action.meta.requestStatus !== 'fulfilled') {
      dispatch(
        getAlert({
          message: 'Не удалось получить настройки выбранного заезда',
          type: 'error',
          isOpened: true,
        })
      );

      return;
    }

    const template = action.payload;
    const eventStartTime = new Date(eventStartBefore).getTime();
    const templateStartTime = new Date(template.eventStart).getTime();

    dispatch(
      setMainParams({
        id: 0,
        rulesId: null,
        eventStart: eventStartBefore,
        microserviceExternalResourceId: clubBefore,
      })
    );

    // Время старта групп сохраняет смещение относительно старта Эвента-шаблона.
    template.eventSubgroups.forEach((subgroup) => {
      const subgroupStartTime = new Date(subgroup.eventSubgroupStart).getTime();
      const offset = subgroupStartTime - templateStartTime;

      dispatch(
        setSubgroupParams({
          index: subgroup.label,
          eventSubgroupStart: new Date(
            eventStartTime + (Number.isFinite(offset) ? offset : 0)
          ).toISOString(),
        })
      );
    });

    dispatch(
      getAlert({
        message: 'Настройки заезда скопированы в создаваемый Эвент',
        type: 'success',
        isOpened: true,
      })
    );
  };

  return (
    <>
      <h4 className={styles.title}>Выбор созданного заезда в качестве шаблона</h4>
      <p className={styles.subtitle}>
        Заезды берутся из выбранного клуба. Копируются все настройки заезда, кроме даты и
        времени старта.
      </p>

      <SimpleSelectFunction
        value={templateId}
        reducer={applyTemplate}
        options={options}
        disabled={!clubZwiftId || status === 'loading' || !options.length}
      />
    </>
  );
}

export default FormEventTemplate;
