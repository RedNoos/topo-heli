# Topo Heli

Browser topography game: fly a helicopter to named places on a map. Vite 6 + TypeScript + Canvas 2D,
no framework. Maps: Serbia (Kosovo as part of Serbia; whole country + 6 region maps), the Netherlands
(whole country + 4 landsdeel maps (Noord, Oost, West, Zuid) + 12 province maps), Germany (whole country + 13 region maps: the Länder, city states
inside the Land around them), Finland (whole country only; Lambert projection), New Zealand (whole country only; the
Chatham Islands as an inset), Poland (whole country only), the United States (two whole-country maps: the 50
states and their capitals plus Washington, D.C., and `usa-topo`, a regular map with cities, rivers, lakes,
mountains and regions; Alaska and Hawaii as insets) and Europe (with countries, seas and ranges
as targets; Basislijst mode = the SLO basislijst topografie of Europe). UI in English, Dutch, German, Polish, Serbian Latin and
Serbian Cyrillic.

Live at https://topoheli.com/ (custom domain, registered at Porkbun; public repo RedNoos/topo-heli;
the old https://rednoos.github.io/topo-heli/ redirects there). Every push to `main`
deploys via `.github/workflows/deploy.yml` (GitHub Pages).
Test site for playtesters: https://topoheli.com/test/, built from the `test` branch (push a feature
branch there with `git push --force origin <branch>:test`). Each deploy builds both branches; the
test build (`npm run build:test`, Vite mode `test`, see `src/env.ts`) has its own localStorage
prefix `topo-heli-test:`, no statistics, noindex and a TEST label. Locally: `npm run dev:test`
→ http://localhost:5181/.

## Working agreements

- **Test locally first; push only when the user says "push".** Commit locally after each finished
  change; after a push, wait for the Pages run (`gh run watch`) and report the result.
