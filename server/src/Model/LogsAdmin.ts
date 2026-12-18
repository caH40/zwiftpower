import mongoose, { Schema, model } from 'mongoose';
import { LogsAdminSchema } from '../types/model.interface.js';

const logsAdminSchema = new Schema<LogsAdminSchema>({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  date: { type: Number },
  description: { type: String },
  role: { type: String },
  entityType: { type: String, enum: ['event', 'organizer', 'series'] },
  entity: {
    id: String,
    name: String,
  },
  details: { type: Schema.Types.Mixed },
  event: {
    id: Number,
    name: String,
    start: Number,
  },
});

export const LogsAdmin = model<LogsAdminSchema>('LogsAdmin', logsAdminSchema);
