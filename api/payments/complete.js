/**
 * api/payments/complete.js — Vercel serverless function.
 * Step 2 of the Pi payment handshake: complete a payment after the user
 * signs the transaction on-chain (txid from onReadyForServerCompletion).
 * Only after this succeeds does the frontend unlock Premium.
 * Also used for interrupted payments found during Pi.authenticate().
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
  const { paymentId, txid } = req.body || {};
  if (!paymentId) {
    res.status(400).json({ error: "Missing paymentId." });
    return;
  }
  const complete = await fetch(
    `${PI_API_BASE}/payments/${paymentId}/complete`,
    {
      method: "POST",
      headers: {
        Authorization: `Key ${process.env.PI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ txid }),
    }
  );
  if (!complete.ok) {
    const detail = await complete.text().catch(() => "");
    res.status(502).json({ error: "Pi completion failed.", detail });
    return;
  }
  // TODO: record the completed payment (paymentId, txid, user) in your
  // own store here so Premium survives across devices, not just
  // localStorage on one browser.
  res.status(200).json({ ok: true });
}
