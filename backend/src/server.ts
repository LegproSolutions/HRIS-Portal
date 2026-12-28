import 'dotenv/config';
import app from './app';
import { logger } from './config/logger';

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  logger.info(`Server is running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  logger.info(`Swagger API Documentation is available at http://localhost:${PORT}/api-docs`);
});

process.on('SIGTERM', () => {
  logger.warn('SIGTERM signal received. Closing HTTP server.');
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });
});
