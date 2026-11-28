import {GRID_COLUMNS, neighbourhood, parsePosition, POSITIONS, positionsIn, type Range} from '@site/src/lib/positions';
import type {Stack} from '@site/src/lib/stacks';
import {buildChoices, shuffle} from '@site/src/lib/random';
import {cardSymbol, parseCard} from '@site/src/lib/cards';

/**
 * Every question and every answer is expressed as a stack position (1..52).
 * The answer kind decides how a position is shown and typed: as a card face or as a number.
 * Which card sits at a position depends on the memorized deck (`Stack`) being practised.
 */
export type AnswerKind = 'card' | 'position';

export interface AnswerSpec {
  /** Typed text to position, or null if it is not a valid answer. */
  parse: (input: string, stack: Stack) => number | null;
  /** Position as text in this kind: "Q♥" or "11". */
  format: (position: number, stack: Stack) => string;
  label: string;
  placeholder: string;
  invalidHint: string;
}

export const ANSWERS: Record<AnswerKind, AnswerSpec> = {
  card: {
    parse: (input, stack) => {
      const card = parseCard(input);
      return card ? stack.positionOf(card) : null;
    },
    format: (position, stack) => cardSymbol(stack.cardAt(position)),
    label: 'Card',
    placeholder: 'e.g. QH, 4s, 10D',
    invalidHint: 'Type a card code like QH, 4S or 10D.',
  },
  position: {
    parse: (input) => parsePosition(input),
    format: (position) => String(position),
    label: 'Position',
    placeholder: '1 – 52',
    invalidHint: 'Type a number from 1 to 52.',
  },
};

export type ModeId = 'number-to-card' | 'card-to-number' | 'grid' | 'next-card' | 'distance' | 'survival' | 'speed-run';

/**
 * How a question is shown:
 * - `position`: a card back with the target's position
 * - `card`: the target's card face
 * - `window`: the `context` cards in a row, the target greyed out
 * - `ahead`: the `context` card, an arrow (labelled +n when more than one place ahead), and a greyed-out card
 */
export type PromptKind = 'position' | 'card' | 'window' | 'ahead';

/** How a round runs. By default: shuffled, each answer confirmed with "Next", played to the end, untimed. */
export interface Pace {
  /**
   * Ask in stack order (from the first card of the range) instead of shuffled, as a chain: a
   * question never offers the next question's answer as a wrong option, and choices that were
   * already offered in the previous question keep their places (see `keepChoicesInPlace`).
   */
  inOrder?: boolean;
  /** Move on as soon as an answer is given. */
  autoAdvance?: boolean;
  /** End the round at the first mistake or timeout. */
  suddenDeath?: boolean;
  /** Time the whole round (mistakes add a penalty) and keep the best time. */
  stopwatch?: boolean;
}

/** What identifies a question: the position asked for, and the positions shown alongside it. */
export interface Facts {
  target: number;
  /** See `GameMode.context`; empty for modes without one. */
  context: number[];
}

export interface GameMode {
  id: ModeId;
  title: string;
  description: string;
  prompt: PromptKind;
  answer: AnswerKind;
  question: (facts: Facts) => string;
  /** The fact the player should learn, shown after answering: "Position 11 is Q♥". */
  explain: (facts: Facts, stack: Stack) => string;
  /** Never show stack positions (the mode is about card order only)... */
  hidePositions?: boolean;
  /** ...except on the cards once a question is answered. */
  revealPositions?: boolean;
  pace?: Pace;
  /** Left out of the home page menu (still playable through its /play link). */
  unlisted?: boolean;
  /** Positions asked when practising the range. Defaults to all of them. */
  targets?: (range: Range) => number[];
  /**
   * Positions shown face up in the prompt, within the range.
   * Being visible, they are never offered as wrong answers.
   */
  context?: (target: number, range: Range, random: () => number) => number[];
  /** Plausible wrong answers for multiple choice. Must not reveal the answer by their pattern. */
  distractors: (facts: Facts, stack: Stack) => number[];
}

const around = (target: number, deltas: number[]) => deltas.map((delta) => target + delta);

const sameRank = ({target}: Facts, stack: Stack) =>
  stack.cards.filter((card) => card[0] === stack.cardAt(target)[0]).map(stack.positionOf);

const symbolAt = (position: number, stack: Stack) => cardSymbol(stack.cardAt(position));

/** "Position 11 is Q♥" */
const positionFact = ({target}: Facts, stack: Stack) => `Position ${target} is ${symbolAt(target, stack)}`;

/** Places from the shown card to the target, for `ahead` prompts. */
export const distanceOf = ({target, context}: Facts) => target - context[0];

/** Longest count asked in the Distance mode. */
const MAX_DISTANCE = 10;

/** Also the base of Survival and Speed Run, which differ only in pace. */
const NEXT_CARD: GameMode = {
  id: 'next-card',
  title: 'Next Card',
  description: 'See a card and name the card that follows it in the stack.',
  prompt: 'ahead',
  answer: 'card',
  hidePositions: true,
  revealPositions: true,
  question: () => 'Which card comes next?',
  explain: ({target, context}, stack) => `${symbolAt(context[0], stack)} is followed by ${symbolAt(target, stack)}`,
  // The first card of the range has no predecessor in it, so it is never the answer.
  targets: (range) => positionsIn(range).slice(1),
  context: (target) => [target - 1],
  // Skipping a card, or naming the card before the shown one.
  distractors: ({target}) => around(target, [1, 2, -2]),
};

