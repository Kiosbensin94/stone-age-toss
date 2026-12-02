# Stone Age Toss

A prehistoric physics throwing puzzle — hurl a rough stone across a
sunset jungle valley, ride the wind, and bonk it off a scary dinosaur.
10 handcrafted levels, from a gentle first hunt to a final gauntlet of
ravines, moving beasts, and strong wind.

## How to run

No build step, no dependencies, no network needed.

- **Double-click `index.html`** in any modern browser, or
- Serve the folder statically, e.g. `python3 -m http.server` then open
  `http://localhost:8000`.

## How to play

- **Aim** — press and drag **from the stone** (mouse or touch). Pull back
  like a slingshot: the pebble trail previews the flight, and the ring
  around the stone shows power (leaf green → amber → red).
- **Throw** — release to launch. The stone flies with gravity, bounces off
  rocks, floors, and ledges, and is pushed by the wind, tumbling as it
  goes and kicking up dust.
- **Win the level** — land the stone on the beast. Closer to
  the center of the beast scores more.
- **Limited throws** — each level gives you 3–5 throws. Run out and the
  level restarts.
- **Stars** — finish in 1 throw for 3 stars. Score comes from accuracy,
  throws left over, and speed.
- **Progress saves automatically** — best total score, stars, and unlocked
  levels are kept in your browser (localStorage).

## Controls

| Input | Action |
|---|---|
| Drag from stone + release | Aim and throw |
| `R` | Retry current level |
| `M` | Mute / unmute sound |
| `Esc` | Back to menu |
| `Enter` | Start level (on the intro card) |

## Levels

1. **First Hunt** — open field, no wind. Learn the arc.
2. **Over the Ridge** — arc high over a ridge.
3. **Running Prey** — the beast slides side to side. Time it.
4. **Twin Beasts** — one on the ground, one on a ledge. Either wins.
5. **The Ravine** — thread the stone through a narrow gap.
6. **Storm Ridge** — strong wind, beast on a ledge.
7. **The Pit** — the beast waits in a pit. Drop in from above.
8. **Cliff Top** — a high cliff, a big arc.
9. **Double Hunt** — ridge + moving beast + wind.
10. **The Great Hunt** — ravine + moving beast + headwind.

## Tech notes

- Plain HTML + CSS + JavaScript, single `<canvas>`, fixed-timestep physics
  (120 Hz substeps), circle-vs-rectangle collision with restitution.
- Sound is synthesized live with the WebAudio API — low wooden knocks,
  earthy thuds, and a warm drum win jingle. No audio files.
- Works with mouse and touch; layout is responsive for desktop, tablet,
  and phone in either orientation.
- All art is drawn in code — sunset jungle, volcano, stone, dinosaurs.
  Original game — no third-party assets.
