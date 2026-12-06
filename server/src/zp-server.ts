import cors from 'cors';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import path from 'path';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import WebSocket, { WebSocketServer } from 'ws';
import { createServer } from 'http';

import { mongodb, serverFront, serverPort } from './config/environment.js';
import { routerAuth } from './routes/authentication.js';
import { router } from './routes/routes.js';
import { routerZwift } from './routes/zwift.js';
import { routerRace } from './routes/race.js';
import { routerInformation } from './routes/information.js';
import { routerProfile } from './routes/profile.js';
import { handleAndLogError } from './errors/error.js';
import { statisticsRouter } from './routes/statistics.js';
import { routerAdmin } from './routes/admin.js';
import { routerOrganizer } from './routes/organizer.js';
import { setMetaTags } from './meta_tags/meta-tags.js';

// cache
import { getCache } from './middleware/cache.js';
import { createSitemap } from './service/sitemap/generate-sitemap.js';
import { routerOrganizerPublic } from './routes/organizer-public.js';
import { routerSeries } from './routes/series.js';
import { notificationsRouter } from './routes/notifications.js';
import { teamRouter } from './routes/team.js';
import { teamMemberRouter } from './routes/team-member.js';
import { markdownDocumentsRouter } from './routes/documents.js';
import { serviceMessageRouter } from './routes/service-message.js';
import { setupWebSocketWithAuth } from './ws-server.js';
import { pollRouter } from './routes/poll.js';
import { assetsRouter } from './routes/assets.js';
import { prizeRouter } from './routes/prize.js';
import { segmentsRouter } from './routes/segments.js';
import { routerSettings } from './routes/settings.js';
import { requestContextMiddleware } from './middleware/request-context.js';
import { repairPowerCurves } from './service/updates/power-curve.js';

const __dirname = path.resolve();
const PORT = serverPort || 5000;

await mongoose
  .set('strictQuery', true) //в базе будут только данные которые есть в схеме
  .connect(mongodb)
  .then(() => console.log('Connected to Mongo..')) // eslint-disable-line
  .catch((error) => handleAndLogError(error));

const app = express();

// сжатие текста
const minSizeForCompression = 10000;
app.use(compression({ level: 6, threshold: minSizeForCompression }));

app.use(
  cors({
    credentials: true,
    origin: serverFront,
  })
);
app.use(express.json());
app.use(cookieParser());
// Идентификатор запроса и контекст для логов ошибок.
app.use(requestContextMiddleware);
app.use('/api', router);
app.use('/api/zwift', routerZwift);
app.use('/api/race', routerRace);
app.use('/api/auth', routerAuth);
app.use('/api/race/profile', routerProfile);
app.use('/api/statistics', getCache, statisticsRouter);
app.use('/api/information', routerInformation);
app.use('/api/admin', routerAdmin);
app.use('/api/organizer', routerOrganizer);
app.use('/api/organizers', routerOrganizerPublic);
app.use('/api/series', routerSeries);
app.use('/api/notifications', notificationsRouter);
app.use('/api/teams', teamRouter);
app.use('/api/team-members', teamMemberRouter);
app.use('/api/md-documents', markdownDocumentsRouter);
app.use('/api/service-messages', serviceMessageRouter);
app.use('/api/poll', pollRouter);
app.use('/api/assets', assetsRouter);
app.use('/api/prizes', prizeRouter);
app.use('/api/segments', segmentsRouter);
app.use('/api/settings', routerSettings);

// Каталог собранного клиента — тот же, что используется ниже.
const clientBuildDir = path.resolve(__dirname, '..', '..', 'client', 'build');
console.log('express.static путь:', clientBuildDir); // eslint-disable-line no-console

// Хешированные ассеты: долгий кэш и честный 404 вместо index.html.
app.use(
  '/assets',
  express.static(path.join(clientBuildDir, 'assets'), {
    immutable: true,
    maxAge: '1y',
    fallthrough: false,
  })
);

// Остальная статика: картинки, иконки, favicon.
app.use(express.static(clientBuildDir, { index: false, maxAge: '7d' }));

app.get('*', async (req, res, next) => {
  try {
    const htmlContent = await setMetaTags(req.originalUrl);

    res.set('Cache-Control', 'no-cache, must-revalidate');
    res.send(htmlContent);
  } catch (error) {
    next(error);
  }
});

// Общий обработчик необработанных ошибок express: логирование с контекстом запроса.
app.use((error: unknown, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    return next(error);
  }

  handleAndLogError(error, { source: 'express', statusCode: 500 });

  return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
});

export const wsConnections: Map<string, Set<WebSocket>> = new Map();

// запуск сервера на express
const start = async () => {
  try {
    // Создаем HTTP сервер из Express app
    const server = createServer(app);

    // Создаем WebSocket сервер на том же HTTP сервере
    const wss = new WebSocketServer({
      server,
    });

    setupWebSocketWithAuth(wss, wsConnections);

    // Запускаем ОДИН сервер для HTTP и WebSocket
    // eslint-disable-next-line no-console
    server.listen(PORT, () => console.log(`Server started on PORT=${PORT} (HTTP + WebSocket)`));
    // Первоначальная инициализация, чтобы сразу был после build.
    await createSitemap();

    // Исправление кривых мощности, в которых удельная мощность сохранена как Infinity.
    await repairPowerCurves();
  } catch (error) {
    handleAndLogError(error);
  }
};
start();
