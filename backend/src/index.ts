import dotenv from 'dotenv';
import { createApp } from './app';
import { initializeSupabase } from './config/supabase';
import { connectRedis } from './config/redis';
import { initializeSui } from './config/sui';
import { logger } from './utils/logger';

dotenv.config();

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

const bootstrap = async () => {
  await initializeSupabase();
  await connectRedis();
  await initializeSui();

  const { app, server } = createApp();

  server.listen(PORT, () => {
    logger.info(`🚀 LUVIS backend listening on ${PORT}`);
    logger.info(`📊 Health check http://localhost:${PORT}/health`);
  });

  return { app, server };
};

if (require.main === module) {
  bootstrap().catch((error) => {
    logger.error('Failed to start backend', error);
    process.exit(1);
  });
}

export { bootstrap };
