import {describe, expect, it} from 'vitest';
import {POSITIONS} from '@site/src/lib/stack';
import {buildChoices} from '@site/src/lib/random';
import {ANSWERS, describeAnswer, MODES} from './modes';
import {initQuiz, quizReducer} from './quiz';

describe('answers', () => {
  it('parses typed cards and positions into positions', () => {
    expect(ANSWERS.card.parse('qh')).toBe(11);
    expect(ANSWERS.card.parse('nonsense')).toBeNull();
    expect(ANSWERS.position.parse('11')).toBe(11);
    expect(ANSWERS.card.format(11)).toBe('Q♥');
    expect(describeAnswer(11)).toBe('Position 11 is Q♥');
  });
});

describe.each(MODES.map((mode) => [mode.id, mode] as const))('mode %s', (_, mode) => {
  it.each(POSITIONS)('offers 4 valid choices for position %i', (target) => {
    const exclude = mode.exclude?.(target) ?? [];
    const choices = buildChoices({answer: target, preferred: mode.distractors(target), pool: POSITIONS, exclude});
    expect(choices).toHaveLength(4);
    expect(new Set(choices).size).toBe(4);
    expect(choices).toContain(target);
    choices.filter((c) => c !== target).forEach((c) => expect(exclude).not.toContain(c));
  });
});

describe('quiz reducer', () => {
  it('asks every position once and scores answers', () => {
    let state = initQuiz();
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
