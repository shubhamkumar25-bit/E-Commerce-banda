import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

import authRoutes from './routes/auth';
import productRoutes from './routes/products';
import categoryRoutes from './routes/categories';
import orderRoutes from './routes/orders';
import cartRoutes from './routes/cart';
import paymentRoutes from './routes/payments';
import couponRoutes from './routes/coupons';
import blogRoutes from './routes/blogs';
import reviewRoutes from './routes/reviews';
import contactRoutes from './routes/contact';
import subscriberRoutes from './routes/subscribers';
import adminRoutes from './routes/admin/index';
import storeRoutes from './routes/store';
import leadershipRoutes from './routes/leadership';
import { errorHandler } from './middleware/errorHandler';
import { isDatabaseConnected } from './config/database';

const app = express();

// Security middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

const configuredOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

const allowedOrigins = new Set([
  ...configuredOrigins,
  'https://www.jeevanshailiayurveda.com',
  'https://jeevanshailiayurveda.com',
  ...(process.env.NODE_ENV === 'production'
    ? []
    : ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5174', 'http://127.0.0.1:5173'])
]);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    return callback(null, allowedOrigins.has(origin));
  },
  credentials: true
}));

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Static serving for local uploads directory
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Webhook raw body parser MUST be mounted before express.json()
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

const requireDatabase = (_req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!isDatabaseConnected()) {
    res.status(503).json({ success: false, message: 'Database is not connected. Configure MONGODB_URI and restart the API.' });
    return;
  }
  next();
};

// API Routes
app.use('/api/auth', requireDatabase, authRoutes);
app.use('/api/products', requireDatabase, productRoutes);
app.use('/api/categories', requireDatabase, categoryRoutes);
app.use('/api/orders', requireDatabase, orderRoutes);
app.use('/api/cart', requireDatabase, cartRoutes);
app.use('/api/payments', requireDatabase, paymentRoutes);
app.use('/api/coupons', requireDatabase, couponRoutes);
app.use('/api/blogs', requireDatabase, blogRoutes);
app.use('/api/reviews', requireDatabase, reviewRoutes);
app.use('/api/contact', requireDatabase, contactRoutes);
app.use('/api/subscribers', requireDatabase, subscriberRoutes);
app.use('/api/store', requireDatabase, storeRoutes);
app.use('/api/leadership', requireDatabase, leadershipRoutes);
app.use('/api/admin', requireDatabase, adminRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  const database = isDatabaseConnected();
  res.status(database ? 200 : 503).json({
    status: database ? 'OK' : 'DEGRADED',
    database: database ? 'connected' : 'disconnected',
    brand: 'Jeevan Shaili Ayurveda',
    product: 'Jeevan Shaili Ayurvedic Dant Manjan',
    location: 'Bangalipura, Banda, Uttar Pradesh - 210001, India',
    timestamp: new Date().toISOString()
  });
});

// Unknown API route
app.use('/api', (_req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found.' });
});

// Centralized error handler
app.use(errorHandler);

export default app;
