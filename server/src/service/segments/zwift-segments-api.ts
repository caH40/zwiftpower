import axios from 'axios';

import { zwiftAPI } from '../../config/environment.js';
import { getAccessToken } from '../zwift/token.js';

import { getProtoNumber, getProtoString, parseProtoFields } from './protobuf.js';

// types
import {
  TGameInfo,
  TGameInfoSegment,
  TSegmentType,
  TZwiftSegmentResult,
} from '../../types/segments.types.js';

// Количество сегментов в одном запросе результатов.
const SEGMENT_IDS_CHUNK = 20;
// Время жизни кэша справочника игры.
const GAME_INFO_TTL_MS = 30 * 60 * 1000;

const apiUrl = zwiftAPI.replace(/\/+$/, '');

const headersJson = {
  Accept: 'application/json',
  'Zwift-Api-Version': '2.7',
  'Accept-Encoding': 'gzip',
};

const headersProto = {
  Accept: 'application/x-protobuf-lite',
  'Zwift-Api-Version': '2.6',
  'Accept-Encoding': 'gzip',
};

let gameInfoCache: { value: Promise<TGameInfo>; expiresAt: number } | null = null;

/**
 * Приведение id сегмента к signed int64 строке.
 * В справочнике игры id приходят как unsigned int64, а API результатов принимает signed int64.
 *
 * @param {string} value - Значение id из JSON в виде строки.
 * @returns {string} Значение int64 в виде строки.
 */
function toSignedString(value: string): string {
  try {
    return BigInt.asIntN(64, BigInt(value)).toString();
  } catch {
    return value;
  }
}

/**
 * Разбор JSON с сохранением точности больших целых чисел (int64).
 *
 * @param {string} text - Текст JSON.
 * @returns {Record<string, unknown>} Объект JSON.
 */
function parseJsonLossless(text: string): Record<string, unknown> {
  return JSON.parse(text.replace(/:\s*(-?\d{16,})/g, ': "$1"')) as Record<string, unknown>;
}

/**
 * Разбор ответа `GET /api/game_info` (JSON с сегментами Zwift).
 *
 * @param {string} text - Текст JSON-ответа.
 * @returns {TGameInfo} Справочник сегментов.
 */
export function parseGameInfo(text: string): TGameInfo {
  const json = parseJsonLossless(text);
  const segmentsRaw = Array.isArray(json.segments) ? json.segments : [];

  const segments: TGameInfoSegment[] = segmentsRaw
    .map((item) => {
      const segment = item as Record<string, unknown>;
      const onRoutes = Array.isArray(segment.onRoutes) ? segment.onRoutes : [];

      return {
        id: toSignedString(String(segment.id ?? '')),
        name: (segment.archFriendlyName as string) || null,
        world: segment.world != null ? Number(segment.world) : null,
        direction: (segment.direction as string) || null,
        onRoutes: onRoutes.map((routeId) => Number(routeId)).filter((id) => Number.isFinite(id)),
      };
    })
    .filter((segment) => segment.id && segment.id !== '0');

  return {
    segments,
    gameDictionaryUrl:
      typeof json.gameDictionaryUrl === 'string' ? json.gameDictionaryUrl : null,
  };
}

/**
 * Справочник игры Zwift (сегменты и их привязка к маршрутам).
 * Ответ кэшируется на 30 минут.
 *
 * @returns {Promise<TGameInfo>} Справочник сегментов.
 */
export async function getGameInfo(): Promise<TGameInfo> {
  if (gameInfoCache && gameInfoCache.expiresAt > Date.now()) {
    return gameInfoCache.value;
  }

  const value = (async (): Promise<TGameInfo> => {
    const token = await getAccessToken(true);

    const response = await axios({
      method: 'get',
      url: `${apiUrl}/game_info`,
      headers: { ...headersJson, Authorization: `Bearer ${token}` },
      responseType: 'text',
      transformResponse: [(data: string) => data],
    });

    return parseGameInfo(String(response.data));
  })();

  gameInfoCache = { value, expiresAt: Date.now() + GAME_INFO_TTL_MS };

  // Неудачный запрос не должен кэшироваться: следующий вызов повторит попытку.
  value.catch(() => {
    if (gameInfoCache?.value === value) {
      gameInfoCache = null;
    }
  });

  return value;
}

