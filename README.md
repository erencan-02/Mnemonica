# Mnemonica Trainer

A minimal web app for memorising Juan Tamariz's **Mnemonica** stack, styled after the
Mnemonica pages on [motlin.com](https://github.com/motlin/motlin.com).

**Live:** https://erencan-02.github.io/Mnemonica/

## Game modes

| Mode | You see | You answer |
| --- | --- | --- |
| **Number → Card** | A card back with a position number | The card at that position |
| **Card → Number** | A card face | Its position (1–52) |
| **Grid** | Four neighbouring cards of the stack, one greyed out at a random place | The missing card |

Every mode can be played with either answer style:

- **Type answer**: type a card code or a number. Card codes are lenient: `QH`, `qh`, `Q♥`, `10S`, `TS`, `1D`/`AD` all work.
- **Multiple choice**: pick one of four cards drawn as cards (keys `1`–`4`, `Enter` for next).
  Wrong options are chosen to be plausible: neighbouring cards in the stack, the other three
  cards of the same rank, or cards just outside the grid neighbourhood.

A round asks every position in random order and ends with a review of the cards you missed.

### Learning step by step

The gear in the top bar opens the settings. Turn on **Limit cards** and enter a maximum card,
e.g. `10`: every mode then only asks positions 1–10, wrong options come from those cards too,
and the grid neighbourhood never reaches past card 10. Settings are saved in the browser.

In grid mode the greyed-out card can be leftmost, rightmost or in between, except that the
first card has no left neighbours and the last card (of the stack or of your limit) no right ones.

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
    stack.ts      the Mnemonica order, neighbourhoods, position parsing
    random.ts     shuffling and multiple-choice generation
  game/
    modes.ts      game modes, answer kinds, makeQuestion
    quiz.ts       round state (reducer) and the useQuiz hook
    settings.ts   settings model (card limit); useSettings.ts stores it via Docusaurus' useStorageSlot
  components/
    Cards/        PlayingCard, NumberCard, HiddenCard, CardGrid
    Prompt/       the visual cue for a question
    Answer/       TypedAnswer and ChoiceAnswer (same props, swappable)
    Quiz/         round UI: progress, feedback, summary
    OptionGroup/  button-group links for mode / answer style
    Settings/     navbar gear + settings dialog
  pages/          index (mode picker), play, stack
  theme/          swizzled NavbarItem/ComponentTypes registering the `custom-settings` navbar item
```

Every question and answer is a stack position (1–52); an *answer kind* (`card` or `position`)
decides how a position is drawn, typed and parsed. A new mode is one entry in `MODES`.

## Credits

Card images are the public-domain SVG playing cards used on motlin.com
(`static/img/cards`). Mnemonica stack by Juan Tamariz.
