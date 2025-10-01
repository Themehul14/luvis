import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

import authRoutes from './routes/auth';
import profileRoutes from './routes/profile';
import matchRoutes from './routes/match';
import chatRoutes from './routes/chat';
import adminRoutes from './routes/admin';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { logger } from './utils/logger';

export interface AppWithSockets {
  app: express.Express;
  server: ReturnType<typeof createServer>;
  io: SocketIOServer;
}

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: 'Too many requests. Please wait a bit.',
});

export const createApp = (): AppWithSockets => {
  const app = express();
  const server = createServer(app);
  const io = new SocketIOServer(server, {
    cors: {
      origin: process.env.CLIENT_URL || '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  app.set('io', io);

  io.on('connection', (socket) => {
    logger.info(`Socket connected ${socket.id}`);
    socket.on('join_match', (matchId: string) => {
      socket.join(`match:${matchId}`);
    });
    socket.on('disconnect', () => {
      logger.info(`Socket disconnected ${socket.id}`);
    });
  });

  app.use(helmet());
  app.use(compression());
  app.use(limiter);
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }));
  app.use(morgan('combined'));

  app.get('/health', async (_req, res) => {
    res.json({
      ok: true,
      db: Boolean(process.env.DATABASE_URL),
      supabase: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
      sui: Boolean(process.env.SUI_RPC),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/match', matchRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, server, io };
};
