# Mnemonica Trainer

A minimal web app for memorising a memorized deck (Juan Tamariz's **Mnemonica** by default),
styled after the Mnemonica pages on [motlin.com](https://github.com/motlin/motlin.com).

**Live:** https://erencan-02.github.io/Mnemonica/

## Install on your phone

The site installs as an app, no app store needed:

- **iPhone / iPad:** open the site in Safari → Share → **Add to Home Screen**.
- **Android:** open it in Chrome → menu → **Install app** (or use the native app in `../Mnemonica Flutter`).

It opens full-screen with its own icon, works offline once launched from the home screen, and
updates itself whenever the site is deployed (via `@docusaurus/plugin-pwa`; `src/sw.js` lets pages load
offline under their `.html` names).

## Game modes

| Mode | You see | You answer |
| --- | --- | --- |
| **Number → Card** | A card back with a position number | The card at that position |
| **Card → Number** | A card face | Its position (1–52) |
| **Grid** (not in the menu, open `play?mode=grid`) | Four neighbouring cards of the stack, one greyed out at a random place | The missing card |
| **Next Card** | A random card and a greyed-out card after it (positions appear on the cards once answered) | The card that follows |
| **Distance** | A card, an arrow labelled with a count (+2 to +10) and a greyed-out card (positions appear once answered) | The card that many places further on |
| **Survival** | The first card of the range, then each next one in order (moves on by itself) | The next card, until the first mistake |
| **Speed Run** | The same, against a stopwatch; each mistake adds 5 seconds | Every next card as fast as possible; the best time is kept per deck, range and answer style |
| **Find All Four** | The four cards of a rank, face up in suit order | Tap their positions in the numbered grid of your range |
| **Spot the Error** | Eight consecutive positions face up, two of the cards swapped | Tap both misplaced cards |
| **Position Grid** ("Grid" in the top bar) | All 52 positions face down in the 4 × 13 grid | Click to flip any card (study mode) |

Every quiz mode can be played with either answer style, chosen in the settings:

- **Multiple choice** (default): pick one of four cards drawn as cards (keys `1`–`4`, `Enter` for next).
  Wrong options are chosen to be plausible: neighbouring cards in the stack, the other three
  cards of the same rank, or cards just outside the grid neighbourhood. In the chain modes (Survival,
  Speed Run) the next question's answer is never offered as a wrong option, and a card offered in two
  questions in a row keeps its place.
- **Type answer**: type a card code or a number. Card codes are lenient: `QH`, `qh`, `Q♥`, `10S`, `TS`, `1D`/`AD` all work.

**Hints**: stuck on a card answer? **Hint** (or `H`) reveals its colour, then suit, then rank. Each hint
costs a quarter of the question's point (in Speed Run, a quarter of the 5-second penalty); answers
with hints show as amber dots, and the statistics record which cards needed them.

A round asks every position in random order (Survival: in stack order) and ends with a review of
the cards you missed. One dot per question shows your progress. The **Stack** page shows the full
4 × 13 grid for study.

## Flip

**Flip** in the top bar shows the cards of your range one at a time. Tap the card (or press Space, ↑
or ↓) to turn it over; swipe it away on a phone, or use ← and → (or the buttons) on a computer, to
move to the next or previous position, wrapping around at the ends.

## Statistics

Every answer, in every mode, is counted per deck and position: how often, how often right, and how
long it took. **Statistics** in the top bar shows the totals, your weakest cards and a 4 × 13 heat
map from red (0 % right) to green (100 %), with each position's accuracy and average answer time.
Everything stays in your browser; each deck's statistics can be reset.

## Settings

The gear in the top bar opens the settings, saved in the browser. Changing a setting during a game
starts a new round.

- **Memorized deck**: Mnemonica (default), Aronson, Si Stebbins or Eight Kings.
- **Answer style**: multiple choice (default), type answer, or **voice**: the question is read aloud
  (speech synthesis) and you answer out loud, e.g. "queen of hearts" or "forty-two"; the app says
  whether you were right and moves on, hands-free. Voice uses the browser's built-in Web Speech API, so
  no server is needed; it is offered where the browser supports recognition (Chrome, Edge, Safari;
  Chrome processes the audio on Google's servers).
- **Card range**: practise only positions from–to, e.g. 1–10 to learn the deck step by step, then
  27–40 once the first half is solid. Questions, wrong options and the grid neighbourhood all stay
  within the range.
- **Timer**: seconds per question. In the last 3 seconds the question blinks red. A question not
  answered in time counts as wrong and the next one starts (in Survival, the game ends).
- **Sound** and **Vibration** (off by default): a chime for right answers, a buzz for wrong ones or
  timeouts, and a tick in each of the timer's last 3 seconds, so you can practise without reading
  the feedback. Vibration works on phones that support it.

## Development

```bash
npm install
npm start          # dev server at http://localhost:3000/Mnemonica/
npm test           # unit tests (Vitest)
npm run typecheck
npm run build      # static site in build/
```

Pushing to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`.

## Architecture

Built on the official [Docusaurus](https://docusaurus.io) classic template (the same stack as
motlin.com) and its Infima CSS components; no server needed.

```
src/
  lib/          framework-free domain logic
    cards.ts      card codes, names, lenient parsing
    cues.ts       sound (Web Audio) and vibration cues, defined as a table
    speech.ts     understanding spoken answers ("queen of hearts", "forty-two"); cards written out for speech
    voice.ts      browser speech synthesis and recognition (Web Speech API), safe where unsupported
    positions.ts  positions 1–52, ranges, neighbourhoods, number parsing (independent of the deck)
    stacks.ts     memorized decks: Stack model, defineStack / listed / cyclic helpers, STACKS
    random.ts     shuffling and multiple-choice generation
  game/
    modes.ts      game modes (plain data), answer kinds, makeQuestion
    quiz.ts       round state (reducer: answers with timing, timeouts, pace rules) and the useQuiz hook
    records.ts    personal best times of stopwatch modes
    stats.ts      answer tallies per deck and position, heat colours, weakest cards
    settings.ts   settings declared once (default + validator); useSettings.ts stores them
    useStored.ts  localStorage-backed JSON shared across components (settings, records, statistics)
    useCountdown.ts, useNow.ts  per-question timer and stopwatch clock
  components/
    Cards/        PlayingCard, NumberCard, HiddenCard, FlipCard, CardGrid
    Prompt/       the visual cue for a question
    Answer/       TypedAnswer and ChoiceAnswer (same props, swappable)
    Quiz/         round UI: progress dots, timer, feedback, summary
    Settings/     navbar gear + settings dialog (reusable select, toggle and number controls)
    Flashcards/   the Flip page's card deck: swipe (react-swipeable), keys, fly-off animation
  pages/          index (mode picker), play, position-grid, stack, statistics, flip
  theme/          swizzled NavbarItem/ComponentTypes registering the `custom-settings` navbar item
```

Every question and answer is a stack position (1–52). The selected `Stack` maps positions to
cards, and an *answer kind* (`card` or `position`) decides how a position is drawn, typed and parsed.

Extending it:

- **New memorized deck:** add one `defineStack(...)` entry to `STACKS` in `src/lib/stacks.ts`,
  written out with `listed('4C 2H …')` or generated by a rule with `cyclic(...)`. The settings
  picker, all modes and the tests pick it up automatically.
- **New quiz mode:** add one entry to `MODES` in `src/game/modes.ts`. A mode is plain data: which
  positions it asks, what it shows alongside (`context`), its question, explanation and plausible
  wrong answers. Its `pace` combines rules: in stack order, auto-advance, sudden death, stopwatch.
  Survival and Speed Run are Next Card with a different pace; Distance reuses the same prompt
  with a count on the arrow.
- **New setting:** add one line to `FIELDS` in `src/game/settings.ts`.

## Credits

Card images are the public-domain SVG playing cards used on motlin.com (`static/img/cards`).
Stacks by Juan Tamariz (Mnemonica) and Simon Aronson; Si Stebbins and Eight Kings are traditional.
