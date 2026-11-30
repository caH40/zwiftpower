import { Schema, model } from 'mongoose';

// types
import { LogsErrorSchema } from '../types/model.interface.js';

const logsErrorSchema = new Schema<LogsErrorSchema>({
  timestamp: Number,
  type: String,
  message: String,
  responseData: String,
  stack: String,
  config: { type: Object, default: null },

  // Контекст ошибки.
  requestData: String,
  errorCode: String,
  cause: String,
  errorsDetails: String,

  // Контекст HTTP-запроса.
  requestId: String,
  source: String,
  method: String,
  url: String,
  route: String,
  params: String,
  query: String,
  body: String,
  userId: String,
  ip: String,
  userAgent: String,
  contentType: String,
  statusCode: Number,
  durationMs: Number,
});

// Индексы для поиска ошибок по запросу и пользователю.
logsErrorSchema.index({ requestId: 1 });
logsErrorSchema.index({ timestamp: -1 });
logsErrorSchema.index({ url: 1 });

export const LogsError = model('LogsError', logsErrorSchema);
