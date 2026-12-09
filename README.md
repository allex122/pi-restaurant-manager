# 🍽️ AI Restaurant Manager

**Solo entry for #BuildHybridAI 2026** (Google, Devpost) — $30,000 prize pool, $10,000 grand prize.
**Deadline: submissions close Mon Nov 30, 2026, 2:00 PM PT (Dec 1, 04:00 Dhaka).**

A small restaurant owner types a dish name (or uploads a food photo) and gets
a **week of social-media posts** — Bangla + English captions, hashtags, best
posting times — plus a **Daily Special** post, **AI replies to customer
comments**, and a **quick caption tweak**. Built with **Firebase AI Logic
hybrid inference — split per feature, not one blanket mode**: quick, private
text (replies, tweaks) runs **on-device only** with Gemini Nano, while the
heavy work (a whole week of posts, reading a food photo) runs **in the
cloud**. Every result carries its own badge saying where it actually ran.

> Built by Provash Sarker (solo). $0 budget — free tiers only, no paid APIs.

## 🔗 Links

- **Public repo:** _to be added once created on GitHub_
- **Hosted demo:** _to be added once deployed to Firebase Hosting_
- **Devpost project (draft):** https://devpost.com/software/ai-restaurant-manager
- **Hackathon:** https://firebasehybridaihackathon.devpost.com/

---

## ▶️ Run it locally

```bash
cd hackathon-buildhybridai
npm install   # once
npm run dev   # → http://localhost:5173
```

Open it in **Chrome on desktop** (v139+). On-device inference needs
`chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` set to
**Enabled** + a Chrome restart; otherwise the cloud model is used.
(`npm run build` produces the production build in `dist/`.)

---

## 🟡 DEMO MODE (before 22 Nov) vs 🟢 LIVE MODE (now)

| | DEMO MODE (before 22 Nov) | LIVE MODE (now — since 22 Nov) |
|---|---|---|
| Firebase config | Placeholder values in `src/config.js` | Real `firebaseConfig` pasted in |
| Output | Sample posts from local templates (`src/mock.js`) | Real AI output via Firebase AI Logic |
| Label in UI | Yellow badge: "DEMO MODE — sample output, not AI-generated" | A badge on **each result**: green ON-DEVICE / blue IN-CLOUD, per feature |
| What works | Full flow: upload → generate → copy → download | Same flow, real generations |

**The app never fakes it.** In demo mode every output is tagged
`source: "DEMO"` and the UI says so. If a live call fails, the error is
shown — the app never silently substitutes sample output for a failed
AI call.

---

## ✅ What works in v1

- **Step 1 — Input:** restaurant name, dish name, food-photo upload
  (JPEG/PNG, auto-downscaled to max 1024px in-browser), tone + platform
  pickers, "Use a sample dish" button.
- **Step 2 — Generate the week:** 7 daily posts (idea + Bangla caption +
  English caption + hashtags + best time) + a Daily Special post.
  Copy per post, Copy all, Download as `.md`.
- **Step 3 — Comment replies:** paste a customer comment → 3 reply
  options (Bangla / English / mixed). Complaints get a sincere-apology
  path instead of a cheerful one. **Runs ON-DEVICE ONLY** (Gemini Nano).
- **Step 3b — Quick caption tweak:** paste a caption, make it shorter,
  more playful, or more professional. **Also ON-DEVICE ONLY.**
- **Honest status:** every result carries its own badge — green
  ON-DEVICE, blue IN-CLOUD, yellow DEMO MODE — per feature, not one
  global badge. The header shows the mode (DEMO / LIVE) only.
- **On-device-only features fail loudly by design:** if Gemini Nano is
  unavailable, replies and tweaks show an error instead of silently
  sending your text to the cloud.
- **Build verified:** `npm run build` passes; Firebase JS SDK v13.4.0;
  dev server smoke-tested (index, JS, CSS all 200).

## 🧩 What is stubbed / not yet real

- **The AI call itself — LIVE and verified 2026-11-22.** Real config for
  project `ai-restaurant-manager-1f470` is pasted in `src/config.js`
  (DEMO MODE off, `npm run build` passes, dev server serves 200).
  Firebase App Check is now wired in `src/ai.js` (debug provider, local
  dev only — token in the gitignored `appcheck-debug-token.local.js`,
  never in the repo or the bundle; verified: 7 dist files scanned, token
  absent). Live generation through the app's own `src/ai.js`, verified
  2026-11-22: week plan for "Chicken Biryani" returned **IN_CLOUD, 7
  posts + Daily Special, real Bangla captions** (fresh text on re-run —
  not mock). The earlier 401 blocker is fixed. Also fixed 2026-11-22:
  `inCloudParams` was missing `model` (SDK throws AI/no-model when it
  is passed without one) — now set to `gemini-3.5-flash-lite`, the SDK's
  own default.
