/**
 * Фильтрация документов по поисковой строке: одновременный поиск по нескольким полям
 * без учета регистра. Значения полей приводятся к строке, поэтому поиск работает
 * и по числовым полям (например, по zwiftId).
 *
 * Отличие от `filterLogsErrors` (service/logs_service/filter-errors.ts): тот проверяет
 * фиксированный набор полей лога, а здесь поля передаются списком и подходят для любых
 * документов. Старая функция не менялась.
 *
 * @param documents массив документов
 * @param search поисковая строка (пробелы по краям отбрасываются)
 * @param fields поля документа, по которым идёт поиск
 * @returns отфильтрованные документы (при пустой строке — исходный массив)
 */
export function filterBySearch<T extends object>(
  documents: T[],
  search: string | undefined,
  fields: (keyof T)[]
): T[] {
  const query = search?.trim().toLowerCase();

  if (!query) {
    return documents;
  }

  return documents.filter((document) =>
    fields.some((field) => {
      const value = document[field];

      if (value === null || value === undefined) {
        return false;
      }

      return String(value).toLowerCase().includes(query);
    })
  );
}
