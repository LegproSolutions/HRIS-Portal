import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import path from 'path';
import { errorHandler } from './middleware/error';
import { logger } from './config/logger';
import { successResponse } from './utils/response';
import { specs } from './config/swagger';
import mainRouter from './routes';

const app = express();

// Security Middlewares
app.use(helmet({
  crossOriginResourcePolicy: false, // Allow local images to render on frontend
}));
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`HTTP ${req.method} ${req.url}`);
  next();
});

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10000, // limit each IP to 10000 requests per windowMs in dev mode
  message: 'Too many requests from this IP, please try again after 15 minutes',
});
app.use('/api', limiter);

// Swagger Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

// Root route
app.get('/', (req, res) => {
  return successResponse(res, {
    service: 'LEGPRO HRIS Backend API',
    health: '/health',
    docs: '/api-docs',
    api: '/api',
  }, 'Backend API is running');
});

// Health Check
app.get('/health', (req, res) => {
  return successResponse(res, { status: 'UP', timestamp: new Date() }, 'Server is healthy');
});

// Main router
app.use('/api', mainRouter);

// Global Error Handler
app.use(errorHandler);

export default app;
