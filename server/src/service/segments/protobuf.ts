/**
 * Минимальный разбор protobuf-lite (без сторонних библиотек).
 * Используется для декодирования ответа Zwift `SegmentResults`.
 */

export type TProtoField = {
  field: number;
  wire: number;
  varint?: bigint;
  bytes?: Buffer;
};

/**
 * Чтение varint из буфера.
 *
 * @param {Buffer} buffer - Буфер.
 * @param {number} position - Начальная позиция.
 * @returns {{ value: bigint; position: number }} Значение и новая позиция.
 */
function readVarint(buffer: Buffer, position: number): { value: bigint; position: number } {
  let value = 0n;
  let shift = 0n;
  let index = position;

  while (index < buffer.length) {
    const byte = buffer[index];
    value |= BigInt(byte & 0x7f) << shift;
    index += 1;

    if ((byte & 0x80) === 0) {
      return { value, position: index };
    }

    shift += 7n;

    if (shift > 70n) {
      throw new Error('Некорректный varint в protobuf-сообщении');
    }
  }

  throw new Error('Неожиданный конец protobuf-сообщения');
}

/**
 * Разбор полей protobuf-сообщения (varint и length-delimited).
 *
 * @param {Buffer} buffer - Буфер сообщения.
 * @returns {TProtoField[]} Поля сообщения.
 */
export function parseProtoFields(buffer: Buffer): TProtoField[] {
  const fields: TProtoField[] = [];
  let position = 0;

  while (position < buffer.length) {
    const key = readVarint(buffer, position);
    position = key.position;

    const field = Number(key.value >> 3n);
    const wire = Number(key.value & 7n);

    if (wire === 0) {
      const value = readVarint(buffer, position);
      position = value.position;

      fields.push({ field, wire, varint: value.value });
      continue;
    }

    if (wire === 2) {
      const length = readVarint(buffer, position);
      position = length.position;

      const end = position + Number(length.value);
      if (end > buffer.length) {
        throw new Error('Некорректная длина поля protobuf-сообщения');
      }

      fields.push({ field, wire, bytes: buffer.subarray(position, end) });
      position = end;
      continue;
    }

    if (wire === 5) {
      position += 4;
      continue;
    }

    if (wire === 1) {
      position += 8;
      continue;
    }

    throw new Error(`Неподдерживаемый тип поля protobuf: ${wire}`);
  }

  return fields;
}

/**
 * Поиск первого поля с указанным номером.
 *
 * @param {TProtoField[]} fields - Поля сообщения.
 * @param {number} fieldNumber - Номер поля.
 * @returns {TProtoField | undefined} Найденное поле.
 */
export function getProtoField(
  fields: TProtoField[],
  fieldNumber: number
): TProtoField | undefined {
  return fields.find((field) => field.field === fieldNumber);
}

/**
 * Значение varint-поля как число (если помещается в Number).
 *
 * @param {TProtoField[]} fields - Поля сообщения.
 * @param {number} fieldNumber - Номер поля.
 * @returns {number | null} Значение или null.
 */
export function getProtoNumber(fields: TProtoField[], fieldNumber: number): number | null {
  const field = getProtoField(fields, fieldNumber);

  if (!field?.varint) {
    return null;
  }

  return Number(field.varint);
}

/**
 * Значение length-delimited поля как UTF-8 строка.
 *
 * @param {TProtoField[]} fields - Поля сообщения.
 * @param {number} fieldNumber - Номер поля.
 * @returns {string | null} Значение или null.
 */
export function getProtoString(fields: TProtoField[], fieldNumber: number): string | null {
  const field = getProtoField(fields, fieldNumber);

  if (!field?.bytes) {
    return null;
  }

  const value = field.bytes.toString('utf8');

  return value.length ? value : null;
}
