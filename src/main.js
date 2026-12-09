/**
 * main.js — UI wiring for AI Restaurant Manager.
 * All AI calls go through src/ai.js (generateWeekPlan / generateReplies).
 * This file only reads the form, shows results, and handles copy/download.
 */

import { DEMO_MODE } from "./config.js";
import {
  checkOnDeviceAvailability,
  generateCaptionTweak,
  generateReplies,
  generateWeekPlan,
} from "./ai.js";
import {
  PREMIUM_PRICE_PI,
  initPi,
  isPiBrowser,
  isPremium,
  signInWithPi,
  unlockPremiumWithPi,
} from "./pi.js";

const $ = (id) => document.getElementById(id);

let currentPhoto = null; // { base64, mimeType } | null
let lastPlan = null; // last successful week-plan data (for copy/download)

/* ---------- small DOM helpers (textContent only: no HTML injection) ---------- */

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function copyText(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    const old = btn.textContent;
    btn.textContent = "✓ Copied!";
    setTimeout(() => (btn.textContent = old), 1500);
  });
}

/* ---------- per-result source badges (one badge per feature, not global) ---------- */

/**
 * A badge that says, for ONE result, where its AI actually ran.
 * Green = ON-DEVICE, blue = IN-CLOUD, yellow = DEMO sample output.
 */
function sourceBadge(source, feature) {
  const row = el("div", null, "badge-row");
  const badge = el(
    "span",
    source === "DEMO"
      ? "🟡 DEMO MODE — sample output, not AI-generated"
      : source === "ON_DEVICE"
        ? `🟢 ON-DEVICE · ${feature}`
        : `☁️ IN-CLOUD · ${feature}`,
    source === "DEMO" ? "badge demo" : source === "ON_DEVICE" ? "badge live-device" : "badge live-cloud"
  );
  row.appendChild(badge);
  return row;
}

function sourceNote(source, feature) {
  const notes = {
    DEMO: {
      plan: "Sample posts from local templates. Add Firebase credentials to get real AI output.",
      replies: "Sample replies, not AI-generated.",
      tweak: "Sample tweak, not AI-generated.",
    },
    ON_DEVICE: {
      plan: "The cloud was unreachable, so the week plan fell back to Gemini Nano on-device.",
      replies: "Replies generated on-device with Gemini Nano — nothing left your browser.",
      tweak: "Caption tweaked on-device with Gemini Nano — nothing left your browser.",
    },
    IN_CLOUD: {
      plan: "Generated in the cloud with Gemini — reading a food photo and planning a whole week is the heavy job.",
      replies: "Replies are on-device-only by design, so this should not happen — please report it.",
      tweak: "Caption tweaks are on-device-only by design, so this should not happen — please report it.",
    },
  };
  return el("p", (notes[source] || notes.DEMO)[feature], "src-note");
}

/* ---------- mode + device status (shown honestly, on load) ---------- */

async function initStatus() {
  const badge = $("modeBadge");
  const footer = $("footerMode");
  if (DEMO_MODE) {
    badge.textContent = "🟡 DEMO MODE — sample output, not AI-generated";
    badge.className = "badge demo";
    footer.textContent =
      "Running in DEMO MODE: add real Firebase credentials in src/config.js to switch on live AI.";
  } else {
    // Header badge shows the MODE only. Each result carries its own
    // ON-DEVICE / IN-CLOUD badge — there is no single global source badge.
    badge.textContent = "🟢 LIVE — Firebase AI Logic connected";
    badge.className = "badge live-cloud";
    footer.textContent = "Live mode: each feature shows its own ON-DEVICE / IN-CLOUD badge.";
  }

  const avail = await checkOnDeviceAvailability();
  const messages = {
    available:
      "✅ On-device AI (Gemini Nano) is available in this Chrome — replies and caption tweaks will run on-device. The week plan runs in the cloud.",
    downloading:
      "⬇️ On-device AI model is downloading in Chrome — replies and caption tweaks will wait for it; the week plan runs in the cloud.",
    downloadable:
      "⬇️ On-device AI model can be downloaded in this Chrome — replies and caption tweaks need it; the week plan runs in the cloud.",
    unavailable:
      "☁️ On-device AI is not available here — replies and caption tweaks will say so instead of running; the week plan runs in the cloud.",
    unsupported:
      "☁️ On-device AI needs Chrome on desktop (v139+) — replies and caption tweaks need it; the week plan runs in the cloud.",
  };
  $("deviceStatus").textContent = messages[avail] || "";
}

/* ---------- photo upload: preview + downscale to max 1024px JPEG ---------- */