export const MODES: readonly GameMode[] = [
  {
    id: 'number-to-card',
    title: 'Number → Card',
    description: 'See a position and name the card that sits there.',
    prompt: 'position',
    answer: 'card',
    question: ({target}) => `Which card is at position ${target}?`,
    explain: positionFact,
    // Neighbouring cards in the stack are the classic mix-ups.
    distractors: ({target}) => around(target, [-1, 1, -GRID_COLUMNS, GRID_COLUMNS]),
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
    unlisted: true,
    question: ({target}) => `Which card is missing at position ${target}?`,
    explain: positionFact,
    context: (target, range, random) => neighbourhood(target, range, GRID_COLUMNS, random),
    // The cards just outside the visible window, and the same grid column one row up and down.
    distractors: ({target, context}) => [context[0] - 1, context[context.length - 1] + 1, ...around(target, [-GRID_COLUMNS, GRID_COLUMNS])],
  },
  NEXT_CARD,
  {
    id: 'distance',
    title: 'Distance',
    description: 'See a card and a count, and name the card that many places further on.',
    prompt: 'ahead',
    answer: 'card',
    hidePositions: true,
    revealPositions: true,
    question: (facts) => `Which card is ${distanceOf(facts)} places after it?`,
    explain: (facts, stack) =>
      `${distanceOf(facts)} places after ${symbolAt(facts.context[0], stack)} is ${symbolAt(facts.target, stack)}`,
    // Counts of 2 or more (1 is Next Card), so the first two cards of the range are never the answer.
    targets: (range) => positionsIn(range).slice(2),
    context: (target, range, random) => {
      const longest = Math.min(MAX_DISTANCE, target - range.from);
      return [target - (2 + Math.floor(random() * (longest - 1)))];
    },
    // Counting one or two places too few or too many.
    distractors: ({target}) => around(target, [-1, 1, -2, 2]),
  },
  {
    ...NEXT_CARD,
    id: 'survival',
    title: 'Survival',
    description: 'Start at the first card and name every next card. One mistake and the game is over.',
    pace: {inOrder: true, autoAdvance: true, suddenDeath: true},
  },
  {
    ...NEXT_CARD,
    id: 'speed-run',
    title: 'Speed Run',
    description: 'Name every card in order, as fast as you can. Each mistake adds 5 seconds.',
    pace: {inOrder: true, autoAdvance: true, stopwatch: true},
  },
];

/** Positions a round of `mode` asks when practising the range. */
export const questionTargets = (mode: GameMode, range: Range) => mode.targets?.(range) ?? positionsIn(range);

/** What a round practises: a memorized deck, within a range of positions. */
export interface Round {
  stack: Stack;
  range: Range;
}

export interface Question extends Facts {
  choices: number[];
}

/**
 * For questions asked one after another: every choice that was already offered in the previous
 * question stays in its slot, answer or not, so nothing jumps between questions and a card staying
 * put says nothing about the answer. New choices fill the remaining slots in their shuffled order.
 */
export function keepChoicesInPlace(questions: readonly Question[]): Question[] {
  const kept: Question[] = [];
  for (const question of questions) {
    const previous = kept.at(-1)?.choices ?? [];
    const slots = question.choices.map((_, slot) => (question.choices.includes(previous[slot]) ? previous[slot] : undefined));
    const newcomers = question.choices.filter((choice) => !slots.includes(choice));
    kept.push({...question, choices: slots.map((choice) => choice ?? newcomers.shift()!)});
  }
  return kept;
}

/** All questions of a round: shuffled, or a chain in stack order (see `Pace.inOrder`). */
export function buildQuestions(mode: GameMode, round: Round, random: () => number = Math.random): Question[] {
  const targets = questionTargets(mode, round.range);
  if (!mode.pace?.inOrder) return shuffle(targets, random).map((target) => makeQuestion(mode, target, round, random));
  // A chain: the next question's answer is never offered as a wrong option now.
  const chain = targets.map((target, i) => makeQuestion(mode, target, round, random, targets.slice(i + 1, i + 2)));
  return keepChoicesInPlace(chain);
}

/**
 * Builds the question for `target` when practising the round's range. Wrong choices come from
 * that range too, and from beyond it only when the range is too small to fill four choices.
 * They are never cards shown in the prompt, nor any of the `avoid` positions.
 */
export function makeQuestion(
  mode: GameMode,
  target: number,
  {stack, range}: Round,
  random: () => number = Math.random,
  avoid: readonly number[] = [],
): Question {
  const context = mode.context?.(target, range, random) ?? [];
  const choices = buildChoices({
    answer: target,
    preferred: mode.distractors({target, context}, stack),
    pool: positionsIn(range),
    fallback: POSITIONS,
    exclude: [...context, ...avoid],
    random,
  });
  return {target, context, choices};
}

export const DEFAULT_MODE = MODES[0];

/** The modes offered on the home page. */
export const MENU_MODES = MODES.filter((mode) => !mode.unlisted);

export const findMode = (id: string | null | undefined) => MODES.find((mode) => mode.id === id);

export type InputStyle = 'type' | 'choice';

export const INPUT_STYLES: readonly {id: InputStyle; label: string}[] = [
  {id: 'type', label: 'Type answer'},
  {id: 'choice', label: 'Multiple choice'},
];

export const isInputStyle = (value: unknown): value is InputStyle => INPUT_STYLES.some((style) => style.id === value);

export const playUrl = (mode: ModeId) => `/play?mode=${mode}`;

/** The study page with the whole stack face down (src/pages/position-grid.tsx, "Grid" in the navbar). */
export const POSITION_GRID = {
  title: 'Position Grid',
  description: 'All 52 positions in the 4 × 13 grid. Click a number to reveal the card at that position.',
};
