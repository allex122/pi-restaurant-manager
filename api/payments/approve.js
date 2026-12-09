/**
 * api/payments/approve.js — Vercel serverless function.
 * Step 1 of the Pi payment handshake: approve a payment with Pi servers.
 * Called by the frontend from Pi.createPayment's onReadyForServerApproval.
 *
 * Env: PI_API_KEY (Server API Key from the Developer Web Console).
 * NEVER expose this key in client-side code.
 */
const PI_API_BASE = "https://api.minepi.com/v2";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }
  const { paymentId } = req.body || {};
  if (!paymentId) {
    res.status(400).json({ error: "Missing paymentId." });
    return;
  }
  // TODO: check your own records here that this paymentId is for the
  // Premium product at the expected price before approving.
  const approve = await fetch(`${PI_API_BASE}/payments/${paymentId}/approve`, {
    method: "POST",
    headers: { Authorization: `Key ${process.env.PI_API_KEY}` },
  });
  if (!approve.ok) {
    const detail = await approve.text().catch(() => "");
    res.status(502).json({ error: "Pi approval failed.", detail });
    return;
  }
  res.status(200).json({ ok: true });
}
