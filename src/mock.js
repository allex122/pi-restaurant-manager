/**
 * mock.js — DEMO MODE generator. READ THIS BEFORE USING THE OUTPUT.
 *
 * This file produces SAMPLE posts from local templates. It is NOT AI.
 * It exists so the full UI flow (upload -> generate -> copy/download)
 * works end-to-end BEFORE the Firebase credentials arrive.
 *
 * Every result from this file is tagged `source: "DEMO"` and the UI shows
 * a visible "DEMO MODE — sample output, not AI-generated" badge whenever
 * it is used. Never present mock output as AI output.
 *
 * The mock returns the EXACT same JSON shape as the real AI call
 * (see src/prompts.js schemas), so swapping in real Firebase later
 * changes nothing in the UI.
 */

const DAY_IDEAS = [
  {
    day: "Monday",
    idea: "Week start — the dish that makes Monday better",
    bangla: (r, d) =>
      `সোমবার মানেই নতুন শুরু! 🍽️ ${r}-এর ${d} দিয়ে সপ্তাহটা শুরু করুন — গরম গরম, তাজা, আর একদম মন ভালো করা স্বাদ। আজই চলে আসুন!`,
    english: (r, d) =>
      `Monday calls for a fresh start! 🍽️ Kick off your week with our ${d} at ${r} — hot, fresh, and guaranteed to lift your mood. Come try it today!`,
    hashtags: ["#MondayMood", "#FoodLovers", "#FreshAndTasty"],
    bestTime: "12:30 PM",
  },
  {
    day: "Tuesday",
    idea: "Behind the scenes — how the dish is made",
    bangla: (r, d) =>
      `পেছনের গল্পটা জানেন? 👀 ${r}-এর রান্নাঘরে প্রতিদিন সকালে তাজা উপকরণ দিয়ে তৈরি হয় আমাদের ${d}। কোনো শর্টকাট নেই — শুধু যত্ন আর ভালোবাসা।`,
    english: (r, d) =>
      `Ever wondered what goes on behind the scenes? 👀 Every morning our kitchen preps the ${d} with fresh ingredients at ${r}. No shortcuts — just care and love.`,
    hashtags: ["#BehindTheScenes", "#FreshIngredients", "#CookingWithLove"],
    bestTime: "6:00 PM",
  },
  {
    day: "Wednesday",
    idea: "Midweek treat — bring a friend",
    bangla: (r, d) =>
      `সপ্তাহের মাঝখানে একটু ট্রিট দরকার? 😋 বন্ধুকে নিয়ে চলে আসুন ${r}-এ — ${d} শেয়ার করুন, আড্ডা দিন, মন ভালো করুন।`,
    english: (r, d) =>
      `Midweek calls for a little treat! 😋 Bring a friend to ${r}, share our ${d}, and turn an ordinary Wednesday into a good one.`,
    hashtags: ["#MidweekTreat", "#FoodWithFriends", "#GoodVibes"],
    bestTime: "7:00 PM",
  },
  {
    day: "Thursday",
    idea: "Customer love — what regulars say",
    bangla: (r, d) =>
      `আমাদের নিয়মিত অতিথিরা বলেন, ${r}-এর ${d} নাকি একবার খেলে বারবার আসতে হয়! ❤️ আপনিও কি আমাদের নিয়মিত? কমেন্টে জানান।`,
    english: (r, d) =>
      `Our regulars say once you try the ${d} at ${r}, you keep coming back! ❤️ Are you a regular yet? Tell us in the comments.`,
    hashtags: ["#CustomerLove", "#Regulars", "#ThankYou"],
    bestTime: "12:30 PM",
  },
  {
    day: "Friday",
    idea: "Weekend warm-up — Friday special feeling",
    bangla: (r, d) =>
      `শুক্রবার মানেই একটু স্পেশাল কিছু! 🎉 ${r}-এর ${d} দিয়ে সপ্তাহান্ত শুরু করুন — পরিবার আর বন্ধুদের নিয়ে জমজমাট এক সন্ধ্যা।`,
    english: (r, d) =>
      `Friday deserves something special! 🎉 Kick off the weekend with our ${d} at ${r} — bring the family, bring your friends, make it a night.`,
    hashtags: ["#FridayFeeling", "#WeekendVibes", "#FamilyDinner"],
    bestTime: "7:30 PM",
  },
  {
    day: "Saturday",
    idea: "Chef's pick — the dish the chef is proudest of",
    bangla: (r, d) =>
      `শেফের পছন্দ! 👨‍🍳 আজকের বিশেষ সুপারিশ — ${r}-এর ${d}। শেফ নিজে বলেন, এটা আমাদের সবচেয়ে যত্নে বানানো পদ। আজই ট্রাই করুন!`,
    english: (r, d) =>
      `Chef's pick! 👨‍🍳 Today's special recommendation is our ${d} at ${r}. Our chef calls it the dish we put the most care into. Try it today!`,
    hashtags: ["#ChefsPick", "#SignatureDish", "#SaturdaySpecial"],
    bestTime: "1:00 PM",
  },
  {
    day: "Sunday",
    idea: "Slow Sunday — family meal + a question to followers",
    bangla: (r, d) =>
      `রবিবার মানেই পরিবারের সাথে সময়। 🍽️ ${r}-এর ${d} দিয়ে আজকের দুপুরটা করুন স্পেশাল। আর বলুন তো — আপনার প্রিয় পদ কোনটি? কমেন্টে লিখুন!`,
    english: (r, d) =>
      `Sunday is for family. 🍽️ Make today's lunch special with our ${d} at ${r}. And tell us — what's YOUR favourite dish? Let us know in the comments!`,
    hashtags: ["#SundayLunch", "#FamilyTime", "#FoodieQuestion"],
    bestTime: "12:00 PM",
  },
];