- Commits use the GitHub noreply address of RedNoos (already the repo's `user.email`); never a work email.
- The user tests on desktop and phone: dev server `npm run dev:lan` → http://localhost:5180/ and
  http://<LAN-IP>:5180/. Keep it running in the background.
- Every UI text in all six languages (see i18n below). Answer the user in the language they write in.
- Check UI changes on desktop and phone with `npm run shots` before reporting them done.

## Skills

`.claude/skills/`: `deploy` (push + Pages run), `check-ui` (screenshots + playtest), `add-text`
(texts in six languages), `rebuild-data` (data builds in the right order, with checks),
`compare-main` (prove a refactor changes nothing: UI snapshots and rebuilt data against `main`),
`stats` (usage report from GoatCounter: `npm run stats`, key in `.cache/goatcounter-token`).

## Layout

- `src/main.ts`: state machine (menu, playing, paused, over), HUD, controls, main loop; the game mode
  (`GameMode`: free, list = Basislijst, discover) and the physical option.
- `src/menu.ts`: the menu (map buttons, sub-map list, mode, options, how-to, best score, language picker).
- `src/over.ts`: the end screens.
- `src/storage.ts`: localStorage (`topo-heli:*`, prefix from `src/env.ts`): stored choices, best scores.
- `src/flags.ts`: flags as inline SVG.
- `src/game.ts`: game state, target picking (levels, "Alles vinden"/practice mode), found rules.
- `src/targets.ts`: target kinds (city, mountain, lake, river, area, landmark) and distances.
- `src/renderer.ts`: canvas drawing (map layers as Path2D in km coordinates, targets, minimap).
- `src/config.ts`: all gameplay tuning (times, radii, river follow length, area depth, ...).
- `src/sleigh.ts`: Christmas easter egg (20–26 December; `?sleigh` / `?sleigh=0` forces it): Santa's
  sleigh instead of the helicopter; sleigh bells at each find and Santa's "ho ho ho" at a new level
  (`src/assets/*.mp3`, CC0 recordings from Freesound).
- `src/i18n.ts`: UI texts. `en` defines the keys; `nl`, `de`, `pl` and `srLatn` must have all of them.
  Serbian is written once in Latin and transliterated to Cyrillic (tags, `{params}` and `&entities;`
  are skipped, so pass untranslatable names such as *basislijst topografie* as a `{param}`).
  English is British; `enUS` overrides the few texts spelled differently in American English,
  used when the browser's first language is `en-US` (`?en=us` / `?en=gb` forces one). Prefer
  wording that is the same in both.
- `src/feedback.ts`: Tally feedback forms, one per language (script loaded on first click).
- `src/stats.ts`: GoatCounter events (production only).
- `src/maps/index.ts`: map definitions (`MapDefinition` in `src/maps/types.ts`); province maps come
  from `src/maps/nl-provinces.json`, Serbian region maps from `src/maps/rs-regions.json`, German
  ones from `src/maps/de-regions.json`. A map's files are found by `files(id)` (globs over
  `src/maps/<id>/`); maps with names in another language get their per-language name tables
  (`names.<lang>.json`) as `loadNames` (Europe's are hand-made, the others come from `data/*.json`).
- Generated data (do not edit by hand): `src/maps/<id>/{geo,cities,physical}.json` (except
  `serbia/cities.json` and `europe/cities.json`, curated), `germany/names.*.json`, `nl-provinces.json`, `rs-regions.json`,
  `de-regions.json`.

## Data builds

Order: `npm run build:map` → `npm run build:places` → `npm run build:physical`
(`build:physical -- provinces` rebuilds only the province files; it also writes the `areas` flags
into `nl-provinces.json`, so always run it after `build:places`; `-- regions` / `-- de-regions`
rebuilds only the Serbian / German region files).

- Sources: Natural Earth, CBS/PDOK (Dutch provinces, municipalities), OpenStreetMap via Overpass,
  GeoNames. Downloads are cached in `.cache/`. Overpass goes through `scripts/overpass.mjs`, which
  stores each answer with its query and asks again when the query changes.
- Curated input in `data/`:
  - `netherlands-cities.json`: Dutch places; `level` ≤ 2 = the 60 basislijst places (`core`).
  - `province-lists.json`: per province the well-known places added in "Alles vinden"
    (from TopoSite, up to 20 places, Flevoland 12).
  - `finland.json`: the 60 listed Finnish places (with 40 physical `core` names: 100), renames
    (Åland keeps Swedish names) and translations; other Serbian names are transcribed
    (`finnishToSerbian` in `scripts/serbian.mjs`).
  - `new-zealand.json`: the 60 listed NZ places (with 40 physical `core` names: 100), places
    left out and translations; Serbian names of Māori places are transcribed (`maoriToSerbian`).
  - `poland.json`: the 60 listed Polish places (with 40 physical `core` names: 100; no official
    list exists) and translations; other Serbian names are transcribed (`polishToSerbian`).
  - `usa.json`: Serbian names (and Dutch, German, Polish where they differ) of the US states and
    capitals; the capitals come from Natural Earth, the states (`zones` in `data/physical/usa.mjs`)
    from its admin-1 regions. The states are in every game (`physicalAlways`), no physical option.
  - `usa-topo.json`: the regular US map (`usa-topo`, a sub-map of `usa`): its 60 listed cities (with 40
    physical `core` names: 100), renames, excluded suburbs and translations (Serbian for whatever
    OSM `name:sr` lacks). Cities and physical data come from Natural Earth (`data/physical/usa-topo.mjs`).
  - `germany.json`: the 60 listed German places ("Find them all", with 40 physical `core` names
    in build-physical: 100), OSM name fixes, and English/Dutch/Serbian (Latin) names; other Serbian
    names come from OSM `name:sr` or are transcribed (`germanToSerbian`).
- `scripts/provinces.mjs`: province settings (CBS name, capital, `minPop`, `time`, `skipPhysical`),
  the Dutch landsdelen (`NL_REGIONS`: provinces, islands of other provinces such as Texel, extra
  level-1 `capitals`; built like provinces, listed first in `nl-provinces.json`),
  the Serbian regions (`SERBIA_REGIONS`: districts, capital, name key) and the German ones
  (`GERMANY_REGIONS`: Länder, capital, name key). Serbian region places are split from
  `serbia/cities.json`; region physical data is cut from the country's.
- `scripts/insets.mjs`: far-away parts moved closer at build time: shifted (the Chathams) or
  re-projected and scaled (Alaska at 0.4×, Hawaii); all three builds move the raw source data,
  `geo.json` gets the frames (`insets`) the renderer draws.
- `scripts/build-physical.mjs` with its per-map configs in `data/physical/<map>.mjs`: rivers, lakes,
  mountains, `zones` (areas), `landmarks`, `lines`, `waterAreas` and `core` (basislijst names). Europe is built from Natural
  Earth instead of Overpass (`naturalEarth: true`, `buildNaturalEarth`): countries from its
  `geo.json` (`countries[].a3`), seas, rivers, ranges and regions. mapshaper gotchas: a field
  called `name` clashes with its `name=` option; attribute-less output is a GeometryCollection.

## Testing

- `npm run build` (tsc + vite) must pass.
- `npm run playtest -- --map <id> --mode free|physical|list`: plays a map through by teleporting to
  each target; reports targets that cannot be found and page errors.
- `npm run shots -- --map <id> --mode ... --lang nl|en|en-US|de|pl|sr-Latn|sr-Cyrl`: menu, game and end
  screen on desktop and phone into `.shots/` (gitignored). Read the PNGs to check. Modes as for
  playtest plus `discover` / `discover-physical` (a `hover` shot instead of the end screen).
- `npm run snapshot -- --out <file>`: the menu, HUD and end screen as text for maps × modes ×
  languages (random parts blanked out); diff two runs to prove a change keeps the UI the same
  (`TOPO_URL` for another server; see the compare-main skill).
- In the dev build `window.__game()` and `window.__renderer()` expose the live game for scripts.

## Conventions

- LF line endings everywhere (`.gitattributes`, `.editorconfig`).
- Match the surrounding style: short doc comments on exported things, no framework, no new
  dependencies without asking. Physical data loads lazily (only when its mode is on).
