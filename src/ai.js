/**
 * ai.js — THE AI LAYER. This is the one place the app talks to AI.
 *
 * THE HYBRID SPLIT IS PER FEATURE — that is the whole point of this app.
 * Each feature is routed to the side of the hybrid that fits it, instead
 * of one blanket PREFER_ON_DEVICE for everything:
 *
 *   ┌─────────────────────────┬──────────────────────┬────────────────────────────┐
 *   │ Feature                 │ Mode                 │ Why this side            │
 *   ├─────────────────────────┼──────────────────────┼────────────────────────────┤
 *   │ Comment replies         │ ONLY_ON_DEVICE       │ Short, private text. A   │
 *   │ Quick caption tweak     │ ONLY_ON_DEVICE       │ customer comment / a     │
 *   │                         │ (Gemini Nano)        │ caption is personal and  │
 *   │                         │                      │ instant is better than   │
 *   │                         │                      │ clever. Nano is fast,    │
 *   │                         │                      │ free, and nothing leaves │
 *   │                         │                      │ the device.              │
 *   ├─────────────────────────┼──────────────────────┼────────────────────────────┤
 *   │ Week plan (dish name    │ PREFER_IN_CLOUD      │ 7 structured posts + a   │
 *   │ or food photo)          │ (cloud first,        │ daily special is long,   │
 *   │                         │ on-device fallback)  │ structured, multimodal   │
 *   │                         │                      │ work: reading a food     │
 *   │                         │                      │ photo and planning a     │
 *   │                         │                      │ whole week needs the     │
 *   │                         │                      │ bigger cloud model.      │
 *   └─────────────────────────┴──────────────────────┴────────────────────────────┘
 *
 * There are exactly two paths, and the UI shows per result which one ran:
 *
 *   LIVE path  — Firebase AI Logic, one model per feature (see above).
 *     initializeAppCheck() FIRST (debug provider, local dev — see the
 *     App Check note in this file's header), then
 *     getAI(firebaseApp, { backend: new GoogleAIBackend() })
 *     Week plan:  getGenerativeModel(ai, { mode: InferenceMode.PREFER_IN_CLOUD,
 *       inCloudParams: { generationConfig: { responseMimeType, responseSchema } },
 *       onDeviceParams: { promptOptions: { responseConstraint } } })
 *     Replies/tweak: getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE,
 *       onDeviceParams: { promptOptions: { responseConstraint } } })
 *     The response's `inferenceSource` is the SDK enum value "on_device" |
 *     "in_cloud" (lowercase) — it is normalised here to "ON_DEVICE" |
 *     "IN_CLOUD" before the UI sees it.
 *
 *   DEMO path  — src/mock.js template output, tagged source "DEMO".
 *     Used ONLY while config.js still holds placeholder credentials.
 *     The UI shows a "DEMO MODE — sample output, not AI-generated" badge.
 *
 * HONESTY RULE (do not weaken):
 * - If the LIVE call fails, the error is shown to the user. The app NEVER
 *   silently substitutes mock output for a failed live call.
 * - ONLY_ON_DEVICE features fail LOUDLY when Gemini Nano is unavailable
 *   (the SDK throws by design). That is intentional: a reply that was
 *   supposed to stay on-device must never silently go to the cloud.
 *   The error tells the user to use Chrome desktop v139+ with the
 *   Prompt API flag enabled.
 * - App Check errors are NOT Nano errors: a 401 / "App Check token is
 *   invalid" failure is reported as an App Check problem (missing or
 *   expired debug token), never blamed on missing Gemini Nano.
 *   See isAppCheckError() below.
 *
 * APP CHECK (local dev): ensureLive() initialises Firebase App Check
 * with the debug provider BEFORE any AI Logic call. The debug token
 * lives in `appcheck-debug-token.local.js` — a gitignored local file
 * served by the Vite dev server only (see vite.config.js). It is never
 * imported by the module graph, so it never lands in the bundle, and
 * never committed. Production must use reCAPTCHA Enterprise instead
 * (see README). The SDK exchanges the debug token for a real App Check
 * token and never calls the configured provider in debug mode, so the
 * CustomProvider below is a fail-loud stub: if the debug token is
 * missing, App Check errors clearly instead of silently passing.
 */

import { DEMO_MODE, FIREBASE_CONFIG, RECAPTCHA_ENTERPRISE_SITE_KEY } from "./config.js";
import { mockCaptionTweak, mockReplies, mockWeekPlan } from "./mock.js";
import {
  buildCaptionTweakPrompt,
  buildRepliesPrompt,
  buildWeekPlanPrompt,
} from "./prompts.js";

