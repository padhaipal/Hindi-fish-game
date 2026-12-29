// ---------------------------------------------------------------------------
// OFFLINE ANDROID APP MODE (android/build-apk.sh sets these at build time).
// ---------------------------------------------------------------------------
// In the app there is no WhatsApp bot to go back to, so the end-of-game
// "back to PadhaiPal" buttons become a "main menu" button, every game page gets
// a home button, and the home page links to the bundled English games.
// On the website both are unset and nothing changes.
// ---------------------------------------------------------------------------
export const OFFLINE_APP = process.env.NEXT_PUBLIC_OFFLINE_APP === "1";

/** The maths games site, which also holds the Hindi and English races and battles. In the app it is bundled too. */
export const MATHS_GAMES_URL = process.env.NEXT_PUBLIC_MATHS_URL || "https://padhaipal-maths.vercel.app";

/** Where the English games live inside the app (empty on the website). */
export const ENGLISH_GAMES_URL = process.env.NEXT_PUBLIC_ENGLISH_URL || "";