/** Детали сегмента из GameDictionary.xml. */
export type TSegmentDictionaryEntry = {
  distanceInKilometers: number | null;
  elevationGainInMeters: number | null;
  jerseyName: string | null;
  type: TSegmentType | null;
};

// Тег сегмента в GameDictionary.xml (все атрибуты в одной строке).
const SEGMENT_TAG_REGEX = /<SEGMENT\s+([^>]+?)\/?>/g;

/**
 * Значение атрибута XML-тега.
 *
 * @param {string} tag - Текст тега.
 * @param {string} name - Имя атрибута.
 * @returns {string | null} Значение или null.
 */
function getXmlAttribute(tag: string, name: string): string | null {
  const match = tag.match(new RegExp(`${name}="([^"]*)"`));

  return match ? match[1] : null;
}

/**
 * Тип сегмента по названию джерси/сегмента.
 *
 * @param {string | null} text - Название джерси или сегмента.
 * @returns {TSegmentType | null} Тип сегмента.
 */
function detectSegmentType(text: string | null): TSegmentType | null {
  if (!text) {
    return null;
  }

  const value = text.toLowerCase();

  if (value.includes('sprint')) {
    return 'sprint';
  }

  if (value.includes('kom') || value.includes('qom') || value.includes('climb') || value.includes('polka')) {
    return 'climb';
  }

  if (value.includes('lap')) {
    return 'lap';
  }

  return 'segment';
}

/**
 * Разбор GameDictionary.xml: детали сегментов по их signature (signed int64).
 *
 * @param {string} text - XML-ответ Zwift.
 * @returns {Map<string, TSegmentDictionaryEntry>} Детали сегментов по id.
 */
export function parseGameDictionary(text: string): Map<string, TSegmentDictionaryEntry> {
  const segments = new Map<string, TSegmentDictionaryEntry>();

  for (const match of text.matchAll(SEGMENT_TAG_REGEX)) {
    const tag = match[0];
    const signature = getXmlAttribute(tag, 'signature');

    if (!signature) {
      continue;
    }

    const distanceValue = parseFloat(getXmlAttribute(tag, 'archSegmentDistanceInKilometers') ?? '');
    const inclineValue = parseFloat(getXmlAttribute(tag, 'archSegmentTotalInclineInMeters') ?? '');
    const jerseyName = getXmlAttribute(tag, 'jerseyName');
    const jerseyIconPath = getXmlAttribute(tag, 'jerseyIconPath');
    const segmentName =
      getXmlAttribute(tag, 'archFriendlyNameR') ??
      getXmlAttribute(tag, 'archFriendlyName') ??
      getXmlAttribute(tag, 'name');

    const typeText = [jerseyName, segmentName, jerseyIconPath].filter(Boolean).join(' ');

    segments.set(signature, {
      distanceInKilometers: Number.isFinite(distanceValue) ? distanceValue : null,
      elevationGainInMeters: Number.isFinite(inclineValue) ? inclineValue : null,
      jerseyName,
      type: detectSegmentType(typeText),
    });
  }

  return segments;
}

/**
 * Детали сегментов из GameDictionary.xml (ссылка есть в ответе game_info).
 *
 * @param {string} url - Ссылка на GameDictionary.xml.
 * @returns {Promise<Map<string, TSegmentDictionaryEntry>>} Детали сегментов по id.
 */
export async function getGameDictionary(
  url: string
): Promise<Map<string, TSegmentDictionaryEntry>> {
  const response = await axios({
    method: 'get',
    url,
    responseType: 'text',
    transformResponse: [(data: string) => data],
  });

  return parseGameDictionary(String(response.data));
}

/**
 * Декодирование protobuf-ответа `SegmentResults` в массив результатов.
 *
 * Соответствие полей получено из фактических ответов Zwift:
 * 1 — activityId (uint64), 2 — athleteId, 5 — segmentId, 7 — firstName,
 * 8 — lastName, 9 — ts (серверное время, мс), 11 — elapsed (мс),
 * 13 — weight (граммы), 15 — avgPower.
 *
 * @param {Buffer} buffer - Тело ответа Zwift (protobuf-lite).
 * @returns {TZwiftSegmentResult[]} Результаты прохождения сегментов.
 */
