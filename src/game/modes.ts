import {cardAt, gridRow, GRID_COLUMNS, isPosition, MNEMONICA, parsePosition, positionOf} from '@site/src/lib/stack';
import {cardSymbol, parseCard} from '@site/src/lib/cards';

/**
 * Every question and every answer is expressed as a stack position (1..52).
 * The answer kind decides how a position is shown and typed: as a card face or as a number.
 */
export type AnswerKind = 'card' | 'position';

export interface AnswerSpec {
  /** Typed text to position, or null if it is not a valid answer. */
  parse: (input: string) => number | null;
  /** Position as text in this kind: "Q♥" or "11". */
  format: (position: number) => string;
  label: string;
  placeholder: string;
  invalidHint: string;
}

export const ANSWERS: Record<AnswerKind, AnswerSpec> = {
  card: {
    parse: (input) => {
      const card = parseCard(input);
      return card ? positionOf(card) : null;
    },
    format: (position) => cardSymbol(cardAt(position)),
    label: 'Card',
    placeholder: 'e.g. QH, 4s, 10D',
    invalidHint: 'Type a card code like QH, 4S or 10D.',
  },
  position: {
    parse: parsePosition,
    format: String,
    label: 'Position',
    placeholder: '1 – 52',
    invalidHint: 'Type a number from 1 to 52.',
  },
};

export type ModeId = 'number-to-card' | 'card-to-number' | 'grid';

export interface GameMode {
  id: ModeId;
  title: string;
  description: string;
  answer: AnswerKind;
  question: (target: number) => string;
  /** Plausible wrong answers for multiple choice. Must not reveal the answer by their pattern. */
  distractors: (target: number) => number[];
  /** Positions that must never be offered as wrong answers. */
  exclude?: (target: number) => number[];
}

const offsets = (target: number, deltas: number[]) => deltas.map((d) => target + d).filter(isPosition);

const sameRank = (target: number) =>
  MNEMONICA.filter((card) => card[0] === cardAt(target)[0]).map(positionOf);

export const MODES: readonly GameMode[] = [
  {
    id: 'number-to-card',
    title: 'Number → Card',
    description: 'See a position and name the card that sits there.',
    answer: 'card',
    question: (target) => `Which card is at position ${target}?`,
    // Neighbouring cards in the stack are the classic mix-ups.
    distractors: (target) => offsets(target, [-1, 1, -GRID_COLUMNS, GRID_COLUMNS]),
  },
  {
    id: 'card-to-number',
    title: 'Card → Number',
    description: 'See a card and recall its position in the stack.',
    answer: 'position',
    question: () => 'At which position is this card?',
    // The other three cards of the same rank: symmetric, so the answer cannot be guessed from the numbers.
    distractors: sameRank,
  },
  {
    id: 'grid',
    title: 'Grid',
    description: 'Visualise a row of the 4 × 13 grid and pick the missing card.',
    answer: 'card',
    question: (target) => `Which card is missing at position ${target}?`,
    // Same column in the rows above and below.
    distractors: (target) => offsets(target, [-GRID_COLUMNS, GRID_COLUMNS, -2 * GRID_COLUMNS, 2 * GRID_COLUMNS]),
    // Cards already visible in the row would be giveaways.
    exclude: gridRow,
  },
];

export const DEFAULT_MODE = MODES[0];

export const findMode = (id: string | null | undefined) => MODES.find((mode) => mode.id === id);

export type InputStyle = 'type' | 'choice';

export const INPUT_STYLES: readonly {id: InputStyle; label: string}[] = [
  {id: 'type', label: 'Type answer'},
  {id: 'choice', label: 'Multiple choice'},
];

export const findInputStyle = (id: string | null | undefined) => INPUT_STYLES.find((style) => style.id === id);

export const playUrl = (mode: ModeId, style: InputStyle) => `/play?mode=${mode}&answer=${style}`;

/** "Position 11 is Q♥" */
export const describeAnswer = (target: number) => `Position ${target} is ${cardSymbol(cardAt(target))}`;
