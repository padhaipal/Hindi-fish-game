# PadhaiPal maths games

Two static browser games, each one HTML file plus its audio:

| Game | Link | Straight to one activity |
|---|---|---|
| पढ़ाईपाल गणित (coins) | `/ganit/?id=<student id>` | add `#hop` `#train` `#ladder` `#bus` `#balloons` `#race` `#guna` `#bhaag` `#shop` |
| आम बाज़ार (mangoes) | `/mango/?id=<student id>` | add `#tokri` `#jodo` `#ghatao` `#guna` `#bhaag` `#chart` `#taraju` |

Links with no id, or `id=test`, count as test links.

Vercel project: `padhaipal-maths`, root directory `maths-games`. Env vars `POSTHOG_KEY` and `POSTHOG_HOST`; without both, analytics is off.

## Events (PostHog)

Every event has `game` (`ganit` or `mango`), `activity` (`hop`, `jodo`, ...), `child` and `test_link`.

| Event | When |
|---|---|
| `game_open` | the page opens |
| `game_time` | every 10 s while visible (`seconds` = 10) |
| `game_start` / `game_complete` | an activity is started / finished |
| `round_complete` | a question is solved (`first_try` true or false; `level` for frog hop) |
| `answer_wrong` | a wrong answer |
| `race_answer` | an answer in the race (`ok`, `secs`; `level` when wrong) |
| `race_kind` / `race_car` | the child picks a kind of race (`kind`) / a racer (`car`) |
| `game_tier_up` | a whole Ganit game right first time: ₹2 answers, harder questions |
| `quiz_start` / `quiz_answer` | Mango quiz mode starts / an answer (`right`) |
| `shop_buy` / `badge_unlocked` | something bought (`item`, `price`) / a badge won (`badge`) |