function handlePhotoFile(file) {
  if (!file) return;
  if (!["image/jpeg", "image/png"].includes(file.type)) {
    alert("Please choose a JPEG or PNG photo.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const MAX = 1024;
      const scale = Math.min(1, MAX / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      currentPhoto = { base64: dataUrl.split(",")[1], mimeType: "image/jpeg" };
      const preview = $("photoPreview");
      preview.src = dataUrl;
      preview.style.display = "block";
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

$("dropZone").addEventListener("click", () => $("photoInput").click());
$("photoInput").addEventListener("change", (e) => handlePhotoFile(e.target.files[0]));
$("dropZone").addEventListener("dragover", (e) => e.preventDefault());
$("dropZone").addEventListener("drop", (e) => {
  e.preventDefault();
  handlePhotoFile(e.dataTransfer.files[0]);
});

$("sampleBtn").addEventListener("click", () => {
  $("restaurantName").value = "Kolapasi";
  $("dishName").value = "Chicken Biryani";
  currentPhoto = null;
  $("photoPreview").style.display = "none";
  $("photoInput").value = "";
});

/* ---------- week plan generation ---------- */

function postToText(post) {
  return [
    `${post.day} — ${post.idea}`,
    "",
    post.bangla,
    "",
    post.english,
    "",
    post.hashtags.join(" "),
    `Best time: ${post.bestTime}`,
  ].join("\n");
}

function renderPlan(source, data) {
  const results = $("results");
  results.innerHTML = "";

  // Per-result badge: this week plan's own source, not a global badge.
  results.appendChild(sourceBadge(source, "week plan"));
  results.appendChild(sourceNote(source, "plan"));

  // Daily Special first — it is the most urgent post.
  if (data.dailySpecial) {
    const box = el("div", null, "post special");
    box.appendChild(el("div", "🔥 Daily Special — post today", "day"));
    box.appendChild(el("p", data.dailySpecial.bangla, "cap"));
    box.appendChild(el("p", data.dailySpecial.english, "cap"));
    box.appendChild(el("p", (data.dailySpecial.hashtags || []).join(" "), "tags"));
    const copy = el("button", "Copy special", "btn small secondary");
    copy.type = "button";
    copy.addEventListener("click", () =>
      copyText(
        `Daily Special\n\n${data.dailySpecial.bangla}\n\n${data.dailySpecial.english}\n\n${(data.dailySpecial.hashtags || []).join(" ")}`,
        copy
      )
    );
    box.appendChild(copy);
    results.appendChild(box);
  }

  (data.posts || []).forEach((post) => {
    const box = el("div", null, "post");
    box.appendChild(el("div", post.day, "day"));
    box.appendChild(el("div", post.idea, "idea"));
    box.appendChild(el("p", post.bangla, "cap"));
    box.appendChild(el("p", post.english, "cap"));
    box.appendChild(el("p", (post.hashtags || []).join(" "), "tags"));
    box.appendChild(el("div", `Best time to post: ${post.bestTime}`, "time"));
    const copy = el("button", "Copy this post", "btn small secondary");
    copy.type = "button";
    copy.addEventListener("click", () => copyText(postToText(post), copy));
    box.appendChild(copy);
    results.appendChild(box);
  });

  $("resultToolbar").classList.remove("hidden");
}

function planToMarkdown(data) {
  const lines = [`# ${$("restaurantName").value || "Restaurant"} — Week of posts`, ""];
  if (data.dailySpecial) {
    lines.push("## 🔥 Daily Special", "", data.dailySpecial.bangla, "", data.dailySpecial.english, "", (data.dailySpecial.hashtags || []).join(" "), "");
  }
  (data.posts || []).forEach((p) => {
    lines.push(`## ${p.day} — ${p.idea}`, "", p.bangla, "", p.english, "", (p.hashtags || []).join(" "), `Best time: ${p.bestTime}`, "");
  });
  return lines.join("\n");
}

$("generateBtn").addEventListener("click", async () => {
  const restaurantName = $("restaurantName").value.trim();
  const dishName = $("dishName").value.trim();
  const errBox = $("genError");
  errBox.classList.add("hidden");

  if (!restaurantName || !dishName) {
    errBox.textContent = "Please fill in both the restaurant name and the dish name.";
    errBox.classList.remove("hidden");
    return;
  }

  const btn = $("generateBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Generating…";
  try {
    const { source, data } = await generateWeekPlan({
      restaurantName,
      dishName,
      tone: $("tone").value,
      platform: $("platform").value,
      photo: currentPhoto,
    });
    lastPlan = data;
    renderPlan(source, data);
    // Header badge stays as the MODE badge; the plan carries its own badge.
  } catch (err) {
    // Live call failed: show the error. Never silently fall back to mock output.
    errBox.textContent = `Generation failed: ${err.message}\nCheck your Firebase setup in src/config.js, then try again.`;
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "✨ Generate my week of posts";
  }
});

$("copyAllBtn").addEventListener("click", (e) => {
  if (lastPlan) copyText(planToMarkdown(lastPlan), e.currentTarget);
});

$("downloadBtn").addEventListener("click", () => {
  if (!lastPlan) return;
  const blob = new Blob([planToMarkdown(lastPlan)], { type: "text/markdown" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "restaurant-week-posts.md";
  a.click();
  URL.revokeObjectURL(a.href);
});

/* ---------- comment replies ---------- */

$("replyBtn").addEventListener("click", async () => {
  const comment = $("commentInput").value.trim();
  const errBox = $("replyError");
  errBox.classList.add("hidden");
  if (!comment) {
    errBox.textContent = "Please paste a customer comment first.";
    errBox.classList.remove("hidden");
    return;
  }
  const btn = $("replyBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Thinking…";
  try {
    const { source, data } = await generateReplies({
      restaurantName: $("restaurantName").value.trim() || "our restaurant",
      dishName: $("dishName").value.trim() || "our signature dish",
      comment,
    });
    const box = $("replyResults");
    box.innerHTML = "";
    // Per-result badge: these replies' own source, not a global badge.
    box.appendChild(sourceBadge(source, "replies"));
    box.appendChild(sourceNote(source, "replies"));
    (data.replies || []).forEach((r) => {
      const card = el("div", null, "reply");
      card.appendChild(el("div", r.label, "lbl"));
      card.appendChild(el("p", r.text));
      const copy = el("button", "Copy reply", "btn small secondary");
      copy.type = "button";
      copy.addEventListener("click", () => copyText(r.text, copy));
      card.appendChild(copy);
      box.appendChild(card);
    });
  } catch (err) {
    errBox.textContent = `Reply generation failed: ${err.message}`;
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "💬 Suggest replies";
  }
});

/* ---------- quick caption tweak (on-device only, like replies) ---------- */

$("tweakBtn").addEventListener("click", async () => {
  const caption = $("tweakInput").value.trim();
  const errBox = $("tweakError");
  errBox.classList.add("hidden");
  if (!caption) {
    errBox.textContent = "Please paste a caption to tweak first.";
    errBox.classList.remove("hidden");
    return;
  }
  const btn = $("tweakBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Tweaking…";
  try {
    const { source, data } = await generateCaptionTweak({
      caption,
      style: $("tweakStyle").value,
    });
    const box = $("tweakResults");
    box.innerHTML = "";
    // Per-result badge: this tweak's own source, not a global badge.
    box.appendChild(sourceBadge(source, "caption tweak"));
    box.appendChild(sourceNote(source, "tweak"));
    const card = el("div", null, "reply");
    card.appendChild(el("div", "Your tweaked caption", "lbl"));
    card.appendChild(el("p", data.caption || ""));
    const copy = el("button", "Copy caption", "btn small secondary");
    copy.type = "button";
    copy.addEventListener("click", () => copyText(data.caption || "", copy));
    card.appendChild(copy);
    box.appendChild(card);
  } catch (err) {
    // On-device-only feature: if Nano is unavailable the error says so.
    // Nothing was silently sent to the cloud instead.
    errBox.textContent = `Caption tweak failed: ${err.message}`;
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "✏️ Tweak my caption";
  }
});

initStatus();
initPiUI();

/* ---------- Pi Network: sign-in + Premium (Pi Next 2026) ---------- */

let piAccessToken = null;

async function initPiUI() {
  const signInBtn = $("piSignInBtn");
  const premiumBtn = $("piPremiumBtn");
  const status = $("piStatus");
  const premiumStatus = $("piPremiumStatus");

  if (isPremium()) {
    premiumStatus.textContent = "✓ Premium unlocked";
    premiumBtn.disabled = true;
  }
  if (!isPiBrowser()) {
    // Outside Pi Browser the app still works fully (free tier).
    status.textContent = "Pi sign-in works inside Pi Browser.";
    premiumBtn.disabled = true;
    premiumStatus.textContent = "Premium needs Pi Browser.";
    return;
  }
  const ok = await initPi();
  if (!ok) {
    status.textContent = "Pi SDK could not start here.";
    return;
  }
  signInBtn.addEventListener("click", async () => {
    signInBtn.disabled = true;
    try {
      const session = await signInWithPi();
      piAccessToken = session.accessToken;
      status.textContent = `Hello, ${session.user.username} (Pi verified ✓)`;
      signInBtn.textContent = `π ${session.user.username}`;
      signInBtn.disabled = true;
    } catch (err) {
      status.textContent = `Pi sign-in failed: ${err.message}`;
      signInBtn.disabled = false;
    }
  });
  premiumBtn.addEventListener("click", async () => {
    if (!piAccessToken) {
      premiumStatus.textContent = "Sign in with Pi first.";
      return;
    }
    premiumBtn.disabled = true;
    premiumStatus.textContent = "Waiting for the Pi payment…";
    try {
      await unlockPremiumWithPi(piAccessToken);
      premiumStatus.textContent = "✓ Premium unlocked — unlimited weeks";
      premiumBtn.disabled = true;
    } catch (err) {
      premiumStatus.textContent = `Payment failed: ${err.message}`;
      premiumBtn.disabled = false;
    }
  });
  // Keep the price visible and honest (placeholder until Boss confirms).
  premiumBtn.textContent = `π Unlock Premium with Pi (${PREMIUM_PRICE_PI} Pi)`;
}
