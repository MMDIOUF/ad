import { pool } from "./db/pool.js";

/**
 * Logs a successful login event to the connection_journal.
 * @param {Object} params
 * @param {string|number} params.userId
 * @param {string} params.fullName
 * @param {string} params.role
 * @param {string} params.loginType - 'password', 'qr', or 'face'
 * @param {Object} params.req - Express request object for IP and User Agent
 */
export async function logConnection({ userId, fullName, role, loginType, req }) {
  try {
    const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
    const userAgent = req.headers["user-agent"] || "";

    await pool.query(
      `
        INSERT INTO connection_journal (user_id, full_name, role, login_type, ip_address, user_agent)
        VALUES ($1, $2, $3, $4, $5, $6)
      `,
      [String(userId), fullName, role, loginType, String(ip).substring(0, 50), userAgent]
    );
  } catch (error) {
    console.error("[authLogger] Failed to log connection:", error);
  }
}
