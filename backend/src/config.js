import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 3000),
  databaseUrl: process.env.DATABASE_URL?.trim() || '',
  jwtSecret: process.env.JWT_SECRET || 'cuidame-dev-secret-change-me',
  cronSecret: process.env.CRON_SECRET || 'cuidame-cron-dev',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:8100,http://localhost:4200')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  fcmServerKey: process.env.FCM_SERVER_KEY?.trim() || '',
};
