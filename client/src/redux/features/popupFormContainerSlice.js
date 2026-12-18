import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isVisible: false,
  formType: null, // 'setCategory', 'setPenalty', 'setDisqualification'
  formProps: {}, // Дополнительные данные для формы.
  isCloseBlocked: false, // Закрытие попапа требует подтверждения (несохранённые изменения).
};

/**
 * Редуктор управления попап окном с формами.
 */
const popupFormContainerSlice = createSlice({
  name: 'popupFormNew',
  initialState,
  reducers: {
    openPopupFormContainer(state, action) {
      state.isVisible = true;
      state.formType = action.payload.formType;
      state.formProps = action.payload.formProps || {};
      state.isCloseBlocked = false;
    },
    closePopupFormContainer(state) {
      state.isVisible = false;
      state.formType = null;
      state.formProps = {};
      state.isCloseBlocked = false;
    },
    setPopupFormCloseGuard(state, action) {
      state.isCloseBlocked = action.payload;
    },
  },
});

export const { openPopupFormContainer, closePopupFormContainer, setPopupFormCloseGuard } =
  popupFormContainerSlice.actions;
export default popupFormContainerSlice.reducer;
