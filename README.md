# Stone Age Toss

A prehistoric physics throwing puzzle — hurl a rough stone across a
jungle valley, ride the wind, and bonk it off a scary dinosaur.
10 handcrafted levels, from a gentle first hunt to a final gauntlet of
ravines, moving beasts, and strong wind. Built for a convention booth:
attract mode, a local top-10 leaderboard, and one-tap handoff between
players — no Wi-Fi, no login, works offline once loaded.

**Play it:** https://kiosbensin94.github.io/stone-age-toss/

## How to run

No build step, no dependencies, no network needed.

- **Double-click `index.html`** in any modern browser, or
- Serve the folder statically, e.g. `python3 -m http.server` then open
  `http://localhost:8000`.

## How to play

- **Aim** — press and drag back like a slingshot (mouse or touch). You
  can grab the stone, or start the drag anywhere in the left half of
  the arena — handy on a tablet so your finger never covers the stone.
  The pebble trail previews the first part of the flight, and the ring
  around the stone shows power (leaf green → amber → red).
- **Throw** — release to launch. The stone flies with gravity, bounces
  off rocks, floors, and ledges, and is pushed by the wind, tumbling
  as it goes and kicking up dust. Your caveman leans into the drag and
  celebrates the bonk.
- **Win the level** — land the stone on the beast. Closer to the
  center of the beast scores more.
- **Limited throws** — each level gives you 3–5 throws. Run out and
  the level restarts.
- **Stars & score** — finish in 1 throw for 3 stars. Score comes from
  accuracy, throws left over, and a time bonus counted from level
  start. Levels 8–10 score ×1.5.
- **Progress saves automatically** — best total score, stars, and
  unlocked levels are kept in your browser (localStorage).

## Booth mode

- **Attract mode** — leave the title screen idle for 9 seconds and the
  game demos itself: ghost drag, stone arcs, beast bonked, pulsing
  TAP TO PLAY. Any tap returns to the title.
- **Instant start** — Play drops straight into level 1 (first throw in
  under 5 seconds); hint banners never block play.
- **Leaderboard** — every finished run lands on a local top-10 board
  shown on the title and results screens, with optional 3-letter
  initials. Stars recorded are from that run only.
- **Next Player** — one tap on the results screen hands the game to
  the next person in line with a clean score.
- **Idle reset** — 90 seconds without input anywhere returns the
  cabinet to the title screen (60 seconds on the results screen).

## Controls

| Input | Action |
|---|---|
| Drag back + release | Aim and throw (from the stone, or anywhere in the left half) |
| `R` | Retry current level |
| `M` | Mute / unmute sound |
| `Esc` | Back to menu |
| `Enter` | Start level (on the intro card) |

## Levels

The sky travels from afternoon to a starry night as you advance.

1. **First Hunt** — open field, no wind. Learn the arc.
2. **Over the Ridge** — arc high over a ridge.
3. **Running Prey** — the beast slides side to side. Time it.
4. **Twin Beasts** — one on the ground, one on a ledge. Either wins.
5. **The Ravine** — thread the stone through a narrow gap.
6. **Storm Ridge** — strong wind, beast on a ledge.
7. **The Pit** — the beast waits in a pit. Drop in from above.
8. **Cliff Top** — a high cliff, a big arc. (×1.5 score)
9. **Double Hunt** — ridge + moving beast + wind. (×1.5 score)
10. **The Great Hunt** — ravine + moving beast + headwind. (×1.5 score)

## Tech notes

- Plain HTML + CSS + JavaScript, single `<canvas>`, fixed-timestep
  physics (120 Hz substeps), circle-vs-rectangle collision with
  restitution.
- Sound is synthesized live with the WebAudio API — wooden knocks,
  earthy thuds, a dino roar, a drum win jingle, and a soft ambient
  drum-and-flute loop. No audio files.
- Works with mouse and touch; layout is responsive for desktop,
  tablet, and phone in either orientation.
- All art is drawn in code — jungle valley, volcano, caveman, stone,
  dinosaurs. Original game — no third-party assets, zero external
  requests at runtime.
- Every level is verified winnable headlessly with the game's own
  test API (`window.UT.simulate`) over a grid of angles and powers.
  See [AI_SHOWCASE.md](AI_SHOWCASE.md) for the build/review workflow
  and the verification numbers.