- **No persistence.** Posts live in the page only (copy/download to keep
  them). No login, no database, no server.
- **App Check is wired for local dev only — production still needs
  a reCAPTCHA Enterprise site key.** The debug token lives in
  `appcheck-debug-token.local.js` (gitignored, local-only, served by the
  Vite dev server, never bundled, never committed). The production code
  path is ready (`src/ai.js` uses `ReCaptchaEnterpriseProvider` when
  `RECAPTCHA_ENTERPRISE_SITE_KEY` in `src/config.js` holds a real key);
  only the key itself is missing — create it in the Firebase console
  (App Check → reCAPTCHA Enterprise, project `ai-restaurant-manager-1f470`),
  paste it into `src/config.js`, rebuild, and deploy. Until then the
  deployed app has no valid App Check provider and live calls will fail
  with an App Check 401. The debug token must never be deployed.
- **On-device replies/tweaks cannot run in this VM — by design, and
  verified.** The VM has no Chrome Prompt API, so `generateReplies`
  throws the honest "Gemini Nano is not available" error (verified
  2026-11-22). The guard matters: Firebase JS SDK v13.4.0 silently
  routes ONLY_ON_DEVICE requests to the cloud where the Prompt API is
  absent entirely (verified in Node — the reply came back IN_CLOUD with
  a wrong JSON shape), so `src/ai.js` pre-checks Nano availability and
  fails loudly before the SDK is ever called. On Chrome desktop v139+
  with the Prompt API flag, replies run on-device as intended — that
  path is still UNTESTED in a real Chrome.
- **Demo video + Devpost submission** are still to do (see checklist).

---

## 🗂️ Architecture (one AI entry point)

```
index.html            — page shell
src/
  main.js             — UI wiring only (form → results → copy/download)
  config.js           — LIVE Firebase config + DEMO_MODE detection
                        (DEMO off while the real config is present)
  ai.js               — ★ THE AI LAYER: generateWeekPlan() / generateReplies()
                        / generateCaptionTweak()
                        LIVE: initializeAppCheck() FIRST (debug provider,
                        local dev — token from the gitignored
                        appcheck-debug-token.local.js, never bundled or
                        committed), then getAI(GoogleAIBackend) + one
                        getGenerativeModel PER FEATURE (see split table
                        below), structured JSON output
                        (inCloudParams.responseSchema +
                        onDeviceParams.responseConstraint), image parts,
                        returns response.inferenceSource normalised to
                        "ON_DEVICE" | "IN_CLOUD" (the SDK returns
                        "on_device" | "in_cloud"). Replies/tweak pre-check
                        Nano availability before the SDK is called (the
                        SDK silently falls back to cloud where the Prompt
                        API is absent — see Known limits). Errors
                        distinguish App Check 401s from Nano being
                        unavailable. Shape-checked JSON after every call.
                        DEMO: routes to mock.js, tagged source "DEMO"
  appcheck-debug-token.local.js — LOCAL-ONLY, gitignored: the App Check
                        debug token ("local-dev"). Served by the Vite dev
                        server only, never imported, never in dist/,
                        never committed, never deployed.
  prompts.js          — prompt text builders (no Firebase imports, so demo
                        mode never loads the Firebase SDK)
  mock.js             — clearly-labelled template generator (DEMO only)
  styles.css          — plain CSS, no framework
```

**How hybrid inference works here — split per feature:**

| Feature | Mode | Why this side |
|---|---|---|
| Comment replies (Bangla / English / mixed + complaint-apology path) | `ONLY_ON_DEVICE` — Gemini Nano | Short, private text. A customer's comment deserves an instant, free reply — and it should never leave the device. Nano is fast and private; the cloud adds nothing but latency and exposure. |
| Quick caption tweak (shorter / playful / professional) | `ONLY_ON_DEVICE` — Gemini Nano | Same reasoning: one short rewrite, private, instant. |
| Week plan from a dish name (7 posts + Daily Special) | `PREFER_IN_CLOUD` — cloud first, on-device fallback | Long, structured work: 7 posts × (idea + 2 captions + hashtags + time) + a special, all as one JSON object. That is the bigger cloud model's job. |
| Week plan from a food photo | `PREFER_IN_CLOUD` — cloud first, on-device fallback | Multimodal understanding: the cloud model reads the dish in the photo (colour, plating, portion) and writes captions about what it actually sees. |

The SDK's `inferenceSource` is reported per result, so the badge tells the
truth even when the cloud is unreachable and the week plan falls back to
on-device. The on-device-only features never fall back: if Nano is
unavailable they show an error instead of quietly sending text to the cloud.

