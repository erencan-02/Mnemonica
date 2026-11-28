import {describe, expect, it} from 'vitest';
import {POSITIONS, positionsUpTo, STACK_SIZE} from '@site/src/lib/positions';
import {DEFAULT_STACK, findStack, STACKS} from '@site/src/lib/stacks';
import {ANSWERS, makeQuestion, MODES, questionTargets, type Round} from './modes';
import {initQuiz, quizReducer} from './quiz';
import {DEFAULT_SETTINGS, maxPosition, parseSettings, selectedStack, timeLimit} from './settings';

const MNEMONICA = DEFAULT_STACK;
const ARONSON = findStack('aronson')!;
const full = (stack = MNEMONICA): Round => ({stack, limit: STACK_SIZE});

describe('answers', () => {
  it('parses typed cards and positions into positions', () => {
    expect(ANSWERS.card.parse('qh', MNEMONICA)).toBe(11);
    expect(ANSWERS.card.parse('qh', ARONSON)).toBe(26);
    expect(ANSWERS.card.parse('nonsense', MNEMONICA)).toBeNull();
    expect(ANSWERS.position.parse('11', MNEMONICA)).toBe(11);
    expect(ANSWERS.card.format(11, MNEMONICA)).toBe('Q♥');
    expect(ANSWERS.card.format(1, ARONSON)).toBe('J♠');
  });
});

const mode = (id: string) => MODES.find((m) => m.id === id)!;

const LIMITS = [1, 2, 4, 5, 10, STACK_SIZE];

describe.each(MODES.map((mode) => [mode.id, mode] as const))('mode %s', (_, mode) => {
  it.each(STACKS.flatMap((stack) => LIMITS.map((limit) => [stack.id, limit, stack] as const)))(
    'builds valid questions in %s up to %i',
    (_id, limit, stack) => {
    for (const target of questionTargets(mode, limit)) {
      expect(target).toBeLessThanOrEqual(limit);
      const {context, choices} = makeQuestion(mode, target, {stack, limit});
      expect(choices).toHaveLength(4);
      expect(new Set(choices).size).toBe(4);
      expect(choices).toContain(target);
      // Wrong choices are never visible in the prompt...
      choices.filter((c) => c !== target).forEach((c) => expect(context).not.toContain(c));
      // ...and stay within the limit whenever the limit leaves enough candidates.
      if (limit - context.length >= 4) choices.forEach((c) => expect(c).toBeLessThanOrEqual(limit));
      context.forEach((c) => expect(c).toBeLessThanOrEqual(limit));
    }
  },
  );
});

describe('grid mode', () => {
  const grid = mode('grid');

  it('shows the target at a random place in a window of 4 neighbours', () => {
    const offsets = new Set(
      [0, 0.25, 0.5, 0.75].map((r) => makeQuestion(grid, 20, full(), () => r).context.indexOf(20)),
    );
    expect(offsets).toEqual(new Set([0, 1, 2, 3]));
  });

  it('keeps the window inside the stack and the limit', () => {
    expect(makeQuestion(grid, 1, full()).context).toEqual([1, 2, 3, 4]);
    expect(makeQuestion(grid, 52, full()).context).toEqual([49, 50, 51, 52]);
    expect(makeQuestion(grid, 10, {stack: MNEMONICA, limit: 10}).context).toEqual([7, 8, 9, 10]);
  });
});

describe('next card mode', () => {
  const next = mode('next-card');

  it('asks every card in range except the first, which has no predecessor', () => {
    expect(questionTargets(next, 10)).toEqual(positionsUpTo(10).slice(1));
    expect(questionTargets(next, 1)).toEqual([]);
  });

  it('shows the previous card and never offers it as an answer', () => {
    for (const target of questionTargets(next, STACK_SIZE)) {
      const {context, choices} = makeQuestion(next, target, full());
      expect(context).toEqual([target - 1]);
      expect(choices).not.toContain(target - 1);
    }
  });

  it('explains the answer without positions', () => {
    expect(next.explain(11, MNEMONICA)).toBe('2♠ is followed by Q♥');
    expect(next.explain(2, ARONSON)).toBe('J♠ is followed by K♣');
    expect(next.question(11)).not.toMatch(/\d/);
  });
});

