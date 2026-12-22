import app from './src/app';
import { connectDatabase } from './src/config/database';
import { startOrderCleanup } from './src/services/orderCleanup';

const PORT = process.env.PORT || 5000;

function validateEnvironment(): void {
  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret || jwtSecret.length < 32 || /replace-with|placeholder/i.test(jwtSecret)) {
    throw new Error(
      'JWT_SECRET must be set to a long random value (32+ characters) before starting the API.'
    );
  }

  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (!adminPassword) {
    console.warn('ADMIN_PASSWORD is not set. The default admin will not be created on a fresh database.');
  } else if (adminPassword.length < 12) {
    console.warn('ADMIN_PASSWORD is short. Change it in backend/.env before exposing the admin panel publicly.');
  }
}

async function bootstrap() {
  validateEnvironment();
  await connectDatabase();
  startOrderCleanup();

  app.listen(PORT, () => {
    console.log(`🌿 JEEVAN SHAILI Ayurvedic E-Commerce Server is running on port ${PORT}`);
    console.log(`📍 Origin: Banda, Uttar Pradesh, India`);
    console.log(`🚀 Ready for orders, payments & admin management`);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal startup error: MongoDB connection is required before starting the API.', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