let live = null;
let appCheckInitialized = false;

/**
 * Initialise Firebase App Check with the debug provider (local dev only).
 * Must run before any AI Logic call. See the header comment for the
 * token rules: gitignored local file, never bundled, never committed.
 */
async function initAppCheck(firebaseApp) {
  if (appCheckInitialized) return;

  // 1. Token already set (browser console, test harness, or a previous call).
  // 2. Dev only: fetch it from the local-only file served by the dev server.
  //    In production (import.meta.env.DEV === false) this fetch never runs.
  if (
    typeof globalThis !== "undefined" &&
    !globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN &&
    typeof import.meta !== "undefined" &&
    import.meta.env?.DEV
  ) {
    try {
      const res = await fetch("/appcheck-debug-token.local.js");
      if (res.ok) {
        const text = await res.text();
        const m = text.match(
          /FIREBASE_APPCHECK_DEBUG_TOKEN\s*=\s*["']([^"']+)["']/
        );
        if (m?.[1]) globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN = m[1];
      }
    } catch {
      // No local debug token in this environment. App Check will fail
      // loudly in the stub provider below instead of silently passing.
    }
  }

  const { CustomProvider, ReCaptchaEnterpriseProvider, initializeAppCheck } =
    await import("firebase/app-check");

  // Provider choice:
  // - Production + real site key in src/config.js → reCAPTCHA Enterprise.
  // - Dev → the debug provider (token from the local-only file, fetched
  //   above). In debug mode the SDK exchanges the debug token and never
  //   calls this provider.
  // - Production WITHOUT a key → the fail-loud stub below: live calls
  //   fail with a clear App Check error instead of silently running
  //   unprotected. Paste the key and rebuild to go live.
  const siteKeyConfigured =
    typeof RECAPTCHA_ENTERPRISE_SITE_KEY === "string" &&
    RECAPTCHA_ENTERPRISE_SITE_KEY.length > 0 &&
    !RECAPTCHA_ENTERPRISE_SITE_KEY.startsWith("PASTE_");
  const useRecaptcha =
    typeof import.meta !== "undefined" &&
    import.meta.env?.PROD &&
    siteKeyConfigured;

  initializeAppCheck(firebaseApp, {
    provider: useRecaptcha
      ? new ReCaptchaEnterpriseProvider(RECAPTCHA_ENTERPRISE_SITE_KEY)
      : new CustomProvider({
          getToken: async () => {
            throw new Error(
              "Firebase App Check is not configured for this build: no debug " +
                "token is available. For local dev, create " +
                "appcheck-debug-token.local.js (see README); for the deployed " +
                "demo, paste the reCAPTCHA Enterprise site key into " +
                "src/config.js and rebuild."
            );
          },
        }),
    isTokenAutoRefreshEnabled: true,
  });
  appCheckInitialized = true;
}

/** Lazy-init Firebase + the per-feature models + the JSON schemas. Only ever called on the LIVE path. */
async function ensureLive() {
  if (live) return live;
  // Dynamic imports so DEMO MODE never loads the Firebase SDK at all.
  const { initializeApp } = await import("firebase/app");
  const {
    GoogleAIBackend,
    InferenceMode,
    InferenceSource,
    Schema,
    getAI,
    getGenerativeModel,
  } = await import("firebase/ai");

  const firebaseApp = initializeApp(FIREBASE_CONFIG);

  // App Check FIRST — every AI Logic call carries the App Check token.
  await initAppCheck(firebaseApp);

  const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });

  // Structured-output schemas (same JSON shape the mock returns).
  const weekPlanSchema = Schema.object({
    properties: {
      dishName: Schema.string(),
      posts: Schema.array({
        items: Schema.object({
          properties: {
            day: Schema.string(),
            idea: Schema.string(),
            bangla: Schema.string(),
            english: Schema.string(),
            hashtags: Schema.array({ items: Schema.string() }),
            bestTime: Schema.string(),
          },
        }),
      }),
      dailySpecial: Schema.object({
        properties: {
          bangla: Schema.string(),
          english: Schema.string(),
          hashtags: Schema.array({ items: Schema.string() }),
        },
      }),
    },
  });

  const repliesSchema = Schema.object({
    properties: {
      replies: Schema.array({
        items: Schema.object({
          properties: {
            label: Schema.string(),
            text: Schema.string(),
          },
        }),
      }),
    },
  });

  const tweakSchema = Schema.object({
    properties: {
      caption: Schema.string(),
    },
  });

  live = {
    getGenerativeModel,
    InferenceMode,
    InferenceSource,
    ai,
    weekPlanSchema,
    repliesSchema,
    tweakSchema,
  };
  return live;
}

