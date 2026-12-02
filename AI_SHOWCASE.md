# AI Showcase — Stone Age Toss

## The workflow
1. **Muse (Meta AI agent)** built the game from a concept brief: a physics
   slingshot game with 10 levels, scoring, and stars. It wrote the code,
   designed the levels, and verified every level winnable headlessly with
   the game's own test API.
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

## Why this workflow matters
Two different AI agents with different strengths — one building, one
reviewing — caught bugs a single pass missed, and the human stayed in
charge of taste: theme, difficulty feel, and the final call on every
change. The whole project was built without a PC, from a tablet.
