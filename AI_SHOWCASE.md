# How AI helped build Last Call

Last Call is a one-minute booth game by KimiGod. Play it at https://aeromatics.github.io/last-call/

This page covers one evening of work with Junie, the JetBrains coding agent, inside WebStorm on 25 December 2026. It also says what was done outside JetBrains tools.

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

## What I learned

- A review with no edits allowed was the most useful prompt. It showed what the agent understood before it touched anything.
- A second agent found mistakes that the first one had missed in its own work.
- Asking for the function name and the steps to reproduce made each claim easy to check.
- An agent that says what it could not test is easier to trust. The tests cover that gap.
