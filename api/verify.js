/**
 * api/verify.js — Vercel serverless function.
 * Verifies a Pi access token server-side (Platform API GET /v2/me).
 * The frontend's `user` object is presentation-only and must never be
 * trusted; this endpoint is the source of truth.
 *
 * Env: PI_API_KEY is NOT needed here (user token auth), but the Platform
 * API base is https://api.minepi.com/v2.
 */
const PI_API_BASE = "https://api.minepi.com/v2";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }
  const auth = req.headers.authorization || "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!token) {
    res.status(401).json({ error: "Missing access token." });
    return;
  }
  const me = await fetch(`${PI_API_BASE}/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!me.ok) {
    res.status(401).json({ error: "Pi could not verify this account." });
    return;
  }
  const user = await me.json();
  res.status(200).json({ user });
}
