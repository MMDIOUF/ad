import jwt from "jsonwebtoken";
import { loadEnv } from "../lib/config/env.js";

const env = loadEnv();

function parseBearerToken(authHeader) {
  if (!authHeader || typeof authHeader !== "string") return null;
  const [scheme, token] = authHeader.split(" ");
  if (!scheme || !token) return null;
  if (scheme.toLowerCase() !== "bearer") return null;
  return token;
}

export function requireAuth(req, res, next) {
  try {
    const token = parseBearerToken(req.headers.authorization);
    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const payload = jwt.verify(token, env.JWT_SECRET);
    req.auth = {
      userId: String(payload.userId),
      role: String(payload.role || ""),
      email: String(payload.email || ""),
    };
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

export function requireRoles(roles) {
  const allowed = new Set((roles || []).map((r) => String(r)));
  return (req, res, next) => {
    const role = String(req.auth?.role || "");
    if (!allowed.has(role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    return next();
  };
}