/**
 * Normalise the SDK's inferenceSource enum value ("on_device" | "in_cloud")
 * to the uppercase labels the UI uses ("ON_DEVICE" | "IN_CLOUD").
 */
function normalizeSource(raw, InferenceSource) {
  if (raw === InferenceSource.ON_DEVICE) return "ON_DEVICE";
  return "IN_CLOUD";
}

/** Parse model output as JSON, tolerating markdown fences. Throws on failure. */
function parseJsonResponse(text) {
  const cleaned = String(text)
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error("Model returned text that is not valid JSON.");
  }
}

/**
 * Classify a failure from a live AI call. The first live verification
 * showed the real cause was an App Check 401, but the replies wrapper
 * blamed missing Gemini Nano. Distinguish the two:
 * - App Check errors mention App Check / 401 / unauthorized.
 * - Anything else on an on-device-only feature is Nano being unavailable.
 */
function isAppCheckError(err) {
  const text = `${err?.code || ""} ${err?.message || ""}`.toLowerCase();
  return (
    text.includes("app check") ||
    text.includes("app-check") ||
    text.includes("401") ||
    text.includes("unauthorized") ||
    text.includes("unauthenticated")
  );
}

function appCheckError(err) {
  return new Error(
    "Firebase App Check rejected the request (401): the App Check token " +
      "is invalid or missing. For local dev, check that " +
      "appcheck-debug-token.local.js exists and the token is still " +
      "registered in the Firebase console (App Check → Manage debug " +
      `tokens). (SDK error: ${err.message})`
  );
}

/**
 * The on-device-only features throw when Gemini Nano is unavailable.
 * Re-throw with guidance instead of the raw SDK error, so the user knows
 * exactly why — and that nothing was silently sent to the cloud instead.
 */
function onDeviceUnavailableError(err) {
  return new Error(
    "On-device AI (Gemini Nano) is not available in this browser, so this " +
      "stayed private and did not run — replies and caption tweaks never " +
      "fall back to the cloud. Use Chrome on desktop (v139+) with " +
      "chrome://flags/#prompt-api-for-gemini-nano-multimodal-input set to " +
      `Enabled, then try again. (SDK error: ${err.message})`
  );
}

/**
 * Generate a 7-day post plan + daily special.
 * HEAVY WORK → CLOUD: PREFER_IN_CLOUD. A week of structured posts — and
 * especially reading an uploaded food photo — is long, multimodal work
 * for the bigger cloud model. If the cloud is unreachable the SDK falls
 * back to on-device and the returned source says so honestly.
 * @param {Object} input { restaurantName, dishName, tone, platform, photo?: { base64, mimeType } }
 * @returns {Promise<{ source: "DEMO" | "ON_DEVICE" | "IN_CLOUD", data: Object }>}
 */
export async function generateWeekPlan(input) {
  if (DEMO_MODE) {
    // Clearly-labelled sample output — NOT AI. See src/mock.js.
    return { source: "DEMO", data: mockWeekPlan(input) };
  }

  const { getGenerativeModel, InferenceMode, InferenceSource, ai, weekPlanSchema } =
    await ensureLive();
  const model = getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_IN_CLOUD,
    inCloudParams: {
      // Required: the SDK only defaults the model when inCloudParams is
      // omitted entirely — passing it without `model` throws AI/no-model.
      // "gemini-3.5-flash-lite" is the SDK's own default hybrid cloud model.
      model: "gemini-3.5-flash-lite",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: weekPlanSchema,
      },
    },
    onDeviceParams: {
      promptOptions: { responseConstraint: weekPlanSchema },
    },
  });

  const parts = [{ text: buildWeekPlanPrompt({ ...input, hasPhoto: !!input.photo }) }];
  if (input.photo) {
    parts.push({
      inlineData: { data: input.photo.base64, mimeType: input.photo.mimeType },
    });
  }

  const result = await model.generateContent(parts).catch((err) => {
    // App Check failures surface here too — report them as App Check
    // problems, not as a generic model error.
    throw isAppCheckError(err) ? appCheckError(err) : err;
  });
  const data = parseJsonResponse(result.response.text());
  if (!Array.isArray(data.posts) || !data.dailySpecial) {
    throw new Error(
      "Model returned a week plan without the expected { posts, dailySpecial } shape."
    );
  }
  return { source: normalizeSource(result.response.inferenceSource, InferenceSource), data };
}