## 🎯 Who it's for

Bangla-speaking small restaurant owners — in Bangladesh and in the
Bangladeshi diaspora (Brisbane, Austin, Portland, Adelaide and beyond) —
who post on Facebook and Instagram but have no social-media manager.
They write captions in Bangla and English for the same audience, answer
comments themselves, and lose customers when a reply comes a day late.
No existing tool does Bangla + English restaurant content with instant
on-device replies; the big social-media tools are English-first,
subscription-priced, and cloud-only.

---

## 📋 What Boss still has to do

1. **Sprint 3 quota request — by Wed Nov 25, 10:00 AM PT (= Nov 26, 00:00 Dhaka).**
   Request the Google account quota on the hackathon Devpost page
   (Resources tab). The account is sent Fri Nov 27 and is valid 4 days.
   This is optional but recommended: text inference is free within usage
   limits on a plain Firebase project, but the quota account gives extra
   headroom (e.g. for image features) through the submission window.
   Either way, the Firebase project itself is what switches the app live.
2. **Paste the Firebase config** into `src/config.js` — ✅ DONE 2026-11-22
   (project `ai-restaurant-manager-1f470`, Spark plan, AI Logic enabled).
   Live verification done the same night: week plan verified live
   (IN_CLOUD, 7 posts, real Bangla captions); on-device replies throw
   the honest Nano-unavailable error in this VM (no Prompt API) — see
   "What is stubbed" above.
3. **Register on Devpost** (free Devpost account) and join
   #BuildHybridAI 2026 — ✅ DONE 2026-11-23 (account `p-sprovash`,
   profile devpost.com/p-sprovash; registered for the hackathon;
   project draft started: devpost.com/software/ai-restaurant-manager,
   pitch saved).
4. **Record a demo video** (under 3 minutes, public YouTube link):
   show the photo upload → week generation → copy/download + one
   comment-reply + one caption tweak. Point at the per-result badges on
   screen (green ON-DEVICE for replies/tweak, blue IN-CLOUD for the week).
5. **Submit on Devpost by Nov 30, 2:00 PM PT (Dec 1, 04:00 Dhaka):**
   public GitHub repo link + demo video + description + hosted app URL
   (deploy the `dist/` build to Firebase Hosting — free Spark tier,
   project `ai-restaurant-manager-1f470`).
6. **Before going public:** App Check debug is wired for local dev only.
   The production code path is ready (`src/ai.js` switches to
   `ReCaptchaEnterpriseProvider` when a real key is set) — only the
   reCAPTCHA Enterprise site key is missing (Firebase console → App Check,
   project `ai-restaurant-manager-1f470`; paste into `src/config.js`,
   rebuild, deploy). Also restrict the Gemini API key in Google Cloud
   before the hosted demo goes live — otherwise the key can be abused
   by anyone who opens the page. Never deploy the debug token.

---

## ⚠️ Known limits / risks

- On-device inference is **Chrome desktop only**; other browsers cannot
  run the replies/tweak features (they show an error by design — no
  silent cloud fallback). The week plan still works everywhere via cloud.
- **On-device-only by design:** replies and caption tweaks use
  `ONLY_ON_DEVICE`, so they throw when Gemini Nano is unavailable. That
  is intentional — a "private" feature must not silently go to the cloud.
  NOTE: Firebase JS SDK v13.4.0 does NOT enforce this on its own where
  the Prompt API is absent entirely — the adapter is never created and
  the request silently goes to the cloud (verified in Node 2026-11-22).
  `src/ai.js` therefore pre-checks Nano availability before calling the
  SDK, so the fail-loud promise holds in every environment.
- **On-device path UNTESTED in a real Chrome.** The VM has no Prompt API,
  so on-device replies/tweak have only been verified to fail honestly
  here. Before the demo video is recorded, test them in Chrome desktop
  v139+ with the Prompt API flag enabled and confirm the ON_DEVICE badge.
- On-device is **single-turn text generation only** (no chat) — matches
  this app's one-shot generations.
- Gemini Nano's JSON-constraint support is newer than the cloud's; if an
  on-device call returns unparsable text, the app shows an error rather
  than guessing (retry or cloud fallback is the fix).
- Prize payout method (PayPal vs wire) is unverified — check the official
  rules before counting on a payout route.

## 🔗 Sources

- Firebase AI Logic hybrid get-started (web):
  https://firebase.google.com/docs/ai-logic/hybrid/web/get-started
- Hybrid configuration options (modes, inferenceSource, fallback model):
  https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options
- Structured output for hybrid:
  https://firebase.google.com/docs/ai-logic/hybrid/web/generate-structured-output
- Hackathon: https://firebasehybridaihackathon.devpost.com/
