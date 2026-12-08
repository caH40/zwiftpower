import { ZwiftEvent } from '../../../Model/ZwiftEvent.js';
import { ZwiftResult } from '../../../Model/ZwiftResult.js';
import { ZwiftSignedRiders } from '../../../Model/ZwiftSignedRiders.js';

import { getEventsFiltered } from './events-filter.js';

// types
import { GetEvents, TResponseService } from '../../../types/http.interface.js';
import { eventsForSeriesDto, eventsListDto } from '../../../dto/eventsList.dto.js';
import { TEventsForSeriesResponseDB } from '../../../types/mongodb-response.types.js';
import { TEventsForSeriesDto } from '../../../types/dto.interface.js';
import { EventWithSubgroupAndSeries } from '../../../types/types.interface.js';
import { Types } from 'mongoose';
import { EventRepository } from '../../../repositories/Event.js';

/**
 * получение всех эвентов для расписания (started:false) или для списка эвентов с результатами
 */
export async function getEventsService({
  started,
  target,
  page = 1,
  docsOnPage = 20,
  search,
  organizerId,
  zwiftId,
}: GetEvents) {
  const isStarted = started === 'true' ? true : false;

  const query = {
    started: isStarted,
    ...(organizerId && { organizerId }),
  };

  const eventRepository = new EventRepository();
  const eventsDB = await eventRepository.getEventsForResultsAndSchedule(query);

  // Подгруппы заездов, где участник зарегистрирован (расписание), и заезды,
  // в которых он участвовал (результаты) — поиск по основному ZwiftId.
  const riderId = toRiderId(zwiftId);
  const signedSubgroupIds = !isStarted && riderId ? await getSignedSubgroupIds(riderId) : null;
  const participatedEventIds =
    isStarted && riderId ? await getParticipatedEventIds(riderId) : null;

  // Отметка статуса участника в заездах страницы.
  const markStatus = (events: EventWithSubgroupAndSeries[]) => {
    if (!signedSubgroupIds && !participatedEventIds) {
      return events;
    }

    return events.map((event) => {
      const isSigned = signedSubgroupIds
        ? event.eventSubgroups.some((subgroup) =>
            signedSubgroupIds.has(String(subgroup._id))
          )
        : false;

      const isParticipated = participatedEventIds
        ? participatedEventIds.has(String(event._id))
        : false;

      return { ...event, isSigned, isParticipated };
    });
  };

  // Фильтрация по имени
  const eventsFiltered = getEventsFiltered(eventsDB, search);

  // сортировка групп по убыванию
  for (const event of eventsFiltered) {
    event.eventSubgroups.sort((a, b) => a.label - b.label);
  }

  // возвращаются только заезды, стартующие сегодня и завтра
  if (target === 'preview' && !isStarted) {
    eventsFiltered.sort(
      (a, b) => new Date(a.eventStart).getTime() - new Date(b.eventStart).getTime()
    );

    const events = eventsFiltered.filter((event) => {
      const dateToday = new Date().toLocaleDateString();

      const millisecondsInDay = 24 * 60 * 60 * 1000;
      const dateTomorrow = new Date(Date.now() + millisecondsInDay).toLocaleDateString();

      const checkDate = (date: string) => new Date(date).toLocaleDateString();

      const notStarted = Date.now() < new Date(event.eventStart).getTime();
      const isToday = checkDate(event.eventStart) === dateToday;
      const isTomorrow = checkDate(event.eventStart) === dateTomorrow;

      if ((isToday || isTomorrow) && notStarted) return true;
      return false;
    });

    return eventsListDto({ events: markStatus(events), message: 'Получены все заезды' });
  }

  eventsFiltered.sort((a, b) => {
    if (isStarted) {
      return new Date(b.eventStart).getTime() - new Date(a.eventStart).getTime();
    } else {
      return new Date(a.eventStart).getTime() - new Date(b.eventStart).getTime();
    }
  });

  // пагинация
  const quantityPages = Math.ceil(eventsFiltered.length / docsOnPage);
  const sliceStart = page * docsOnPage - docsOnPage;
  const sliceEnd = docsOnPage * page;
  const eventsSliced = eventsFiltered.slice(sliceStart, sliceEnd);

  return eventsListDto({
    events: markStatus(eventsSliced),
    quantityPages,
    message: 'Получены все заезды',
  });
}

/**
 * Приведение ZwiftId участника из query к числу.
 *
 * @param {number} [zwiftId] - ZwiftId участника.
 * @returns {number | null} ZwiftId или null, если не передан или некорректен.
 */
function toRiderId(zwiftId?: number): number | null {
  const riderId = Number(zwiftId);

  return Number.isFinite(riderId) && riderId > 0 ? riderId : null;
}

/**
 * Id подгрупп, в которых зарегистрирован участник.
 *
 * @param {number} riderId - ZwiftId участника.
 * @returns {Promise<Set<string>>} Id подгрупп (ObjectId строкой).
 */
async function getSignedSubgroupIds(riderId: number): Promise<Set<string>> {
  const signedRiders = await ZwiftSignedRiders.find(
    { id: riderId },
    { _id: 0, subgroup: 1 }
  ).lean<{ subgroup: Types.ObjectId }[]>();

  return new Set(signedRiders.map((rider) => String(rider.subgroup)));
}

/**
 * Id заездов, в которых участвовал участник.
 *
 * @param {number} riderId - ZwiftId участника.
 * @returns {Promise<Set<string>>} Id заездов (ObjectId строкой).
 */
async function getParticipatedEventIds(riderId: number): Promise<Set<string>> {
  const eventIds = await ZwiftResult.distinct('zwiftEventId', { profileId: riderId });

  return new Set(eventIds.filter(Boolean).map((eventId) => String(eventId)));
}

/**
 * Получение всех эвентов Организатора для добавления в серию заездов.
 *
 * @param {Object} params - Параметры запроса.
 * @param {Types.ObjectId} params.organizerId - Идентификатор организатора.
 * @returns {Promise<TResponseService<TEventsForSeriesDto[]>>} Объект с данными о доступных эвентах.
 */
export async function getEventsForSeriesService({
  organizerId,
}: {
  organizerId?: Types.ObjectId;
}): Promise<TResponseService<TEventsForSeriesDto[]>> {
  const twoMonthsAgo = new Date();
  twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
  const twoMonthsAgoISO = twoMonthsAgo.toISOString();

  // Получение Эвентов, которые не включены в Серии.
  const eventsDB = await ZwiftEvent.find(
    {
      organizerId,
      $or: [{ seriesId: null }, { seriesId: { $exists: false } }],
      eventStart: { $gte: twoMonthsAgoISO },
    },
    { name: true, eventStart: true }
  ).lean<TEventsForSeriesResponseDB[]>();

  // Сортировка, сначала те Эвенты, которые стартуют позже.
  eventsDB.sort((a, b) => {
    return new Date(b.eventStart).getTime() - new Date(a.eventStart).getTime();
  });

  return {
    data: eventsForSeriesDto(eventsDB),
    message: 'Эвента организатора для добавления в Серии заездов.',
  };
}
