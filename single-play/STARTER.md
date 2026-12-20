# Starter game (`/start`)

A ~10 minute adaptive game sequence a child plays **before onboarding**. It
also places the child on the ASER reading levels without any reading aloud:

| Level code | ASER level |
| --- | --- |
| L0 | Beginner (below letters) |
| L1 | Letter |
| L2 | Word |
| L3 | Grade 1 text (paragraph) |
| L4 | Grade 2 text (story) |

## Links

Each child gets their own link: `/start?id=<child id>` (also `?u=`, `?uid=`,
`?child=`) or `/start/<child id>`. The play gate does not apply to `/start`.

- `?debug=1` shows a panel: clock, current round, per-band verdicts, and
  buttons to pass/fail a round or skip a minute.
- `?game=<kind>&band=<n>` previews one game over and over (nothing is saved).
  Kinds: `balloon letterpic frog fish wordfish wordpic detective sentpic truefalse builder story gapfill`.
- `?again=1` replays on a device that already finished (otherwise it goes
  straight to the end screen).

## How it works

1. **Warm-up**: one balloon round (unscored).
2. **Placement**: test rounds of ~5 items. Pass → next band up; fail → another
   round at the same band in a different game. A band is PASS after 2 passed
   rounds (or 1 clean pass plus a pass higher up) and FAIL after 2 failed
   rounds. The level settles at L when band L is PASS and band L+1 is FAIL.
3. **Play**: the rest of the time is games at the child's level (beginners
   get letter-learning games with the letter shown). Two failed play rounds in
   a row nudge the level down one.
4. **End**: no new round starts after 9:00 of active time. Then the end
   video and a big button back to the bot.

All time limits and pass marks are first guesses in
`lib/starter/config.ts`; tune them from the pilot. `npx tsx
scripts/simulate-starter.ts` simulates thousands of pretend children per
level and prints placement accuracy and session length.

## Where the result goes

- **WhatsApp**: the back button pre-fills a message ending in a code such as
  `PPSTART-L3-H` (level 3, confidence H/M/L). Text in `BOT_MESSAGE`.
- **PostHog** (if configured): `starter_start`, `starter_round` (game, band,
  pass, correct, wrong, per-item times) and `starter_result` (level,
  confidence, all rounds). The child id from the link is used as the PostHog
  person id.
- **Webhook** (optional): set `NEXT_PUBLIC_STARTER_RESULT_URL` and the same
  result JSON is POSTed there when the session ends.

## Content and audio

Words, sentences and stories are in `lib/starter/content.ts`. Recordings are
used when present, otherwise the phone's Hindi text-to-speech says the same
text:

- `public/audio/starter/<key>.mp3`: spoken instructions (keys in `INSTRUCTIONS`)
- `public/audio/words/<file>.mp3`: word fish words
- `public/audio/sentences/<id>.mp3`: sentence builder sentences
- `public/videos/starter.mp4`: the end video (falls back to `endgame.mp4`)

Sentences, stories and gap-fill text are never spoken before the child
answers, so the games test reading, not listening.
