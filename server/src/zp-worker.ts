import mongoose from 'mongoose';

import { mongodb } from './config/environment.js';
import { handleAndLogError } from './errors/error.js';
import { startWorker } from './service/jobs/worker.js';

// Проверка наличия переменной окружения для подключения к БД.
if (!mongodb) {
  throw new Error('Не задана переменная окружения для подключения к БД!');
}

// Запуск подключения к БД.
await mongoose
  .set('strictQuery', true)
  .connect(mongodb)
  .then(() => console.log('zp-worker: Connected to Mongo..')) // eslint-disable-line no-console
  .catch((error) => handleAndLogError(error));

// Запуск обработки очереди тяжёлых задач обновления.
await startWorker().catch((error) => handleAndLogError(error));
