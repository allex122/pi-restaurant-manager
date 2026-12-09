# 🍽️ Pi Restaurant Manager — Pi Next 2026 entry

**Solo entry for Pi Next 2026** (Pi Network) — 200,000 USDT prize pool.
**Deadline: Tue 5 Jan 2027, 11:59 PM PST (Wed 6 Jan 2027, 13:59 Dhaka).**

A small restaurant owner types a dish name (or uploads a food photo) and gets
a **week of social-media posts** — Bangla + English captions, hashtags, best
posting times — plus a **Daily Special** post, **AI replies to customer
comments**, and a **quick caption tweak**.

**What Pi adds (this entry):** sign in with your Pi account (no new login),
and unlock Premium with a Pi payment — unlimited week plans. The app also
works in a normal browser via PiNet, so anyone can try it without Pi Browser.

> Built by Provash Sarker (solo). $0 budget — free tiers only, no paid APIs.
> Based on the BuildHybridAI 2026 entry
> [ai-restaurant-manager](https://github.com/allex122/ai-restaurant-manager),
> rebuilt as a Pi app for Pi Next.

## 🔗 Links

- **Public repo:** https://github.com/allex122/pi-restaurant-manager
- **Live app:** _to be added once deployed (Vercel)_
- **Pi Next:** https://minepi.com/pi-next
- **Original app (BuildHybridAI):** https://github.com/allex122/ai-restaurant-manager

## Pi integration (what changed vs the original)

| Area | Change |
|---|---|
| Auth | Pi SDK (`pi-sdk.js`) + `Pi.authenticate(['username','payments'])` — see `src/pi.js`. Works only in Pi Browser; outside it the app runs the free tier with a hint. |
| Payments | Premium unlock via `Pi.createPayment` (1 Pi, placeholder price — confirm before submission). Backend handshake in `api/`: `/api/verify` (token → `/v2/me`), `/api/payments/approve`, `/api/payments/complete` (Platform API `https://api.minepi.com/v2`, Server API Key from env, never in client code). |
| Hosting | Vercel: static frontend (`dist/`) + serverless `api/` functions. See `vercel.json`. |
| PiNet | The app is a plain web app, so it works in a standard browser too — register it for PiNet in the Developer Web Console. |
| Privacy | `public/privacy-policy.html` (draft, linked from the footer). |
| Logo | `public/logo.svg` (placeholder mark — confirm against Pi trademark guidelines). |

## ▶️ Run it locally

```bash
npm install   # once
npm run dev   # → http://localhost:5173
```

Open it in **Chrome on desktop** (v139+) for on-device AI (Gemini Nano).
Pi sign-in and Pi payments only work inside **Pi Browser** (or the Pi
sandbox at https://sandbox.minepi.com once the app is registered).
`npm run build` produces the production build in `dist/`.

For the payment backend locally, copy `.env.example` to `.env.local` and
set `PI_API_KEY` (Server API Key from the Developer Web Console).

## AI: Firebase AI Logic, split per feature

Quick, private text (replies, tweaks) runs **on-device only** with Gemini
Nano; the heavy work (a whole week of posts, reading a food photo) runs **in
the cloud**. Every result carries its own badge saying where it actually ran.
See the original repo for the full AI notes.

## Status

Scaffolded 10 Dec 2026 — Pi SDK wrapper + payment backend + privacy policy
+ checklist are in. Still to do before submission: Boss's Pi account +
registration in the Developer Web Console, deploy to Vercel, sandbox test of
sign-in + a real Pi payment, demo video (≤3 min), preview images. Full list:
[`pi-checklist.md`](pi-checklist.md).
