import dotenv from "dotenv";
import path from "path";

let loaded = false;
let cachedEnv = null;

export function loadEnv() {
  if (loaded && cachedEnv) return cachedEnv;

  // Charger .env depuis la racine OU depuis /etc/secrets/ (Render Secret Files)
  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
  dotenv.config({ path: '/etc/secrets/.env' });

  const nodeEnv = process.env.NODE_ENV || 'development';
  const jwtSecret = process.env.JWT_SECRET || 'dev-secret-change-me';
  const sessionSecret = process.env.SESSION_SECRET || 'dev-session-secret-change-me';

  if (nodeEnv === 'production') {
    if (!process.env.JWT_SECRET || jwtSecret.includes('change-me')) {
      console.warn('[env] JWT_SECRET manquant ou valeur de développement — corrigez avant mise en production.');
    }
    if (!process.env.SESSION_SECRET || sessionSecret.includes('change-me')) {
      console.warn('[env] SESSION_SECRET manquant ou valeur de développement — corrigez avant mise en production.');
    }
    if (!process.env.DATABASE_URL) {
      console.warn('[env] DATABASE_URL non défini — la base ne sera pas accessible.');
    }
  }

  cachedEnv = {
    PORT: process.env.PORT || 10000,
    NODE_ENV: nodeEnv,
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: jwtSecret,
    ACCESS_TOKEN_TTL: process.env.ACCESS_TOKEN_TTL || '8h',
    CORS_ORIGIN: process.env.CORS_ORIGIN || 'https://adminta.vercel.app',
    AUTO_ONBOARDING: process.env.AUTO_ONBOARDING === 'true',
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: parseInt(process.env.SMTP_PORT || '587'),
    SMTP_SECURE: process.env.SMTP_SECURE === 'true',
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    SMTP_FROM: process.env.SMTP_FROM,
    SESSION_SECRET: sessionSecret,
  };

  loaded = true;
  return cachedEnv;
}

