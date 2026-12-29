# PadhaiPal maths games

Two static browser games, each one HTML file plus its audio:

| Game | Link | Straight to one activity |
|---|---|---|
| पढ़ाईपाल गणित (coins) | `/ganit/?id=<student id>` | add `#hop` `#train` `#ladder` `#bus` `#balloons` `#race` `#sport` `#guna` `#bhaag` `#battle` `#shop` `#avatar` |
| आम बाज़ार (mangoes) | `/mango/?id=<student id>` | add `#tokri` `#jodo` `#ghatao` `#guna` `#bhaag` `#chart` `#taraju` |

Links with no id, or `id=test`, count as test links. Challenge links (`#vs=...`, `#live=...`) carry no id either, and count as real use by `(friend link)`.

Vercel project: `padhaipal-maths`, root directory `maths-games`. Env vars `POSTHOG_KEY` and `POSTHOG_HOST`; without both, analytics is off.

## Levels and coins

Every game has its own level: ₹1, 2, 5, 10, 20, 50, 100, 200, 500 per answer right first time (`PAYS`). 4 of 5 right first time moves that game up one level, and each level has harder questions. A child can go back to any level already reached. Mango Market uses the same purse (localStorage `padhaipal_maths_v1`); its numbers stay under 100, so its questions stop getting harder at about ₹10.

The race and the sports set their rivals from the child's own recent speed, nudged after every result (one step up after a win, two down after a loss) so the child wins about 2 in 3.

## Live battles

`api/room.js` is a small Vercel Function (Mumbai). Both phones poll it once a second; a room lives 15 minutes in Vercel's Runtime Cache. No names or student ids are sent. `#live=<room>` joins a room.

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
| `battle_start` / `battle_complete` | a battle with a friend (`kind`, `level`, `mode` = `same_phone`, `live`, `link_new`, `link_reply`; `won`, `secs`) |
| `battle_share` | the WhatsApp challenge button is pressed |
| `race_kind` / `race_car` | the child picks a kind of race (`kind`) / a racer (`car`) |
| `game_tier_up` | a game moved up a level (`level` 1–9) |
| `sport_kind` / `sport_answer` | a sport is picked (`kind`) / an answer in it (`ok`, `late`, `secs`) |
| `avatar_who` / `avatar_buy` | the child picks who they are / buys something to wear (`item`, `price`) |
| `quiz_start` / `quiz_answer` | Mango quiz mode starts / an answer (`right`) |
| `shop_buy` / `badge_unlocked` | something bought (`item`, `price`) / a badge won (`badge`) |
