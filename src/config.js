/**
 * config.js — Firebase configuration for AI Restaurant Manager.
 *
 * LIVE CONFIG (2026-11-22): project "AI Restaurant Manager"
 * (ai-restaurant-manager-1f470), free Spark plan, AI Logic / Gemini
 * Developer API enabled, Analytics OFF, no billing. Boss created the
 * project himself in the Firebase console under p.sprovash@gmail.com.
 *
 * The apiKey below is a PUBLIC client identifier for a Firebase web app:
 * it ships in the public repo per the hackathon rules. That is expected
 * for Firebase web configs, NOT a leaked secret. The project is protected
 * by Firebase App Check, wired in src/ai.js (debug provider for local
 * dev — token in the gitignored `appcheck-debug-token.local.js`, never
 * in the repo; reCAPTCHA Enterprise still to be wired for production).
 * Never add any other credential here (no service-account keys, no
 * App Check debug tokens — those stay out of the repo).
 *
 * DEMO MODE is off while this config is real: the app calls Firebase
 * AI Logic. If the config is ever replaced with placeholders again,
 * DEMO MODE switches back on automatically (src/mock.js output, clearly
 * labelled "DEMO MODE" in the UI).
 */

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBDYeRRcux8V97zqIEWACXYEnl-zGdgOq4",
  authDomain: "ai-restaurant-manager-1f470.firebaseapp.com",
  projectId: "ai-restaurant-manager-1f470",
  storageBucket: "ai-restaurant-manager-1f470.firebasestorage.app",
  messagingSenderId: "386748112406",
  appId: "1:386748112406:web:5fe847759e6939157c1f37",
};

/** True while the config above still holds placeholder values. */
export const DEMO_MODE =
  !FIREBASE_CONFIG.apiKey ||
  FIREBASE_CONFIG.apiKey.startsWith("PASTE_");

/**
 * Which Gemini API provider the Firebase AI Logic SDK uses for the
 * cloud fallback. GoogleAIBackend = Gemini Developer API.
 * (The hackathon quota account is a Gemini Developer API setup.)
 */
export const AI_BACKEND = "google-ai";

/**
 * reCAPTCHA Enterprise site key for PRODUCTION App Check.
 *
 * A site key is a PUBLIC identifier (safe to ship in the repo, like the
 * Firebase apiKey above) — it is not a secret. Get it from the Firebase
 * console → Build → App Check → reCAPTCHA Enterprise (create a key for
 * project ai-restaurant-manager-1f470), then paste it here and rebuild.
 * Until a real key is pasted, production builds keep the fail-loud stub
 * in src/ai.js and live calls from the hosted demo will fail with an
 * App Check 401 instead of silently running unprotected.
 *
 * Local dev never uses this key: dev builds use the debug provider
 * (token in the gitignored appcheck-debug-token.local.js).
 */
export const RECAPTCHA_ENTERPRISE_SITE_KEY = "6Ld5VjYuAAAAABLqacrCsDvBwgnVMPr8BnYFmIv1";
