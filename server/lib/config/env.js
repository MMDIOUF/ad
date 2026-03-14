import dotenv from "dotenv";
import path from "path";

let loaded = false;
let cachedEnv = null;

export function loadEnv() {
  if (loaded && cachedEnv) return cachedEnv;

  // Charger .env depuis la racine OU depuis /etc/secrets/ (Render Secret Files)
  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
  dotenv.config({ path: '/etc/secrets/.env' });

  cachedEnv = {
    PORT: process.env.PORT || 10000,
    NODE_ENV: process.env.NODE_ENV || 'development',
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET || 'dev-secret-change-me',
    ACCESS_TOKEN_TTL: process.env.ACCESS_TOKEN_TTL || '8h',
    CORS_ORIGIN: process.env.CORS_ORIGIN || 'https://adminta.vercel.app',
    AUTO_ONBOARDING: process.env.AUTO_ONBOARDING === 'true',
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: parseInt(process.env.SMTP_PORT || '587'),
    SMTP_SECURE: process.env.SMTP_SECURE === 'true',
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    SMTP_FROM: process.env.SMTP_FROM,
    SESSION_SECRET: process.env.SESSION_SECRET || 'dev-session-secret-change-me',
  };

  loaded = true;
  return cachedEnv;
}

