import {describe, expect, it} from 'vitest';
import {FULL_RANGE, POSITIONS, positionsIn, type Range} from '@site/src/lib/positions';
import {DEFAULT_STACK, findStack, STACKS} from '@site/src/lib/stacks';
import {ANSWERS, makeQuestion, MODES, questionTargets, type Round} from './modes';
import {initQuiz, quizReducer} from './quiz';
import {DEFAULT_SETTINGS, parseSettings, practiceRange, selectedStack, timeLimit} from './settings';

const MNEMONICA = DEFAULT_STACK;
const ARONSON = findStack('aronson')!;
const round = (range: Range = FULL_RANGE, stack = MNEMONICA): Round => ({stack, range});
const upTo = (to: number): Range => ({from: 1, to});
const mode = (id: string) => MODES.find((m) => m.id === id)!;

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

const RANGES: Range[] = [upTo(1), upTo(2), upTo(4), upTo(5), upTo(10), {from: 27, to: 40}, {from: 50, to: 52}, FULL_RANGE];
const inRange = ({from, to}: Range) => (position: number) => position >= from && position <= to;

describe.each(MODES.map((m) => [m.id, m] as const))('mode %s', (_, m) => {
  it.each(STACKS.flatMap((stack) => RANGES.map((range) => [stack.id, range.from, range.to, stack, range] as const)))(
    'builds valid questions in %s for %i–%i',
    (_id, _from, _to, stack, range) => {
      const within = inRange(range);
      for (const target of questionTargets(m, range)) {
        expect(within(target)).toBe(true);
        const {context, choices} = makeQuestion(m, target, {stack, range});
        expect(choices).toHaveLength(4);
        expect(new Set(choices).size).toBe(4);
        expect(choices).toContain(target);
        // Wrong choices are never visible in the prompt...
        choices.filter((c) => c !== target).forEach((c) => expect(context).not.toContain(c));
        // ...and stay within the range whenever it leaves enough candidates.
        if (range.to - range.from + 1 - context.length >= 4) choices.forEach((c) => expect(within(c)).toBe(true));
        context.forEach((c) => expect(within(c)).toBe(true));
      }
    },
  );
});

describe('grid mode', () => {
  const grid = mode('grid');

  it('shows the target at a random place in a window of 4 neighbours', () => {
    const offsets = new Set([0, 0.25, 0.5, 0.75].map((r) => makeQuestion(grid, 20, round(), () => r).context.indexOf(20)));
    expect(offsets).toEqual(new Set([0, 1, 2, 3]));
  });

  it('keeps the window inside the stack and the range', () => {
    expect(makeQuestion(grid, 1, round()).context).toEqual([1, 2, 3, 4]);
    expect(makeQuestion(grid, 52, round()).context).toEqual([49, 50, 51, 52]);
    expect(makeQuestion(grid, 10, round(upTo(10))).context).toEqual([7, 8, 9, 10]);
    expect(makeQuestion(grid, 27, round({from: 27, to: 40})).context).toEqual([27, 28, 29, 30]);
  });
});

describe('next card mode', () => {
  const next = mode('next-card');

  it('asks every card in range except the first, which has no predecessor in it', () => {
    expect(questionTargets(next, upTo(10))).toEqual(positionsIn(upTo(10)).slice(1));
    expect(questionTargets(next, {from: 27, to: 30})).toEqual([28, 29, 30]);
    expect(questionTargets(next, upTo(1))).toEqual([]);
  });

  it('shows the previous card and never offers it as an answer', () => {
    for (const target of questionTargets(next, FULL_RANGE)) {
      const {context, choices} = makeQuestion(next, target, round());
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
    expect(parseSettings('{"limitEnabled":"yes","start":0,"limit":99,"stack":"nope","timerSeconds":0}')).toEqual(DEFAULT_SETTINGS);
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

  it('defaults to Mnemonica, multiple choice, the whole stack and no timer', () => {
    expect(DEFAULT_SETTINGS.answerStyle).toBe('choice');
    expect(selectedStack(DEFAULT_SETTINGS)).toBe(MNEMONICA);
    expect(practiceRange(DEFAULT_SETTINGS)).toEqual(FULL_RANGE);
    expect(timeLimit(DEFAULT_SETTINGS)).toBeNull();
  });

  it('applies the range, deck and timer only as configured', () => {
    expect(practiceRange({...DEFAULT_SETTINGS, start: 27, limit: 40})).toEqual(FULL_RANGE);
    expect(practiceRange({...DEFAULT_SETTINGS, limitEnabled: true, limit: 10})).toEqual(upTo(10));
    expect(practiceRange({...DEFAULT_SETTINGS, limitEnabled: true, start: 27, limit: 40})).toEqual({from: 27, to: 40});
    expect(practiceRange({...DEFAULT_SETTINGS, limitEnabled: true, start: 40, limit: 27})).toEqual({from: 27, to: 40});
    expect(selectedStack({...DEFAULT_SETTINGS, stack: 'aronson'})).toBe(ARONSON);
    expect(timeLimit({...DEFAULT_SETTINGS, timerSeconds: 5})).toBeNull();
    expect(timeLimit({...DEFAULT_SETTINGS, timerEnabled: true, timerSeconds: 5})).toBe(5);
  });
});

describe('quiz reducer', () => {
  it('asks every position in range once and scores answers', () => {
    expect([...initQuiz(positionsIn({from: 27, to: 40})).order].sort((a, b) => a - b)).toEqual(positionsIn({from: 27, to: 40}));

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
  const start = () => initQuiz(questionTargets(survival, upTo(10)), survival.survival);

  it('asks the cards in stack order after the first one', () => {
    expect(start().order).toEqual(positionsIn(upTo(10)).slice(1));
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
