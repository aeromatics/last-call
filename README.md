# Last Call

A fast prediction game for an event booth, set in a night market. One night lasts about 75 seconds.

Raccoons run through the alleys towards eight food stalls. Tap the stall you think each one will reach. Call it early for up to three times the points, or wait for certainty and risk the blackout, when you must rely on memory. Leave the cats alone.

Three times a night the clock stops and you pick one of three cards, so the cards and special rounds change from night to night. From the third round the raccoons also cheat: two runners swap places, one turns back at the last moment, one dresses as a cat, or the stalls change places in the dark. Night vision after eight in a row, ranks and twelve market jobs give a solo player something to chase.

The first game starts with three short practice runs. The picture stops, the right stall is ringed, and nothing goes on until the player taps it. A wrong tap costs nothing, and the practice can be skipped. The game is in English and Chinese. It follows the browser's language, and a button at the top changes it.

## Run it

There is nothing to install. Open `index.html` in a browser, or in WebStorm open `index.html` and pick a browser icon in the top right corner of the editor.

The page loads two fonts from Google Fonts. Offline it falls back to system fonts.

## Second monitor

Open `scores.html` in the same browser as the game, drag that window to the second monitor and press `F11`. It updates within a second of a player saving a score. Staff can press **Clear today** twice to empty the list.

## Controls

- Mouse or touch: tap a stall
- Keyboard: `1` to `8`, and `1` to `3` to pick a card

## Why it suits a booth

It was made for a queue at a Cloud9 event stand: one player at a time, a crowd that can shout the answer, and a score screen that gives people a reason to come back.

- One night takes about 75 seconds, so a queue keeps moving
- The rules fit in one sentence
- It works on a phone, a touch screen or a laptop
- It gets harder after a perfect round and easier after a miss
- After 25 idle seconds on the results screen it returns to the title, which plays a silent demo
- Today's high scores with three initials stay in that browser, with no network needed
- `scores.html` is a live score screen for a second monitor

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page structure and text |
| `style.css` | Layout and colours |
| `game.js` | Paths, rules, sound and drawing |
| `scores.html` | Live score screen for a second monitor |
| `autotest/` | Plays the game and reports to Telegram |
| `docs/METHODOLOGY.md` | How it was made |
| `AI_SHOWCASE.md` | How Junie in WebStorm was used, step by step |

All artwork is drawn in code and all sound is generated in the browser. Fonts: Lilita One and Nunito, SIL Open Font License.

## License

MIT. See `LICENSE`.