describe('settings', () => {
  it('falls back to defaults for missing or invalid storage', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('not json')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('null')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('{"limitEnabled":"yes","limit":99,"stack":"nope","timerSeconds":0}')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('{"limitEnabled":true,"limit":10,"stack":"aronson"}')).toEqual({
      ...DEFAULT_SETTINGS,
      limitEnabled: true,
      limit: 10,
      stack: 'aronson',
    });
  });

  it('stores the answer style', () => {
    expect(parseSettings('{"answerStyle":"type"}').answerStyle).toBe('type');
    expect(parseSettings('{"answerStyle":"shout"}').answerStyle).toBe('choice');
  });

  it('defaults to Mnemonica, multiple choice, no limit and no timer', () => {
    expect(DEFAULT_SETTINGS.answerStyle).toBe('choice');
    expect(selectedStack(DEFAULT_SETTINGS)).toBe(MNEMONICA);
    expect(maxPosition(DEFAULT_SETTINGS)).toBe(STACK_SIZE);
    expect(timeLimit(DEFAULT_SETTINGS)).toBeNull();
  });

  it('applies the limit, deck and timer only as configured', () => {
    expect(maxPosition({...DEFAULT_SETTINGS, limit: 10})).toBe(STACK_SIZE);
    expect(maxPosition({...DEFAULT_SETTINGS, limitEnabled: true, limit: 10})).toBe(10);
    expect(selectedStack({...DEFAULT_SETTINGS, stack: 'aronson'})).toBe(ARONSON);
    expect(timeLimit({...DEFAULT_SETTINGS, timerSeconds: 5})).toBeNull();
    expect(timeLimit({...DEFAULT_SETTINGS, timerEnabled: true, timerSeconds: 5})).toBe(5);
  });
});

describe('quiz reducer', () => {
  it('asks every position in range once and scores answers', () => {
    expect([...initQuiz(positionsUpTo(10)).order].sort((a, b) => a - b)).toEqual(positionsUpTo(10));

    let state = initQuiz(POSITIONS);
    expect([...state.order].sort((a, b) => a - b)).toEqual(POSITIONS);

    const first = state.order[0];
    state = quizReducer(state, {type: 'next'});
    expect(state.index).toBe(0); // cannot skip an unanswered question

    state = quizReducer(state, {type: 'answer', given: first});
    state = quizReducer(state, {type: 'answer', given: -1}); // second answer is ignored
    expect(state.results).toEqual([{target: first, given: first, correct: true}]);

    state = quizReducer(state, {type: 'next'});
    state = quizReducer(state, {type: 'answer', given: -1});
    expect(state.results[1].correct).toBe(false);

    // A timeout counts as wrong and moves on by itself.
    state = quizReducer(state, {type: 'next'});
    const timedOut = state.order[state.index];
    state = quizReducer(state, {type: 'timeout'});
    expect(state.results[2]).toEqual({target: timedOut, given: null, correct: false});
    expect(state.index).toBe(3);

    state = quizReducer(state, {type: 'restart'});
    expect(state).toMatchObject({index: 0, results: []});
    expect(state.order).toHaveLength(POSITIONS.length);
  });
});

describe('survival', () => {
  const survival = mode('survival');
  const start = () => initQuiz(questionTargets(survival, 10), survival.survival);

  it('asks the cards in stack order after the first one', () => {
    expect(start().order).toEqual(positionsUpTo(10).slice(1));
  });

  it('moves on by itself after correct answers and ends at the first mistake', () => {
    let state = quizReducer(start(), {type: 'answer', given: 2});
    expect(state.index).toBe(1);
    expect(quizReducer(state, {type: 'next'})).toBe(state); // nothing to confirm

    state = quizReducer(state, {type: 'answer', given: 7});
    expect(state.index).toBe(state.order.length);
    expect(state.results.map((result) => result.correct)).toEqual([true, false]);

    // Finished: further answers are ignored, restart starts again from the top.
    expect(quizReducer(state, {type: 'answer', given: 4})).toBe(state);
    expect(quizReducer(state, {type: 'restart'})).toEqual(start());
  });

  it('ends on a timeout', () => {
    const state = quizReducer(start(), {type: 'timeout'});
    expect(state.index).toBe(state.order.length);
    expect(state.results).toEqual([{target: 2, given: null, correct: false}]);
  });
});
