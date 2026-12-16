---
name: stats
description: Report how Topo Heli is used (visitors, games per map, finish rates, scores, Basislijst times, countries, devices, per week) from the GoatCounter statistics. Use when the user asks about traffic, players, scores, how often a map is played or whether a change made a difference.
---

The live site sends anonymous events to GoatCounter (`src/stats.ts`, site `rednoos`):
`start/<map>[+physical|+list|+discover]` at each game, `finish/<map>/<score range>` when time is up,
`finish/<map>+list/<minutes>` when a Basislijst game is done, plus `language-on-load/<lang>`,
`language/<lang>`, `feedback`, `map-request` and `share`. The test site sends nothing.

## Run the report

```sh
npm run stats                                  # everything since 2026-11-02
npm run stats -- --since 2026-12-01 --until 2026-12-31
```

`tools/stats.mjs` downloads GoatCounter's CSV export (one row per event, with a session id) and
prints sessions, a per-week table, games per map and mode (started, finished, finish %, score
ranges or times), other events and heavy sessions. It reuses the last export
(`.cache/goatcounter-export.csv.gz`) when it is under an hour old; `--fresh` forces a new one.

The API key is in `.cache/goatcounter-token` (Read statistics + Export, gitignored). Never print it,
never put it in a command line, a commit or the chat. If the file is missing, ask the user to
create a key in GoatCounter (User → API) and save it there themselves.

## Reading the numbers

- **Raw data starts 2026-11-02** (when individual pageview logging was switched on). Earlier
  months exist only as dashboard totals: `GET /api/v0/stats/total` and `/stats/hits` with
  `start`/`end` as RFC 3339 times. Those count **unique visitors per path** (per ~8 hours), not
  events: five games on one map count once, and finishes spread over score ranges count once per
  range, so "finished" can exceed "started". Use them only for visitors per day and for October.
- **Sessions** are a hash of IP + browser and last at most a day. No returning visitors can be
  seen (no cookies, by design). A classroom of identical school devices behind one IP can merge
  into one "session": check the heavy sessions before drawing conclusions from a map's scores
  (26 Nov 10:15: two classroom sessions played Europe 38 times; one of them, NL-ZH, scored 0-4
  13 times, which is almost all of Europe's low scores).
- **Scores are ranges** (0-4, 5-9, 10-19, 20-29, 30-49, 50+) and times whole minutes, as sent: no
  exact high scores or best times. The script already handles exact numbers if the game starts
  sending them (ideas in IDEAS.md, section Statistics).
- **Not finished** = back to the menu or tab closed; nothing is sent for that yet.
- Discover has no end screen, so only its starts are counted.
- The user's home IP is filtered out in GoatCounter: their own testing at home is not in the data
  (testing elsewhere, e.g. on mobile data, can be). Tablets at 800 px with an old Chrome (117, 114)
  and no game are bots or link previews.
- Export limits: one export per hour, and a failed request counts too. When rate-limited the script
  says so and uses the last file. Polling: `GET /api/v0/export/<id>` until `finished_at`.

Answer with the few numbers that matter for the question, the period they cover and the caveats
above that apply; show the per-week table when the user asks about trends.
