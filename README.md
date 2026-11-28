# Mnemonica Trainer

A minimal web app for memorising Juan Tamariz's **Mnemonica** stack, styled after the
Mnemonica pages on [motlin.com](https://github.com/motlin/motlin.com).

**Live:** https://erencan-02.github.io/Mnemonica/

## Game modes

| Mode | You see | You answer |
| --- | --- | --- |
| **Number → Card** | A card back with a position number | The card at that position |
| **Card → Number** | A card face | Its position (1–52) |
| **Grid** | One row of the classic 4 × 13 grid with one card greyed out | The missing card |

Every mode can be played with either answer style:

- **Type answer**: type a card code or a number. Card codes are lenient: `QH`, `qh`, `Q♥`, `10S`, `TS`, `1D`/`AD` all work.
- **Multiple choice**: pick one of four cards drawn as cards (keys `1`–`4`, `Enter` for next).
  Wrong options are chosen to be plausible: neighbouring cards in the stack, the other three
  cards of the same rank, or cards from the same grid column.

A round asks all 52 positions in random order and ends with a review of the cards you missed.
The **Stack** page shows the full 4 × 13 grid for study.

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
    stack.ts      the Mnemonica order, grid rows, position parsing
    random.ts     shuffling and multiple-choice generation
  game/
    modes.ts      game modes and answer kinds as plain data
    quiz.ts       round state (reducer) and the useQuiz hook
  components/
    Cards/        PlayingCard, NumberCard, HiddenCard, CardGrid
    Prompt/       the visual cue for a question
    Answer/       TypedAnswer and ChoiceAnswer (same props, swappable)
    Quiz/         round UI: progress, feedback, summary
    OptionGroup/  button-group links for mode / answer style
  pages/          index (mode picker), play, stack
```

Every question and answer is a stack position (1–52); an *answer kind* (`card` or `position`)
decides how a position is drawn, typed and parsed. A new mode is one entry in `MODES`.

## Credits

Card images are the public-domain SVG playing cards used on motlin.com
(`static/img/cards`). Mnemonica stack by Juan Tamariz.
