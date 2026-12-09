# Pi Next 2026 — build checklist: Pi Restaurant Manager

Deadline: **Tue 5 Jan 2027, 11:59 PM PST = Wed 6 Jan 2027, 13:59 Dhaka.**
Submit in the Developer Web Console (only one team member submits; solo here).
Official page: https://minepi.com/pi-next

## ✅ Done (10 Dec 2026, scaffold)
- [x] Repo created: https://github.com/allex122/pi-restaurant-manager (public)
- [x] Base app copied from allex122/ai-restaurant-manager (BuildHybridAI entry)
- [x] `src/pi.js` — Pi SDK wrapper (init, sign-in, Premium payment, fallback)
- [x] `api/` — Vercel serverless: verify, payments approve, payments complete
- [x] `vercel.json` + `.env.example`
- [x] `public/privacy-policy.html` (draft) + footer link
- [x] `public/logo.svg` (placeholder mark)
- [x] README rewritten as Pi Next entry

## 🔲 Boss-hand steps (only Boss can do these)
- [ ] **Create a Pi account** — download Pi Browser on his phone, create account
- [ ] **Register for Pi Next** — Developer Web Console
      (https://developers.minepi.com) → Hackathon tab → register (solo)
- [ ] **Register the app in the console** — name (English), description,
      app URL (Vercel URL once deployed), get the **Server API Key**
      (`PI_API_KEY`) + App ID — paste into Vercel env vars (never in the repo)
- [ ] **Pi Desktop** (only if the SoloHost route is ever used — NOT the plan;
      see SOLOHOST.md)

## 🔲 Build steps (Muse)
- [ ] Deploy to Vercel (frontend + api/) and record the live URL in README
- [ ] Sandbox test: Pi sign-in + a real Pi payment in
      https://sandbox.minepi.com (needs the app registered + dev URL set)
- [ ] Decide Premium price (currently 1 Pi placeholder in `src/pi.js`)
- [ ] Confirm logo against Pi trademark guidelines
- [ ] Preview images (screenshots of the app UI, English)
- [ ] Demo video ≤3 min (public YouTube link): what the app is, walkthrough,
      who it is for, the problem, how Pi is part of it (sign-in + payments)
- [ ] Optional: Midpoint submission (details arrive by email after registration)
- [ ] Final submit in the Developer Web Console by **6 Jan 2027, 13:59 Dhaka**

## ⚠️ Known unknowns
- **USDT payout to Bangladesh: UNVERIFIED.** Prizes are paid in USDT (not
  PI); no official source states the payout method, chain, KYC, or country
  rules. Ask in the Pi developer channels / support before counting on it.
- **Community Engagement Awards (150,000 USDT):** judged on judges'
  evaluation + real user engagement, retention, community traction — a
  newcomer with no Pi audience is unlikely to win these. Realistic target:
  **Judges' Pick** (1st 25k / 2nd 15k / 3rd 10k USDT).
- Firebase AI Logic stays on the free Spark plan; the Pi payment backend
  runs on Vercel Hobby (free) — no spend.
