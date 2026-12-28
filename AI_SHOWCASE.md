# How AI helped build Last Call

Last Call is a one-minute booth game by KimiGod. Play it at https://aeromatics.github.io/last-call/

This page covers two sessions with Junie, the JetBrains coding agent, inside WebStorm on 25 and 28 December 2026. It also says what was done outside JetBrains tools.

The WebStorm project folder (`.idea`) and the `.aiignore` file are in this repository as supporting evidence. `workspace.xml` keeps the times of the three work periods in WebStorm, on 25 and 28 December.

## The starting point

The first playable version was written with Claude, an AI assistant, from my direction. I played each version and sent back what was wrong. The second version was dull by the second game, so I asked for a new core. That brought early calls, cards and special rounds.

By then the same assistant had written most of the code and tested it too. I wanted a second reader that had not seen it before.

## Step 1: ask for a review, not for changes

I opened the project in WebStorm and added an `.aiignore` file, so the agent would skip my test settings and private screenshots. Then I started a Junie session with this prompt:

> Read index.html, style.css and game.js. Do not change any files. This is a short browser game for a noisy event booth. Review it and list: 1. Any bugs, with the function name and how to reproduce each one. 2. Three small improvements that would make a first-time player understand the game faster. For each, say how much code it would change.

Junie returned six bugs and three ideas, each with a function name and a size estimate.

## Step 2: check every claim

I had each report compared with the code before accepting it. All six were real, but not all were worth fixing.

| Junie's report | Check | Decision |
| --- | --- | --- |
| "Streak" shows the multiplier, not the streak | Reproduced in the game | Fix |
| Busy Night adds no raccoon in Rush Hour | 240 simulated rounds, one raccoon every time | Fix |
| The 60-second clock runs slow at low frame rates | Confirmed in the code | Fix |
| Slow Motion says 20% but gives 16.7% | Confirmed in the code | Fix the text |
| Taps in the first 0.4 seconds are ignored | Reproduced in the game | Keep. It stops accidental taps |
| A score can be lost when browser storage is full | Confirmed in the code | Leave. Very unlikely at a booth |

I also took one of the three ideas: a hint on the board that tells new players when to tap.

## Step 3: give a short, exact list

The second prompt named five changes, the functions they belonged to, and what had to stay the same. Junie finished in 1 minute 26 seconds and changed two files.

![The five changes requested from Junie, and its summary](docs/img/junie-changes.png)

![The diff Junie produced](docs/img/junie-diff.png)

## Step 4: test what the agent could not

Junie said it had not been able to run the code. The automatic tests did that next. They open the real game in a browser, play it, and send the result to my phone. All 14 passed.

![Test result on the phone. The text reads: Last Call test, all passed, 14 of 14, changed files game.js and index.html, 81 seconds](docs/img/test-result.png)

Extra checks on the same changes:

- Rush Hour with Busy Night: two raccoons in all 163 simulated rounds
- The clock used exactly 3.0 seconds of game time in 3 seconds at 60, 10 and 5 frames per second

## Step 5: finish by hand

I changed the new hint to my own words in WebStorm, "Heads up!", and ran the tests again. They passed 14 out of 14.

## Second session: is the new code fair?

Three tricks were added on 26 December, after Junie's first review: runners that swap places, a raccoon that turns back, and stalls that move in the dark. On 28 December I asked two other AI assistants to criticise the game. They found two fairness bugs in the tricks. I left the code as it was, told Junie nothing about their findings, and asked for its own review. The prompt named the five functions, asked whether each trick was fair to a player who waits, and allowed no edits.

Junie answered "No" and listed five bugs. Each one was checked before anything changed.

| Junie's report | Check | Already found by the other assistants? |
| --- | --- | --- |
| A swap can end 0.30 s before the lights go out, or 0.04 s with two Short Fuse cards | Measured in the game, close to the same numbers | Yes |
| The last turn can be visible for only 0.10 s | Measured in the game, 0.10 s | No |
| Two stalls that change places cover each other halfway | Measured in the game | Yes |
| Other stalls can also overlap, and the text in the middle hides them | Measured, and seen on screen | No |
| A wrong tap before a swap ends makes the runners jump | Confirmed in the code | No |

The project's own notes promised that a swap always ends more than half a second before the lights go out. Junie compared the code with that promise and showed it was false.

The second prompt gave a limit for each fix, such as 0.55 seconds after a swap and 0.12 board widths between stalls, and listed what had to stay the same. Junie changed `game.js` and said which cases it could not measure.

![Junie's summary of its changes, the tests it ran and the cases it could not measure](docs/img/junie-second-session.png)

Junie also said it had not measured every level and card, the closest distance between stalls, or a slow screen. Those were measured next, by running the real game code thousands of times in a browser:

| Check | Before | Junie's version |
| --- | --- | --- |
| Time left after a swap, worst case with two Short Fuse cards | about 0.05 s | 0.55 s |
| Last turn visible, worst case | 0.10 s | 0.20 s |
| Closest two stalls get while moving (a stall is 0.15 wide) | 0, fully covered | 0.14 |
| Last lit moment is drawn at 4 frames per second | not guaranteed | always |
| Automatic tests | 14 of 14 | 14 of 14 |

The old tests passed both times, so they had never covered fairness.

The measurements also showed three small things to adjust, and these were changed with Claude, not Junie: a swap now waits longer when there is time, choosing the moving stalls takes under 5 ms instead of up to 60, and the reveal no longer jumps for a player with the Owl Eyes card.

## What I learned

- A review with no edits allowed was the most useful prompt. It showed what the agent understood before it touched anything.
- A second agent found mistakes that the first one had missed in its own work.
- Asking for the function name and the steps to reproduce made each claim easy to check.
- An agent that says what it could not test is easier to trust. The tests cover that gap.
- Written promises in the project notes gave the agent something exact to test the code against.
