/**
 * prompts.js — prompt text builders for the AI calls.
 *
 * NOTE: this file deliberately imports NOTHING from Firebase. The JSON
 * schemas live in src/ai.js (built after the Firebase SDK is loaded),
 * so DEMO MODE never touches the Firebase SDK at all. The mock
 * generator in src/mock.js returns the exact same JSON shape, so the
 * UI never knows or cares which path produced the data.
 */

/**
 * Build the text prompt for the week plan.
 * @param {Object} input { restaurantName, dishName, tone, platform, hasPhoto }
 */
export function buildWeekPlanPrompt(input) {
  const { restaurantName, dishName, tone, platform, hasPhoto } = input;
  return [
    `You are the social media manager for a small restaurant called "${restaurantName}".`,
    hasPhoto
      ? `The attached photo shows their signature dish: "${dishName}". Describe the dish from the photo in the captions where it fits.`
      : `Their signature dish is "${dishName}".`,
    `Create a 7-day social media plan, one post per day (Monday to Sunday), for ${platform}.`,
    `Tone: ${tone}. Keep every caption short, warm and human — no corporate jargon, no fake discounts, no made-up prices.`,
    "For each day give: a one-line post idea, a caption in Bangla (Bengali script), the same caption in English, 3-5 hashtags, and the best time to post.",
    "Also write one 'Daily Special' post for today (Bangla + English + hashtags).",
    "Vary the ideas across the week: behind the scenes, a customer moment, the chef's pick, a weekend vibe, a combo/family angle, a question to followers, and the daily special.",
    "Return ONLY the JSON object matching the schema. No markdown fences, no extra text.",
  ].join("\n");
}

/**
 * Build the text prompt for comment replies.
 * @param {Object} input { restaurantName, dishName, comment }
 */
export function buildRepliesPrompt(input) {
  const { restaurantName, dishName, comment } = input;
  return [
    `You reply to customer comments for a small restaurant called "${restaurantName}" (signature dish: "${dishName}").`,
    `A customer wrote this comment: "${comment}"`,
    "Write 3 short reply options: one in Bangla (Bengali script), one in English, and one mixed Bangla-English.",
    "Each reply must sound like a real friendly owner, not a bot. Thank them, invite them back, keep it under 2 sentences.",
    "If the comment is a complaint, apologise sincerely and offer to make it right — never argue.",
    "Return ONLY the JSON object matching the schema. No markdown fences, no extra text.",
  ].join("\n");
}

/**
 * Build the text prompt for a quick caption tweak.
 * @param {Object} input { caption, style: "shorter" | "playful" | "professional" }
 */
export function buildCaptionTweakPrompt(input) {
  const { caption, style } = input;
  const styleLine = {
    shorter:
      "Make it shorter and punchier — keep the meaning, cut the fluff, keep it under 2 sentences.",
    playful:
      "Make it more playful and fun — add a light joke or an emoji where it fits, keep it warm and human.",
    professional:
      "Make it more polished and professional — clean wording, no slang, no emoji.",
  }[style] || "Make it shorter and punchier.";
  return [
    "You rewrite one social media caption for a small restaurant.",
    `Original caption: "${caption}"`,
    styleLine,
    "Keep the same language as the original (Bangla stays Bangla, English stays English, mixed stays mixed). Do not invent prices, discounts or dishes.",
    "Return ONLY the JSON object matching the schema. No markdown fences, no extra text.",
  ].join("\n");
}
