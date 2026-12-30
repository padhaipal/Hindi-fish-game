# PadhaiPal maths games

Static browser games, each one HTML file plus its audio:

| Game | Link | Straight to one activity |
|---|---|---|
| पढ़ाईपाल गणित (coins) | `/ganit/?id=<student id>` | add `#hop` `#train` `#ladder` `#bus` `#balloons` `#raaz` `#race` `#sport` `#guna` `#bhaag` `#battle` `#shop` `#avatar` |
| आम बाज़ार (mangoes) | `/mango/?id=<student id>` | add `#tokri` `#jodo` `#ghatao` `#guna` `#bhaag` `#chart` `#taraju` |

Links with no id, or `id=test`, count as test links. Challenge links (`#vs=...`, `#live=...`) carry no id either, and count as real use by `(friend link)`.

Vercel project: `padhaipal-maths`, root directory `maths-games`. Env vars `POSTHOG_KEY` and `POSTHOG_HOST`; without both, analytics is off.

## The maths games in English

`/en/` links to both: `/maths/` is ganit and `/mango-market/` is Mango Market, with the same `#` links and `?id=`. The build makes them from the Hindi pages with `lang/english-maths.mjs` and the text in `lang/english-maths-text.json` (plus `english-text.json` for shared parts), so change the Hindi page first. If new Hindi text has no English, the build stops and names it. The purse, levels and avatar are shared with the Hindi versions on the same phone. There are no English recordings: the phone's own English voice speaks. In PostHog `game` is `maths` or `mango-market`.

## Hindi and English races and battles

`/hindi/` and `/english/` (add `#race` `#sport` `#battle` `#shop` `#avatar`, and `?id=<student id>`) are the same race, sports, one-phone battle, avatar and shop with letters and words instead of sums. Every question can be answered by reading; the question and each tapped answer are also spoken, from a recording in `lang/audio/` if there is one, else by the phone's own voice. Each has its own purse. The build makes them from `site/ganit/index.html` with `lang/make.mjs`, so a fix to those shared parts reaches all three; if ganit changes in a way the script does not expect, the build stops with a message.

- `lang/hindi.js`, `lang/english.js`: words, pictures, look-alike letters and words (the wrong answers), and the odd-one-out rules. Add words here.
- `lang/questions.js`: the four kinds of question (first letter, word, missing letter, odd one out) and their order: every game mixes them, easier kinds first.
- `lang/english-text.json`: the English for every Hindi label and shop item.

## Levels and coins

Every game has its own level: ₹1, 2, 5, 10, 20, 50, 100, 200, 500 per answer right first time (`PAYS`). 4 of 5 right first time moves that game up one level, and each level has harder questions. A child can go back to any level already reached. Mango Market uses the same purse (localStorage `padhaipal_maths_v1`); its numbers stay under 100, so its questions stop getting harder at about ₹10.

The race and the sports set their rivals from the child's own recent speed, nudged after every result (one step up after a win, two down after a loss) so the child wins about 2 in 3.

When a child is well ahead in a race, match or battle, the next questions come from one or two levels higher and pay that level's rate.

## Battles with a friend

Eight kinds (race, four sports, tug of war, rocket, jungle), mixing + − × ÷ with the easier signs first. The player is always blue and at the bottom, the friend red and at the top. The two never get the same questions: they use neighbouring seeds, with the same level and sign for question *n* but different numbers.

`#live=<room>.<kind>.<level>x.<seed>.<time>` is a live invite. It is good for 10 minutes, and everything the friend's phone needs is in the link. While it is open the sender can play any other game in गणित; a bar at the bottom says when the friend is ready. `api/room.js` (a small Vercel Function in Mumbai) keeps one short-lived record per player in Vercel's Runtime Cache, rewritten every few seconds, so a lookup that fails is never treated as an expired link. No names or student ids are sent.

## Events (PostHog)

Most game events also have `level` (1–9, ₹1 to ₹500). Every event has `game` (`ganit` or `mango`), `activity` (`hop`, `jodo`, ...), `child` and `test_link`.

| Event | When |
|---|---|
| `game_open` | the page opens |
| `game_time` | every 10 s while visible (`seconds` = 10) |
| `game_start` / `game_complete` | an activity is started / finished |
| `round_complete` | a question is solved (`first_try` true or false; `level` for frog hop) |
| `answer_wrong` | a wrong answer |
| `race_answer` | an answer in the race (`ok`, `secs`; `level` when wrong) |
| `battle_start` / `battle_complete` | a battle with a friend (`kind`, `level`, `type` = kind of question; `mode` = `same_phone`, `live`, `link_new`, `link_reply`; `won`, `secs`) |
| `battle_share` | the WhatsApp challenge button is pressed |
| `race_kind` / `race_car` | the child picks a kind of race (`kind`) / a racer (`car`) |
| `game_tier_up` | a game moved up a level (`level` 1–9) |
| `sport_kind` / `sport_answer` | a sport is picked (`kind`) / an answer in it (`ok`, `late`, `secs`) |
| `avatar_who` / `avatar_buy` | the child picks who they are / buys something to wear (`item`, `price`) |
| `quiz_start` / `quiz_answer` | Mango quiz mode starts / an answer (`right`) |
| `shop_buy` / `badge_unlocked` | something bought (`item`, `price`) / a badge won (`badge`) |
