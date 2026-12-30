# How Last Call was made

## Idea

Fans at an event have about a minute. The game tests one skill, reading movement and predicting where it ends, without needing any esports knowledge.

## Fairness rule

The lights only go out after every runner has passed its last turn. A player who waits has always seen enough to be right. A player who calls early is choosing the risk. The first rounds show more of the final stretch.

The tricks follow the same rule. Each one is announced when the round starts. A swap always ends more than half a second before the lights go out. Stalls that move in the dark stay lit and never cover each other, so they can be followed.

## Who did what

The first version of the code, the artwork code, the automatic tests and the English text were written with Claude, an AI assistant, from the entrant's direction. The entrant played each version, decided what was wrong with it, and chose what to change.

The entrant wrote or changed these himself in WebStorm:

- The message for tapping a cat's stall
- The hint shown while the animals run ("Heads up!")

## JetBrains tools

The project was opened and edited in WebStorm. Junie, the JetBrains coding agent, was used on 25 and 28 December 2026. The first session had two steps.

1. **Review, with no edits allowed.** Junie read `index.html`, `style.css` and `game.js`, then listed six bugs and three ideas for helping first-time players. Each bug was checked against the code, and all six were real.
2. **A chosen set of changes.** Four bugs were fixed and one idea was added. Two reports were left alone on purpose: a short delay that stops accidental taps, and a storage failure that is very unlikely.

| Junie found | What changed |
| --- | --- |
| "Streak" showed the multiplier | The label is now "Bonus" |
| The Busy Night card did nothing in a Rush Hour round | The extra raccoon now appears |
| The 60-second clock ran slow on a slow computer | Long frames are split into short steps |
| The Slow Motion card overstated its effect | The card text is now correct |
| New players did not know when to tap | A hint appears in the first three rounds |

Junie could not run the code, so its changes were checked with the automatic tests, which passed 14 out of 14 on the entrant's computer. The tricks were added later, on 26 December 2026. On 28 December Junie reviewed them on its own, found five fairness bugs and fixed them in `game.js`. The full story, with measurements, is in `AI_SHOWCASE.md`.

## Testing

`autotest/` opens the game in a real browser at desktop and phone sizes. It checks scoring, misses, the keyboard, every stall, cards, saved scores and the second screen, and plays 25 fast nights. It can run by itself whenever a file changes and send the result to Telegram.

## Playtesting

Most playtesting was done by the entrant. On 30 December 2026 a few of his friends tried the game on their own phones. Two said they did not know how to play, and one of them had not read the rules. The three practice runs and the Chinese version were added that day with Claude because of this. No friend has reported back on the new version yet.

The entrant's own notes led to these changes:

- The game ended in the middle of a round without warning. Now the current round becomes a double-points last call.
- By the second game it felt flat, because players only watched and waited. Early calls, cards, special rounds, ranks and jobs were added, to give the player a choice each round and a goal for the next game.
- He would play a few nights but not many, because every round asked for the same thing. Three tricks were added: runners that swap places, a raccoon that turns back, and stalls that move after the blackout. Every special round now appears once before any repeats, unless the player holds the Gold Rush card, which adds extra gold rounds.
- It was unclear when tapping was allowed. The instructions and the hint now say so.