export function decodeSegmentResults(buffer: Buffer): TZwiftSegmentResult[] {
  const results: TZwiftSegmentResult[] = [];

  for (const field of parseProtoFields(buffer)) {
    if (field.field !== 4 || !field.bytes) {
      continue;
    }

    const inner = parseProtoFields(field.bytes);

    const athleteId = getProtoNumber(inner, 2);
    const segmentIdRaw = getProtoNumberRaw(inner, 5);
    const elapsedMs = getProtoNumber(inner, 11);

    if (athleteId == null || segmentIdRaw == null || elapsedMs == null) {
      continue;
    }

    results.push({
      activityId: getProtoNumberRaw(inner, 1),
      athleteId,
      segmentId: toSignedString(segmentIdRaw),
      firstName: getProtoString(inner, 7),
      lastName: getProtoString(inner, 8),
      ts: getProtoNumber(inner, 9) ?? 0,
      elapsedMs,
      avgPower: getProtoNumber(inner, 15),
      weightGrams: getProtoNumber(inner, 13),
    });
  }

  return results.sort((a, b) => a.ts - b.ts);
}

/**
 * Значение varint-поля в виде строки (для uint64 без потери точности).
 *
 * @param {import('./protobuf.js').TProtoField[]} fields - Поля сообщения.
 * @param {number} fieldNumber - Номер поля.
 * @returns {string | null} Значение или null.
 */
function getProtoNumberRaw(
  fields: import('./protobuf.js').TProtoField[],
  fieldNumber: number
): string | null {
  const field = fields.find((item) => item.field === fieldNumber && item.varint != null);

  return field?.varint != null ? field.varint.toString() : null;
}

/**
 * Формат даты для запросов Zwift: ISO-8601 без миллисекунд.
 *
 * @param {Date} date - Дата.
 * @returns {string} Строка вида 2026-01-31T12:00:00Z.
 */
function toZwiftDate(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Результаты прохождения сегментов из API Zwift (`GET /api/segment-results`).
 * Запрос выполняется по сегментам и окну времени, опционально по атлету.
 *
 * @param {Object} params - Параметры запроса.
 * @param {string[]} params.segmentIds - Id сегментов (uint64 строками).
 * @param {Date} params.from - Начало окна.
 * @param {Date} params.to - Конец окна.
 * @param {number} [params.athleteId] - Id атлета (фильтр).
 * @returns {Promise<TZwiftSegmentResult[]>} Результаты сегментов.
 */
export async function getSegmentResults({
  segmentIds,
  from,
  to,
  athleteId,
}: {
  segmentIds: string[];
  from: Date;
  to: Date;
  athleteId?: number;
}): Promise<TZwiftSegmentResult[]> {
  if (!segmentIds.length) {
    return [];
  }

  const token = await getAccessToken(true);
  const results: TZwiftSegmentResult[] = [];

  for (let index = 0; index < segmentIds.length; index += SEGMENT_IDS_CHUNK) {
    const chunk = segmentIds.slice(index, index + SEGMENT_IDS_CHUNK);

    const query = new URLSearchParams({ world_id: '1' });

    for (const segmentId of chunk) {
      query.append('segment_id', String(segmentId));
    }

    query.set('from', toZwiftDate(from));
    query.set('to', toZwiftDate(to));

    if (athleteId) {
      query.set('player_id', String(athleteId));
    }

    const response = await axios({
      method: 'get',
      url: `${apiUrl}/segment-results?${query.toString()}`,
      headers: { ...headersProto, Authorization: `Bearer ${token}` },
      responseType: 'arraybuffer',
    });

    const contentType = String(response.headers['content-type'] || '');
    const body = Buffer.from(response.data);

    if (!contentType.includes('protobuf')) {
      throw new Error(
        `Zwift вернул не protobuf-ответ (${contentType || 'без content-type'}): ${body
          .toString('utf8')
          .slice(0, 200)}`
      );
    }

    results.push(...decodeSegmentResults(body));
  }

  return results.sort((a, b) => a.ts - b.ts);
}



