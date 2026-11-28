import {
  cardAt,
  GRID_COLUMNS,
  MNEMONICA,
  neighbourhood,
  parsePosition,
  POSITIONS,
  positionOf,
  positionsUpTo,
} from '@site/src/lib/stack';
import {buildChoices} from '@site/src/lib/random';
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

export type ModeId = 'number-to-card' | 'card-to-number' | 'grid' | 'next-card';

/**
 * How a question is shown:
 * - `position`: a card back with the target's position
 * - `card`: the target's card face
 * - `window`: the `context` cards in a row, the target greyed out
 * - `next`: the card before the target, an arrow, and a greyed-out card
 */
export type PromptKind = 'position' | 'card' | 'window' | 'next';

export interface GameMode {
  id: ModeId;
  title: string;
  description: string;
  prompt: PromptKind;
  answer: AnswerKind;
  question: (target: number) => string;
  /** The fact the player should learn, shown after answering: "Position 11 is Q♥". */
  explain: (target: number) => string;
  /** Never show stack positions (the mode is about card order only). */
  hidePositions?: boolean;
  /** Positions asked when practising 1..limit. Defaults to all of them. */
  targets?: (limit: number) => number[];
  /**
   * Positions shown face up in the prompt, within 1..limit.
   * Being visible, they are never offered as wrong answers.
   */
  context?: (target: number, limit: number, random: () => number) => number[];
  /** Plausible wrong answers for multiple choice. Must not reveal the answer by their pattern. */
  distractors: (target: number, context: number[]) => number[];
}

const around = (target: number, deltas: number[]) => deltas.map((delta) => target + delta);

const sameRank = (target: number) =>
  MNEMONICA.filter((card) => card[0] === cardAt(target)[0]).map(positionOf);

const symbolAt = (position: number) => cardSymbol(cardAt(position));

/** "Position 11 is Q♥" */
const positionFact = (target: number) => `Position ${target} is ${symbolAt(target)}`;

export const MODES: readonly GameMode[] = [
  {
    id: 'number-to-card',
    title: 'Number → Card',
    description: 'See a position and name the card that sits there.',
    prompt: 'position',
    answer: 'card',
    question: (target) => `Which card is at position ${target}?`,
    explain: positionFact,
    // Neighbouring cards in the stack are the classic mix-ups.
    distractors: (target) => around(target, [-1, 1, -GRID_COLUMNS, GRID_COLUMNS]),
  },
  {
    id: 'card-to-number',
    title: 'Card → Number',
    description: 'See a card and recall its position in the stack.',
    prompt: 'card',
    answer: 'position',
    question: () => 'At which position is this card?',
    explain: positionFact,
    // The other three cards of the same rank: symmetric, so the answer cannot be guessed from the numbers.
    distractors: sameRank,
  },
  {
    id: 'grid',
    title: 'Grid',
    description: 'See four neighbouring cards of the stack, one greyed out, and pick the missing card.',
    prompt: 'window',
    answer: 'card',
    question: (target) => `Which card is missing at position ${target}?`,
    explain: positionFact,
    context: (target, limit, random) => neighbourhood(target, limit, GRID_COLUMNS, random),
    // The cards just outside the visible window, and the same grid column one row up and down.
    distractors: (target, context) => [context[0] - 1, context[context.length - 1] + 1, ...around(target, [-GRID_COLUMNS, GRID_COLUMNS])],
  },
  {
    id: 'next-card',
    title: 'Next Card',
    description: 'See a card and name the card that follows it in the stack.',
    prompt: 'next',
    answer: 'card',
    hidePositions: true,
    question: () => 'Which card comes next?',
    explain: (target) => `${symbolAt(target - 1)} is followed by ${symbolAt(target)}`,
    // The first card has no predecessor, so it is never the answer.
    targets: (limit) => positionsUpTo(limit).slice(1),
    context: (target) => [target - 1],
    // Skipping a card, or naming the card before the shown one.
    distractors: (target) => around(target, [1, 2, -2]),
  },
];

/** Positions a round of `mode` asks when practising 1..limit. */
export const questionTargets = (mode: GameMode, limit: number) => mode.targets?.(limit) ?? positionsUpTo(limit);

export interface Question {
  target: number;
  /** See `GameMode.context`; empty for modes without one. */
  context: number[];
  choices: number[];
}

/**
 * Builds the question for `target` when practising positions 1..limit. Wrong choices come from
 * that range too, and from beyond it only when the range is too small to fill four choices.
 */
export function makeQuestion(mode: GameMode, target: number, limit: number, random: () => number = Math.random): Question {
  const context = mode.context?.(target, limit, random) ?? [];
  const choices = buildChoices({
    answer: target,
    preferred: mode.distractors(target, context),
    pool: positionsUpTo(limit),
    fallback: POSITIONS,
    exclude: context,
    random,
  });
  return {target, context, choices};
}

export const DEFAULT_MODE = MODES[0];

export const findMode = (id: string | null | undefined) => MODES.find((mode) => mode.id === id);

export type InputStyle = 'type' | 'choice';

export const INPUT_STYLES: readonly {id: InputStyle; label: string}[] = [
  {id: 'type', label: 'Type answer'},
  {id: 'choice', label: 'Multiple choice'},
];

export const findInputStyle = (id: string | null | undefined) => INPUT_STYLES.find((style) => style.id === id);

export const playUrl = (mode: ModeId, style: InputStyle) => `/play?mode=${mode}&answer=${style}`;

/** The study page with the whole stack face down, listed next to the quiz modes. */
export const POSITION_GRID = {
  title: 'Position Grid',
  description: 'All 52 positions in the 4 × 13 grid. Click a number to reveal the card at that position.',
  path: '/position-grid',
};
