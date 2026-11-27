import mongoose, { Schema } from 'mongoose';

import { PRIZE_SOURCE_TYPES } from '../../assets/constants.js';

// types
import { TPrizeSource } from '../../types/prize.types.js';

export const PrizeSourceSchema = new Schema<TPrizeSource>(
  {
    type: { type: String, enum: PRIZE_SOURCE_TYPES, required: true }, // Вид источника участников.
    key: { type: String, required: true }, // Ключ источника для проверки уникальности розыгрыша.
    eventId: { type: Number, default: null }, // Zwift event id.
    seriesUrlSlug: { type: String, default: null }, // urlSlug серии заездов.
    stageOrder: { type: Number, default: null }, // Номер этапа серии.
    zwiftEventId: { type: mongoose.Schema.Types.ObjectId, ref: 'ZwiftEvent', default: null },
    seriesId: { type: mongoose.Schema.Types.ObjectId, ref: 'NSeries', default: null },
    name: { type: String, required: true }, // Фолбэк-подпись источника на случай его удаления.
    imageUrl: { type: String, default: null },
    seriesName: { type: String, default: null },
  },
  { _id: false }
);
