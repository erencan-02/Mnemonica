import {isRed, rankName, suitName, suitSymbol, type CardCode} from '@site/src/lib/cards';
import type {GameMode} from './modes';
import type {Result} from './quiz';

/** What each successive hint reveals about the answer card. Add a step by adding an entry. */
export const HINTS: readonly {label: string; reveal: (card: CardCode) => string}[] = [
  {label: 'Colour', reveal: (card) => (isRed(card) ? 'Red' : 'Black')},
  {label: 'Suit', reveal: (card) => `${suitSymbol(card)} ${suitName(card)}`},
  {label: 'Rank', reveal: (card) => rankName(card)},
];

/** Share of a question's point each hint costs: with every hint used, a right answer still scores a quarter. */
export const HINT_COST = 1 / (HINTS.length + 1);

/** A result's score: 1 for a right answer, minus `HINT_COST` per hint used; 0 when wrong. */
export const points = ({correct, hints}: Pick<Result, 'correct' | 'hints'>) => (correct ? 1 - hints * HINT_COST : 0);

/** Hints describe a card, so they exist for modes answered with a card. */
export const offersHints = (mode: GameMode) => mode.answer === 'card';
