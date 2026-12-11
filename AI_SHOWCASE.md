# AI Showcase — Stone Age Toss

How a two-agent workflow (one builder, one reviewer) plus a human with
final say shipped a booth-ready game — entirely from a tablet, no PC.

## The workflow

1. **Muse (Meta AI agent)** built the game from a concept brief: a
   physics slingshot game with 10 levels, scoring, and stars. It wrote
   the code, designed the levels, and verified every level winnable
   headlessly with the game's own test API (`window.UT.simulate`).
2. **JetBrains Junie (JetBrains AI agent, Junie Lite)** then did an
   independent review pass of `index.html`, `style.css`, and `game.js`,
   with one rule: find and fix real bugs, don't change level layouts,
   scoring, or star rules.
3. **Junie found and fixed 3 real bugs** in `game.js`:
   - the score used a hardcoded target radius (40) instead of the
     target's real radius;
   - a physics accumulator was not reset between throws;
   - the physics step timing was off by one step.
4. **Muse re-verified** all 10 levels after Junie's fixes: every level
   still winnable, with identical winning-throw counts to the pre-review
   build — proof the fixes were safe.
5. Muse recorded the demo video (real mouse-drag playthroughs), and the
   human teammate playtested all 10 levels on a tablet, chose the
   prehistoric theme, and asked for the scary T-Rex target.

## Timeline

| Date (2026) | What happened |
|---|---|
| 2 Dec | Game built (10 levels, physics, scoring, stars). Junie review pass: 3 real bugs found and fixed. Winnability re-verified — identical win counts before/after. Submitted to Devpost. |
| 4 Dec | Booth layer added for the Event Mini Game category: local top-10 leaderboard (no Wi-Fi, no login), one-tap Next Player handoff, 60 s idle auto-reset on the results screen. |
| 6 Dec | Slingshot moved right (x 90 → 170) after tablet playtesting showed touch play was cramped at the left edge. All 10 levels re-verified winnable. |
| 11 Dec | Maximization patch, in two verified batches (details below). Demo redeployed after each batch. |

## The 11 Dec maximization patch

An audit pass (Muse, judging the game as a booth queue and as a
judge would) found real gaps, including a fairness bug a playtest had
missed: the leaderboard recorded the player's **all-time** star record
instead of the stars from that run, so the second player inherited the
first player's stars. The patch shipped in two batches, each verified
before deploy:

**Batch A — booth flow**
- Attract mode: 9 s idle on the title starts a self-playing demo
  (ghost drag, stone arcs, bonks the beast) with a pulsing TAP TO PLAY;
  any tap returns to the title.
- Instant start: Play drops straight into level 1 with a non-blocking
  hint banner — first throw in under 5 seconds. Intro cards remain
  only on levels that introduce a new mechanic.
- Leaderboard fairness: per-run stars, exactly one entry per run
  (replaying the final level updates the same entry), optional
  3-letter initials.
- 90 s global idle reset from any screen, not just the results.
- Tablet input: grab radius scales with display size, and a relative
  drag can start anywhere in the left half of the arena so the finger
  never covers the stone.

**Batch B — polish**
- A caveman thrower character (idle bob, leans into the drag, follows
  through, celebrates the bonk) — the stone no longer floats alone.
- Ambient synth music (hand-drum + flute, starts on first interaction,
  respects mute), a dino roar on hit, star chimes.
- Per-level sky palettes: the hunt travels from afternoon to a starry
  night by level 10.
- Final levels (8–10) score ×1.5 — this was the "What's next" promise
  in the original submission, now implemented. Time bonus is counted
  honestly from level start (8 s grace). Leaderboard storage key was
  bumped to v2 so old-formula scores never mix with new ones.
- Trajectory preview shortened to the first ~75% of the flight, so
  static levels take aim instead of dragging until the dots touch.

## Verification, with numbers

Every change was checked against the same winnability grid
(angle 5–85° × power 0.10–1.00, simulated with the game's own physics
via `window.UT.simulate`). Winning-throw counts per level were
**identical before and after Junie's review, and identical again after
both December patches** — the physics never changed, only the booth
layer, input, scoring, and presentation around it:

- Coarse grid (2 Dec, pre/post Junie): 458 / 144 / 445 / 452 / 73 /
  85 / 78 / 61 / 144 / 49 winning combinations per level.
- Fine grid (11 Dec, pre/post patch): 2387 / 800 / 2360 / 2487 / 490 /
  486 / 432 / 352 / 721 / 357 — total 10,872 winning combinations,
  every level comfortably winnable.

A headless smoke test also walks the booth flow end to end: title →
attract demo → tap to exit → Play → first throw → leaderboard entry
recorded once with this run's stars → initials → Next Player reset →
tablet-viewport touch drag, with zero console errors.

**Honest ordering note:** Junie reviewed the 2 Dec build, not the final
code. The booth layer (4 Dec), touch fix (6 Dec), and maximization
patch (11 Dec) came after the review and were verified by Muse with
the same grid method Junie's fixes were checked against. We did not
re-run Junie on the final code: its login session does not survive VM
restarts (see below), and the free tier was better spent on the
original review.

## Human decisions

The human stayed in charge of taste and the final call:

- chose the Stone Age theme and asked for a **scary** T-Rex target;
- playtested on a tablet and reported touch play felt cramped at the
  left edge (→ slingshot moved, 6 Dec);
- set the difficulty feel: fair first, skill second (→ trajectory
  preview shortened only to 75%, never removed);
- approved each patch batch and the "maximize everything before the
  deadline" direction;
- ruled out paid shortcuts: no Junie API key (usage-based billing),
  free tier only.

## Real constraints

- **No PC.** The whole project — development, testing, recording,
  submission — was done from a tablet plus a cloud VM, chatting with
  the agents.
- **Junie's login kept dying.** Its session token lives outside the
  persistent home directory, so every VM replacement forced a fresh
  manual-code login with a ~30-second code lifetime. Each Junie result
  was banked to disk immediately and re-verified before continuing.
- **Free tier only.** Junie Lite, no API key, no paid services; the
  game itself has zero external requests and runs offline once loaded.

## Why this workflow matters

Two different AI agents with different strengths — one building, one
reviewing — caught bugs a single pass missed (Junie's 3 physics/score
bugs; the later audit's leaderboard fairness bug). Verification was
never vibes: the same winnability grid ran before and after every
change, so "still winnable, identical counts" is a measured fact, not
a claim. And the human stayed in charge of taste: theme, difficulty
feel, and the final call on every change.
