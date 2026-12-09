# Why this entry does NOT take the SoloHost route

SoloHost (Pi Desktop) lets developers publish an existing app as a
self-hosted package for Pi Desktop node operators, using the public skill
repo https://github.com/pi-node/solohost (MIT, `npx skills add pi-node/solohost`).
The skill writes `docker-compose.yml` + `config_options.yml` for an app that
already has a **public Docker image** — it does not build the app or the image.

## Why not SoloHost for this app
1. **Wrong audience.** SoloHost apps run locally on the computers of Pi
   Desktop node operators (420,000+ nodes). The users of a restaurant
   social-post tool are restaurant owners — they do not run Pi Desktop nodes.
   A self-hosted copy of this dashboard would have no users.
2. **Weak Pi utility.** Judges score "Pi utility and alignment with overall
   community and ecosystem needs" and "long-term utility on Pi Mainnet".
   A dockerized repackaging adds no Pi-native feature — no Pi sign-in, no
   Pi payments, nothing a Pi user gains from the Pi ecosystem.
3. **Extra work, no benefit.** It needs a public Docker image (the app has
   none today), Pi Desktop installed, and publishing through SoloHost — all
   to serve the wrong audience.

## Chosen route instead: standard Pi app (Developer Web Console)
The same app as a Pi Browser web app: Pi sign-in (no new login for 60M+
Pioneers), Premium paid in Pi, PiNet so anyone can try it in a normal
browser. That is a genuine ecosystem app, and the demo video can show a
real Pi sign-in and a real Pi payment.

## If SoloHost is ever wanted later
1. Dockerize the app: `Dockerfile` (nginx serving `dist/`), build + push a
   public image (e.g. `ghcr.io/allex122/pi-restaurant-manager`).
2. Install the skill: `npx skills add pi-node/solohost` (or follow
   `skills/solohost-package/SKILL.md` in a clone of pi-node/solohost).
3. The skill asks a few questions, writes `docker-compose.yml` +
   `config_options.yml`, validates with `scripts/validate_api.py`
   (must end "Result: OK"), optionally test-runs the package in Docker.
4. In Pi Desktop → SoloHost → new app → paste the two files' text → submit.
   Then submit the SoloHost App ID in the Developer Web Console by the same
   5 Jan 2027, 11:59 PM PST deadline.
