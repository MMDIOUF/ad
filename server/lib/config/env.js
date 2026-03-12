import dotenv from "dotenv";

let loaded = false;
let cachedEnv = null;

export function loadEnv() {
  if (loaded && cachedEnv) return cachedEnv;

  dotenv.config();

  const {
    NODE_ENV = "development",
    PORT,
    BACKEND_PORT,
    DATABASE_URL,
    SESSION_SECRET,
    CORS_ORIGIN,
  } = process.env;

  const port =
    Number(BACKEND_PORT || PORT || 3007) || 3007;

  if (!DATABASE_URL) {
    // eslint-disable-next-line no-console
    console.warn(
      "[env] DATABASE_URL is not defined. The backend will start but DB operations will fail until it is set."
    );
  }

  if (!SESSION_SECRET) {
    // eslint-disable-next-line no-console
    console.warn(
      "[env] SESSION_SECRET is not defined. Falling back to a weak default for development only."
    );
  }

  cachedEnv = {
    NODE_ENV,
    PORT: port,
    DATABASE_URL: DATABASE_URL || "",
    SESSION_SECRET: SESSION_SECRET || "dev-secret-change-me",
    CORS_ORIGIN: CORS_ORIGIN || "http://localhost:3000",
  };

  loaded = true;
  return cachedEnv;
}

