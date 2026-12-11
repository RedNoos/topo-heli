---
name: compare-main
description: Prove that a Topo Heli refactor or cleanup changes nothing for the player (menu, HUD, end screens) or in the generated data, by comparing the branch with main. Use after a refactor, a move of code or config between files, or any change meant to keep behaviour the same.
---

Screenshots cannot prove "unchanged": the map behind the menu moves, so every PNG differs. Compare
text instead: `npm run snapshot` writes the menu, HUD and end screen HTML for maps × modes ×
languages, with what differs by chance blanked out (random target, end-screen names, river bar,
SVG id counters). Two runs on the same code give identical files.

## UI: snapshot the branch and main

1. Branch: the dev server on 5180 serves the working tree (start `npm run dev:lan` in the
   background if `curl -s -o /dev/null -w "%{http_code}" http://localhost:5180/` is not 200).
   Commit first, so you know what you compare.
2. `main` side by side (do not switch branches: that blocks the working tree for minutes). A worktree
   inside `.cache/` (git-ignored) finds the project's `node_modules`:
   ```sh
   git worktree add .cache/main-wt main
   node node_modules/vite/bin/vite.js .cache/main-wt --port 5190 --strictPort   # run_in_background
   ```
   Wait until `curl -s -o /dev/null -w "%{http_code}" http://localhost:5190/` gives 200.
3. Both snapshots (about 5 minutes each with the default 132 cases; run them in the background and
   keep working):
   ```sh
   npm run snapshot -- --out .shots/branch.txt
   TOPO_URL=http://localhost:5190/ npm run snapshot -- --out .shots/main.txt
   diff .shots/main.txt .shots/branch.txt | cut -c1-300
   ```
   Narrow it with `--maps serbia,nl-utrecht --modes list,discover --langs en,sr-Cyrl` (defaults:
   11 maps incl. a province, landsdeel, Serbian and German region; free, physical, list,
   discover; nl, sr-Cyrl, en). Lines are one element each: find the first differing character to
   see what changed. The tool's last line reports cases that failed or had page errors.
4. A difference is either a real change (fix it, or tell the user it is intended) or noise the
   snapshot should blank out: then extend `SNAPSHOT` in `tools/snapshot.mjs` rather than
   explaining it away each time.
5. Clean up. On Windows, stopping the background task leaves Vite's node processes running and
   the worktree folder locked; stop them by command line first (PowerShell):
   ```powershell
   Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*--port 5190*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
   Remove-Item -Recurse -Force .cache/main-wt; git worktree prune
   ```

## Data: moved or reorganised build config

- Config moved between files: load the old version (`git show HEAD:<file>`, cut out the object,
  `export default` it from a scratch `.mjs`) and the new one, and compare `JSON.stringify` of both.
- Then rebuild from the cache and check that nothing changed: `npm run build:physical -- serbia`
  (also derives the Serbian regions), `-- germany` (German regions), `-- provinces`, `-- europe`;
  `git status --short src/maps` must stay empty. A crash here may be older than your change: check
  with `git log -S` before assuming you caused it, and fix it in a separate commit.

## Also

`npm run build`, and `npm run playtest -- --map <id> --mode <mode>` on a few maps (playtests check
gameplay, which the snapshot does not). Report what was compared and how many cases matched.
