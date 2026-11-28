import {describe, expect, it} from 'vitest';
import {POSITIONS, positionsUpTo, STACK_SIZE} from '@site/src/lib/stack';
import {ANSWERS, describeAnswer, makeQuestion, MODES} from './modes';
import {initQuiz, quizReducer} from './quiz';
import {DEFAULT_SETTINGS, maxPosition, parseSettings} from './settings';

describe('answers', () => {
  it('parses typed cards and positions into positions', () => {
    expect(ANSWERS.card.parse('qh')).toBe(11);
    expect(ANSWERS.card.parse('nonsense')).toBeNull();
    expect(ANSWERS.position.parse('11')).toBe(11);
    expect(ANSWERS.card.format(11)).toBe('Q♥');
    expect(describeAnswer(11)).toBe('Position 11 is Q♥');
  });
});

const LIMITS = [1, 2, 4, 5, 10, STACK_SIZE];

describe.each(MODES.map((mode) => [mode.id, mode] as const))('mode %s', (_, mode) => {
  it.each(LIMITS)('builds valid questions for every position up to %i', (limit) => {
    for (const target of positionsUpTo(limit)) {
      const {context, choices} = makeQuestion(mode, target, limit);
      expect(choices).toHaveLength(4);
      expect(new Set(choices).size).toBe(4);
      expect(choices).toContain(target);
      // Wrong choices are never visible in the prompt...
      choices.filter((c) => c !== target).forEach((c) => expect(context).not.toContain(c));
      // ...and stay within the limit whenever the limit leaves enough candidates.
      if (limit - context.length >= 4) choices.forEach((c) => expect(c).toBeLessThanOrEqual(limit));
      context.forEach((c) => expect(c).toBeLessThanOrEqual(limit));
    }
  });
});

describe('grid mode', () => {
  const grid = MODES.find((mode) => mode.id === 'grid')!;

  it('shows the target at a random place in a window of 4 neighbours', () => {
    const offsets = new Set(
      [0, 0.25, 0.5, 0.75].map((r) => makeQuestion(grid, 20, STACK_SIZE, () => r).context.indexOf(20)),
    );
    expect(offsets).toEqual(new Set([0, 1, 2, 3]));
  });

  it('keeps the window inside the stack and the limit', () => {
    expect(makeQuestion(grid, 1, STACK_SIZE).context).toEqual([1, 2, 3, 4]);
    expect(makeQuestion(grid, 52, STACK_SIZE).context).toEqual([49, 50, 51, 52]);
    expect(makeQuestion(grid, 10, 10).context).toEqual([7, 8, 9, 10]);
  });
});

describe('settings', () => {
  it('falls back to defaults for missing or invalid storage', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('not json')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('null')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('{"limitEnabled":"yes","limit":99}')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('{"limitEnabled":true,"limit":10}')).toEqual({limitEnabled: true, limit: 10});
  });

  it('limits the quiz only when enabled', () => {
    expect(maxPosition({limitEnabled: false, limit: 10})).toBe(STACK_SIZE);
    expect(maxPosition({limitEnabled: true, limit: 10})).toBe(10);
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

    state = quizReducer(state, {type: 'restart'});
    expect(state).toMatchObject({index: 0, results: []});
    expect(state.order).toHaveLength(POSITIONS.length);
  });
});