/** Build a demo week plan from templates. Tagged source: "DEMO". */
export function mockWeekPlan(input) {
  const { restaurantName, dishName } = input;
  return {
    source: "DEMO",
    dishName,
    posts: DAY_IDEAS.map((d) => ({
      day: d.day,
      idea: d.idea,
      bangla: d.bangla(restaurantName, dishName),
      english: d.english(restaurantName, dishName),
      hashtags: d.hashtags,
      bestTime: d.bestTime,
    })),
    dailySpecial: {
      bangla: `🔥 আজকের স্পেশাল! ${restaurantName}-এর ${dishName} — আজই পাবেন একদম তাজা আর গরম গরম। স্টক শেষ হওয়ার আগেই চলে আসুন!`,
      english: `🔥 Today's special! Our ${dishName} at ${restaurantName} — fresh and hot today only. Come before it sells out!`,
      hashtags: ["#DailySpecial", "#TodaysSpecial", "#FreshToday"],
    },
  };
}

/** Build demo comment replies from templates. Tagged source: "DEMO". */
export function mockReplies(input) {
  const { restaurantName, comment } = input;
  const looksUnhappy =
    /bad|worst|cold|late|rude|disappoint|খারাপ|বাজে|ঠান্ডা|দেরি/i.test(comment);
  if (looksUnhappy) {
    return {
      source: "DEMO",
      replies: [
        {
          label: "Bangla — sorry",
          text: `দুঃখিত, আপনার অভিজ্ঞতা ভালো হয়নি শুনে সত্যিই খারাপ লাগছে। ${restaurantName}-এ আবার এলে আমাদের জানাবেন — আমরা বিষয়টি ঠিক করে দেব।`,
        },
        {
          label: "English — sorry",
          text: `We're really sorry your visit wasn't great. Please let us know next time you're at ${restaurantName} — we'd love to make it right.`,
        },
        {
          label: "Mixed",
          text: `Sorry for the trouble! 🙏 ${restaurantName}-এ আবার আসলে আমাদের জানাবেন, we will take care of it personally.`,
        },
      ],
    };
  }
  return {
    source: "DEMO",
    replies: [
      {
        label: "Bangla",
        text: `ধন্যবাদ! ❤️ আপনার ভালোবাসাই আমাদের সবচেয়ে বড় অনুপ্রেরণা। ${restaurantName}-এ আবার আসবেন!`,
      },
      {
        label: "English",
        text: `Thank you so much! ❤️ Your love means everything to us. See you again soon at ${restaurantName}!`,
      },
      {
        label: "Mixed",
        text: `Thank you! 🙏 ${restaurantName}-এ আপনার ভালোবাসা আমাদের এগিয়ে নিয়ে যায় — see you soon!`,
      },
    ],
  };
}

/**
 * Build a demo caption tweak from templates. Tagged source: "DEMO".
 * @param {Object} input { caption, style: "shorter" | "playful" | "professional" }
 */
export function mockCaptionTweak(input) {
  const { caption, style } = input;
  const text = String(caption || "").trim();
  let tweaked;
  if (style === "shorter") {
    // First sentence only — the punchiest cut a template can honestly do.
    const first = text.split(/(?<=[.!?।])\s+/)[0] || text;
    tweaked = first.length > 140 ? first.slice(0, 137).trim() + "…" : first;
  } else if (style === "playful") {
    tweaked = `${text} 😋🎉`;
  } else {
    // Professional: strip emoji and collapse repeated punctuation.
    tweaked = text
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
      .replace(/!{2,}/g, "!")
      .replace(/\s{2,}/g, " ")
      .trim();
  }
  return { source: "DEMO", caption: tweaked };
}
