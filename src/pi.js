/**
 * pi.js — Pi Network integration for Pi Restaurant Manager (Pi Next 2026).
 *
 * Uses the Pi Client SDK (window.Pi, loaded from https://sdk.minepi.com/pi-sdk.js).
 * Docs:
 * - Pi Docs "Build an App": https://developers.minepi.com/docs/build-first-app/BuildAnApp
 * - Payments: https://developers.minepi.com/docs/accept-payment/Payments
 * - Client SDK reference: https://developers.minepi.com/docs/api-reference/SdkReference
 *
 * RULES (from the docs — do not work around them):
 * - Pi.init() must run before any other SDK call.
 * - Pi auth + payments only work inside Pi Browser. Outside Pi Browser the
 *   app keeps working in full (free tier); Pi features show a hint instead.
 * - The `user` object from Pi.authenticate() is presentation-only. The
 *   backend is the source of truth: /api/verify checks the access token
 *   against the Platform API (/v2/me). Never trust the client-side user.
 * - Payments need a backend: frontend calls Pi.createPayment, then the
 *   backend approves (POST /v2/payments/{id}/approve) and completes
 *   (POST /v2/payments/{id}/complete) with the Server API Key.
 *   The Server API Key NEVER goes in client-side code (see api/).
 *
 * PREMIUM (placeholder pricing — confirm before submission):
 * - Free: 1 week-plan generation per session (the app as it ships today).
 * - Premium (Pi payment): unlimited week plans + unlimited replies/tweaks.
 * - PREMIUM_PRICE_PI is deliberately a constant at the top — decide the
 *   real price with the Boss before the final submission.
 */

export const PREMIUM_PRICE_PI = 1; // TODO(Boss): confirm premium price before submission
export const PREMIUM_MEMO = "Unlock Premium — unlimited weeks";

const PREMIUM_KEY = "pi-restaurant-manager:premium";

/** True when the page runs inside Pi Browser (Pi SDK present). */
export function isPiBrowser() {
  return typeof window !== "undefined" && !!window.Pi;
}

/** Initialise the Pi SDK. Safe to call anywhere; no-ops outside Pi Browser. */
export async function initPi() {
  if (!isPiBrowser()) return false;
  try {
    await window.Pi.init({ version: "2.0", sandbox: false });
    return true;
  } catch (err) {
    console.warn("[pi] Pi.init failed:", err);
    return false;
  }
}

/**
 * Sign the Pioneer in with Pi. Requests `username` + `payments` scopes so
 * the same session can pay later. Returns { accessToken, user } or null.
 * On incomplete payment found, forwards it to the backend for completion.
 */
export async function signInWithPi() {
  if (!isPiBrowser()) return null;
  const auth = await window.Pi.authenticate(
    ["username", "payments"],
    onIncompletePayment
  );
  // Verify server-side: the backend calls /v2/me with this token.
  const res = await fetch("/api/verify", {
    method: "POST",
    headers: { Authorization: `Bearer ${auth.accessToken}` },
  });
  if (!res.ok) throw new Error("Server could not verify this Pi account.");
  const verified = await res.json();
  return { accessToken: auth.accessToken, user: verified.user };
}

/** Premium state is only ever SET after the backend confirms a payment. */
export function isPremium() {
  try {
    return localStorage.getItem(PREMIUM_KEY) === "paid";
  } catch {
    return false;
  }
}

function setPremiumPaid() {
  try {
    localStorage.setItem(PREMIUM_KEY, "paid");
  } catch {
    /* storage unavailable — premium still verified server-side per session */
  }
}

/**
 * Start a Pi payment for Premium. `accessToken` comes from signInWithPi().
 * Flow: createPayment -> backend approve -> user signs on-chain ->
 * backend complete -> premium unlocked. Returns a promise that resolves
 * when the payment completes, rejects on cancel/error.
 */
export function unlockPremiumWithPi(accessToken) {
  return new Promise((resolve, reject) => {
    if (!isPiBrowser()) {
      reject(new Error("Pi payments need Pi Browser."));
      return;
    }
    window.Pi.createPayment(
      {
        amount: PREMIUM_PRICE_PI,
        memo: PREMIUM_MEMO,
        metadata: { feature: "premium" },
      },
      {
        onReadyForServerApproval: async (paymentId) => {
          await fetch("/api/payments/approve", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ paymentId }),
          });
        },
        onReadyForServerCompletion: async (paymentId, txid) => {
          const res = await fetch("/api/payments/complete", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ paymentId, txid }),
          });
          if (!res.ok) throw new Error("Payment completion failed.");
          setPremiumPaid();
          resolve({ paymentId, txid });
        },
        onCancel: (paymentId) => reject(new Error(`Payment cancelled (${paymentId}).`)),
        onError: (error) => reject(error),
      }
    );
  });
}

/** Called by Pi.authenticate when a previous payment never completed. */
async function onIncompletePayment(payment) {
  // No access token exists yet at this point (it fires during authenticate),
  // so the backend completes it by payment identifier alone.
  try {
    await fetch("/api/payments/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId: payment.identifier }),
    });
  } catch (err) {
    console.warn("[pi] Could not complete interrupted payment:", err);
  }
}
