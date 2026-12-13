import { createSlice } from '@reduxjs/toolkit';

import { SIGNED_RIDERS_COLUMN_GROUPS } from '../../assets/signedRidersColumns';
import { getJSON, setJSON } from '../../utils/safeStorage';

const STORAGE_KEY = 'columnsSignedRidersVisibility';

/**
 * Начальные значения видимости: все настраиваемые столбцы включены.
 * Сохранённые значения накладываются на актуальный список групп, чтобы новые
 * столбцы появлялись даже при наличии старых настроек в localStorage.
 */
const createInitialValue = () => {
  const savedGroups = getJSON(STORAGE_KEY, []);

  return SIGNED_RIDERS_COLUMN_GROUPS.map((group) => ({
    ...group,
    columns: group.columns.map((column) => {
      const savedColumn = savedGroups
        ?.find((savedGroup) => savedGroup.id === group.id)
        ?.columns?.find((item) => item.key === column.key);

      return { ...column, isVisible: savedColumn?.isVisible ?? true };
    }),
  }));
};

const initialState = {
  value: createInitialValue(),
};

const columnsSignedRidersSlice = createSlice({
  name: 'columnsSignedRiders',
  initialState,
  reducers: {
    setSignedRidersColumnVisibility(state, action) {
      const { key, isVisible } = action.payload;

      state.value = state.value.map((group) => ({
        ...group,
        columns: group.columns.map((column) =>
          column.key === key ? { ...column, isVisible } : column
        ),
      }));

      setJSON(STORAGE_KEY, state.value);
    },
  },
});

export const { setSignedRidersColumnVisibility } = columnsSignedRidersSlice.actions;

export default columnsSignedRidersSlice.reducer;