/**
 * Generate 3 reply options for a customer comment.
 * QUICK TEXT WORK → ON-DEVICE ONLY: ONLY_ON_DEVICE. A reply is short and
 * personal; it should be instant, free, and never leave the device.
 *
 * GUARD (verified 2026-11-22, Firebase JS SDK v13.4.0): the SDK only
 * enforces ONLY_ON_DEVICE when a ChromeAdapter exists — and the adapter
 * is created ONLY if `globalThis.LanguageModel` (Chrome Prompt API) is
 * present. Where the Prompt API is absent entirely (Node, Firefox,
 * Safari, older Chrome), the adapter is undefined and the SDK silently
 * routes the request to the CLOUD — even for ONLY_ON_DEVICE — with no
 * response schema applied. That would break this feature's privacy
 * promise, so we pre-check Nano availability HERE and fail loudly
 * before the SDK is ever called. Throws when Nano is unavailable.
 * @param {Object} input { restaurantName, dishName, comment }
 * @returns {Promise<{ source: "DEMO" | "ON_DEVICE", data: Object }>}
 */
export async function generateReplies(input) {
  if (DEMO_MODE) {
    return { source: "DEMO", data: mockReplies(input) };
  }

  // Pre-flight guard — see the doc comment above. Never let the SDK
  // silently send a "private" reply to the cloud.
  const availability = await checkOnDeviceAvailability();
  if (availability === "unsupported" || availability === "unavailable") {
    throw onDeviceUnavailableError(
      new Error(
        `LanguageModel.availability() returned "${availability}" in this browser.`
      )
    );
  }

  const { getGenerativeModel, InferenceMode, InferenceSource, ai, repliesSchema } =
    await ensureLive();
  const model = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: {
      promptOptions: { responseConstraint: repliesSchema },
    },
  });

  try {
    const result = await model.generateContent(buildRepliesPrompt(input));
    const data = parseJsonResponse(result.response.text());
    if (!Array.isArray(data.replies)) {
      throw new Error(
        "Model returned a reply without the expected { replies: [...] } shape."
      );
    }
    return { source: normalizeSource(result.response.inferenceSource, InferenceSource), data };
  } catch (err) {
    // Distinguish App Check failures from Nano being unavailable.
    throw isAppCheckError(err) ? appCheckError(err) : onDeviceUnavailableError(err);
  }
}

/**
 * Rewrite one caption (shorter / more playful / more professional).
 * QUICK TEXT WORK → ON-DEVICE ONLY: ONLY_ON_DEVICE, same reasoning as
 * replies — short, private, instant. Same pre-flight guard as
 * generateReplies: the SDK silently falls back to cloud where the
 * Prompt API is absent entirely, so Nano availability is checked HERE
 * before the SDK is ever called. Throws loudly when Nano is unavailable.
 * @param {Object} input { caption, style: "shorter" | "playful" | "professional" }
 * @returns {Promise<{ source: "DEMO" | "ON_DEVICE", data: { caption: string } }>}
 */
export async function generateCaptionTweak(input) {
  if (DEMO_MODE) {
    return { source: "DEMO", data: mockCaptionTweak(input) };
  }

  // Pre-flight guard — see generateReplies. Never let the SDK silently
  // send a "private" caption tweak to the cloud.
  const availability = await checkOnDeviceAvailability();
  if (availability === "unsupported" || availability === "unavailable") {
    throw onDeviceUnavailableError(
      new Error(
        `LanguageModel.availability() returned "${availability}" in this browser.`
      )
    );
  }

  const { getGenerativeModel, InferenceMode, InferenceSource, ai, tweakSchema } =
    await ensureLive();
  const model = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: {
      promptOptions: { responseConstraint: tweakSchema },
    },
  });

  try {
    const result = await model.generateContent(buildCaptionTweakPrompt(input));
    const data = parseJsonResponse(result.response.text());
    if (typeof data.caption !== "string") {
      throw new Error(
        "Model returned a tweak without the expected { caption } shape."
      );
    }
    return { source: normalizeSource(result.response.inferenceSource, InferenceSource), data };
  } catch (err) {
    // Distinguish App Check failures from Nano being unavailable.
    throw isAppCheckError(err) ? appCheckError(err) : onDeviceUnavailableError(err);
  }
}

/**
 * Check whether the on-device model (Gemini Nano via Chrome's Prompt API)
 * is available in this browser. Returns one of:
 * "available" | "downloading" | "downloadable" | "unavailable" | "unsupported"
 * (Chrome desktop v139+ only; other browsers return "unsupported".)
 */
export async function checkOnDeviceAvailability() {
  try {
    if (typeof LanguageModel === "undefined") return "unsupported";
    return await LanguageModel.availability();
  } catch {
    return "unavailable";
  }
}
