import {describe, expect, it} from 'vitest';
import {FULL_RANGE, POSITIONS, positionsIn, type Range} from '@site/src/lib/positions';
import {DEFAULT_STACK, findStack, STACKS} from '@site/src/lib/stacks';
import {
  ANSWERS,
  buildQuestions,
  distanceOf,
  displayedAt,
  keepChoicesInPlace,
  makeQuestion,
  MODES,
  questionTargets,
  type Question,
  type Round,
} from './modes';
import {initQuiz, PENALTY_SECONDS, quizReducer, runTime, score, type Result} from './quiz';
import {HINT_COST, HINTS, offersHints, points} from './hints';
import {parseRecords, recordKey} from './records';
import {DEFAULT_SETTINGS, parseSettings, practiceRange, selectedStack, timeLimit} from './settings';

const MNEMONICA = DEFAULT_STACK;
const ARONSON = findStack('aronson')!;
const round = (range: Range = FULL_RANGE, stack = MNEMONICA): Round => ({stack, range});
const upTo = (to: number): Range => ({from: 1, to});
const mode = (id: string) => MODES.find((m) => m.id === id)!;
/** Bare questions for reducer tests: only the targets matter there. */
const asQuestions = (targets: readonly number[]): Question[] =>
  targets.map((target) => ({target, context: [], solution: [target], choices: [target]}));
const targetsOf = (questions: Question[]) => questions.map((question) => question.target);

describe('answers', () => {
  it('parses typed cards and positions into positions', () => {
    expect(ANSWERS.card.parse('qh', MNEMONICA)).toBe(11);
    expect(ANSWERS.card.parse('qh', ARONSON)).toBe(26);
    expect(ANSWERS.card.parse('nonsense', MNEMONICA)).toBeNull();
    expect(ANSWERS.position.parse('11', MNEMONICA)).toBe(11);
    expect(ANSWERS.card.format([11], MNEMONICA)).toBe('Q♥');
    expect(ANSWERS.card.format([1], ARONSON)).toBe('J♠');
  });
});

const RANGES: Range[] = [upTo(1), upTo(2), upTo(4), upTo(5), upTo(10), {from: 27, to: 40}, {from: 50, to: 52}, FULL_RANGE];
const inRange = ({from, to}: Range) => (position: number) => position >= from && position <= to;

describe.each(MODES.map((m) => [m.id, m] as const))('mode %s', (_, m) => {
  it.each(STACKS.flatMap((stack) => RANGES.map((range) => [stack.id, range.from, range.to, stack, range] as const)))(
    'builds valid questions in %s for %i–%i',
    (_id, _from, _to, stack, range) => {
      const within = inRange(range);
      for (const target of questionTargets(m, range, stack)) {
        expect(within(target)).toBe(true);
        const {context, choices, solution} = makeQuestion(m, target, {stack, range});
        expect(solution).toContain(target);
        solution.forEach((position) => expect(within(position)).toBe(true));
        if (m.answer === 'selection') {
          // Answered by picking positions, not from choices.
          expect(choices).toEqual([]);
          continue;
        }
        expect(solution).toEqual([target]);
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
    expect(questionTargets(next, upTo(10), MNEMONICA)).toEqual(positionsIn(upTo(10)).slice(1));
    expect(questionTargets(next, {from: 27, to: 30}, MNEMONICA)).toEqual([28, 29, 30]);
    expect(questionTargets(next, upTo(1), MNEMONICA)).toEqual([]);
  });

  it('shows the previous card and never offers it as an answer', () => {
    for (const target of questionTargets(next, FULL_RANGE, MNEMONICA)) {
      const {context, choices} = makeQuestion(next, target, round());
      expect(context).toEqual([target - 1]);
      expect(choices).not.toContain(target - 1);
    }
  });

  it('explains the answer without positions', () => {
    expect(next.explain({target: 11, context: [10], solution: [11]}, MNEMONICA)).toBe('2♠ is followed by Q♥');
    expect(next.explain({target: 2, context: [1], solution: [2]}, ARONSON)).toBe('J♠ is followed by K♣');
    expect(next.question({target: 11, context: [10], solution: [11]}, MNEMONICA)).not.toMatch(/\d/);
  });
});

describe('distance mode', () => {
  const distance = mode('distance');

  it('asks every card at least two places into the range', () => {
    expect(questionTargets(distance, upTo(10), MNEMONICA)).toEqual(positionsIn({from: 3, to: 10}));
    expect(questionTargets(distance, {from: 27, to: 30}, MNEMONICA)).toEqual([29, 30]);
    expect(questionTargets(distance, upTo(2), MNEMONICA)).toEqual([]);
  });

  it('counts 2 to 10 places from a card inside the range', () => {
    const counts = new Set<number>();
    for (const range of [FULL_RANGE, {from: 27, to: 40}]) {
      for (const target of questionTargets(distance, range, MNEMONICA)) {
        for (const r of [0, 0.5, 0.999]) {
          const question = makeQuestion(distance, target, round(range), () => r);
          const count = distanceOf(question);
          counts.add(count);
          expect(count).toBeGreaterThanOrEqual(2);
          expect(count).toBeLessThanOrEqual(10);
          expect(question.context[0]).toBeGreaterThanOrEqual(range.from);
        }
      }
    }
    expect(counts).toEqual(new Set([2, 3, 4, 5, 6, 7, 8, 9, 10]));
  });

  it('asks and explains with the count, never with positions', () => {
    const facts = {target: 11, context: [6], solution: [11]};
    expect(distance.question(facts, MNEMONICA)).toBe('Which card is 5 places after it?');
    expect(distance.explain(facts, MNEMONICA)).toBe('5 places after 6♦ is Q♥');
  });

  it('offers off-by-one and off-by-two counts as wrong answers', () => {
    expect(distance.distractors({target: 20, context: [15], solution: [20]}, MNEMONICA)).toEqual([19, 21, 18, 22]);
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
    expect(parseSettings('{"answerStyle":"voice"}').answerStyle).toBe('voice');
    expect(parseSettings('{"answerStyle":"shout"}').answerStyle).toBe('choice');
  });

  it('defaults to Mnemonica, multiple choice, the whole stack and no timer', () => {
    expect(DEFAULT_SETTINGS.answerStyle).toBe('choice');
    expect(selectedStack(DEFAULT_SETTINGS)).toBe(MNEMONICA);
    expect(practiceRange(DEFAULT_SETTINGS)).toEqual(FULL_RANGE);
    expect(timeLimit(DEFAULT_SETTINGS)).toBeNull();
  });

  it('keeps sound and vibration off by default', () => {
    expect(DEFAULT_SETTINGS).toMatchObject({sound: false, vibration: false});
    expect(parseSettings('{"sound":true,"vibration":"yes"}')).toMatchObject({sound: true, vibration: false});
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

describe('questions of a round', () => {
  it('asks every position in range once, shuffled', () => {
    const range = {from: 27, to: 40};
    const targets = targetsOf(buildQuestions(mode('number-to-card'), round(range)));
    expect([...targets].sort((a, b) => a - b)).toEqual(positionsIn(range));
  });
});

describe('quiz reducer', () => {
  it('scores and times answers, keeping each question with its result', () => {
    let state = initQuiz(asQuestions(POSITIONS), {}, 1000);
    const first = state.questions[0].target;
    state = quizReducer(state, {type: 'next', at: 1100});
    expect(state.index).toBe(0); // cannot skip an unanswered question

    state = quizReducer(state, {type: 'answer', given: [first], at: 3500});
    state = quizReducer(state, {type: 'answer', given: [-1], at: 3600}); // second answer is ignored
    expect(state.results).toEqual([{target: first, context: [], solution: [first], given: [first], correct: true, ms: 2500, hints: 0}]);

    // The clock restarts when the next question is shown, not when the previous one was answered.
    state = quizReducer(state, {type: 'next', at: 10_000});
    state = quizReducer(state, {type: 'answer', given: [-1], at: 11_000});
    expect(state.results[1]).toMatchObject({correct: false, ms: 1000});

    // A timeout counts as wrong and moves on by itself.
    state = quizReducer(state, {type: 'next', at: 12_000});
    const timedOut = state.questions[state.index].target;
    state = quizReducer(state, {type: 'timeout', at: 22_000});
    expect(state.results[2]).toEqual({target: timedOut, context: [], solution: [timedOut], given: null, correct: false, ms: 10_000, hints: 0});
    expect(state.index).toBe(3);
    expect(state.askedAt).toBe(22_000);

    const fresh = asQuestions([5, 6]);
    state = quizReducer(state, {type: 'restart', questions: fresh, at: 30_000});
    expect(state).toEqual({questions: fresh, index: 0, results: [], pace: {}, askedAt: 30_000, hints: 0});
  });
});

describe('survival', () => {
  const survival = mode('survival');
  const start = () => initQuiz(buildQuestions(survival, round(upTo(10))), survival.pace, 0);

  it('asks the cards in stack order after the first one', () => {
    expect(targetsOf(start().questions)).toEqual(positionsIn(upTo(10)).slice(1));
  });

  it('moves on by itself after correct answers and ends at the first mistake', () => {
    let state = quizReducer(start(), {type: 'answer', given: [2], at: 1});
    expect(state.index).toBe(1);
    expect(quizReducer(state, {type: 'next', at: 2})).toBe(state); // nothing to confirm

    state = quizReducer(state, {type: 'answer', given: [7], at: 3});
    expect(state.index).toBe(state.questions.length);
    expect(state.results.map((result) => result.correct)).toEqual([true, false]);

    // Finished: further answers are ignored, restart starts again from the top.
    expect(quizReducer(state, {type: 'answer', given: [4], at: 4})).toBe(state);
    const restarted = quizReducer(state, {type: 'restart', questions: start().questions, at: 5});
    expect(restarted).toMatchObject({index: 0, results: [], pace: survival.pace});
    expect(targetsOf(restarted.questions)).toEqual(targetsOf(start().questions));
  });

  it('ends on a timeout', () => {
    const state = quizReducer(start(), {type: 'timeout', at: 10});
    expect(state.index).toBe(state.questions.length);
    expect(state.results).toEqual([{target: 2, context: [1], solution: [2], given: null, correct: false, ms: 10, hints: 0}]);
  });
});

describe('speed run', () => {
  const speed = mode('speed-run');
  const start = () => initQuiz(buildQuestions(speed, round(upTo(5))), speed.pace, 0);

  it('asks the cards in order and keeps going after mistakes', () => {
    let state = start();
    expect(targetsOf(state.questions)).toEqual([2, 3, 4, 5]);
    state = quizReducer(state, {type: 'answer', given: [2], at: 1000});
    state = quizReducer(state, {type: 'answer', given: [9], at: 2500});
    state = quizReducer(state, {type: 'answer', given: [4], at: 3000});
    expect(state.index).toBe(3);
    expect(state.results.map((result) => result.ms)).toEqual([1000, 1500, 500]);
  });

  it('scores the time with a penalty per mistake', () => {
    const result = (correct: boolean, ms: number, hints = 0): Result => ({
      target: 2,
      context: [1],
      solution: [2],
      given: [correct ? 2 : 3],
      correct,
      ms,
      hints,
    });
    expect(runTime([result(true, 1000), result(false, 1500), result(true, 500)])).toBe(3000 + PENALTY_SECONDS * 1000);
    // Each hint costs a quarter of the penalty.
    expect(runTime([result(true, 1000, 2)])).toBe(1000 + 0.5 * PENALTY_SECONDS * 1000);
    expect(runTime([])).toBe(0);
  });

  it('keeps best times per mode, deck, range and answer style', () => {
    expect(recordKey('speed-run', round({from: 27, to: 40}, ARONSON), 'type')).toBe('speed-run:aronson:27-40:type');
    expect(parseRecords('{"a":1234,"b":-1,"c":"x"}')).toEqual({a: 1234});
    expect(parseRecords('broken')).toEqual({});
    expect(parseRecords(null)).toEqual({});
  });
});

describe('steady choice slots in in-order modes', () => {
  const question = (target: number, choices: number[]): Question => ({target, context: [target - 1], solution: [target], choices});

  it('keeps every repeated choice in its slot and fills the rest with the new ones, in order', () => {
    const kept = keepChoicesInPlace([question(2, [9, 3, 2, 4]), question(3, [3, 7, 4, 8])]);
    expect(kept[0].choices).toEqual([9, 3, 2, 4]);
    expect(kept[1].choices).toEqual([7, 3, 8, 4]); // 3 and 4 stay put, 7 and 8 fill the gaps
  });

  it('leaves a question alone when nothing repeats', () => {
    const questions = [question(2, [9, 2, 6, 5]), question(3, [3, 7, 8, 4])];
    expect(keepChoicesInPlace(questions)).toEqual(questions);
  });

  it.each(['survival', 'speed-run'])('holds for every %s round, whatever the shuffle', (id) => {
    for (let seed = 1; seed <= 200; seed++) {
      let state = seed;
      const random = () => ((state = (state * 16807) % 2147483647) - 1) / 2147483646;
      const questions = buildQuestions(mode(id), round(FULL_RANGE), random);
      expect(questions.map((q) => q.target)).toEqual(positionsIn(FULL_RANGE).slice(1));
      questions.forEach((q, i) => {
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices).toContain(q.target);
        if (i === 0) return;
        // Every card offered in both questions sits in the same slot, the answer included.
        questions[i - 1].choices.forEach((card, slot) => {
          if (q.choices.includes(card)) expect(q.choices[slot]).toBe(card);
        });
      });
    }
  });

  it.each(['survival', 'speed-run'])('never offers the next answer as a wrong option in a %s chain', (id) => {
    for (const range of [FULL_RANGE, {from: 27, to: 40}, upTo(5)]) {
      for (let seed = 1; seed <= 100; seed++) {
        let state = seed;
        const random = () => ((state = (state * 16807) % 2147483647) - 1) / 2147483646;
        const questions = buildQuestions(mode(id), round(range), random);
        questions.forEach((q, i) => {
          const next = questions[i + 1];
          if (next) expect(q.choices).not.toContain(next.target);
          expect(q.choices).toContain(q.target);
          expect(new Set(q.choices).size).toBe(4);
        });
      }
    }
  });

  it('can be told which positions to avoid as wrong options', () => {
    for (let seed = 1; seed <= 50; seed++) {
      let state = seed;
      const random = () => ((state = (state * 16807) % 2147483647) - 1) / 2147483646;
      const {choices} = makeQuestion(mode('next-card'), 11, round(), random, [12, 13]);
      expect(choices).not.toContain(12);
      expect(choices).not.toContain(13);
      expect(choices).toContain(11);
    }
  });

  it('keeps the same cards as the question would have had, only reordered', () => {
    const plain = [question(2, [9, 3, 2, 4]), question(3, [3, 7, 4, 8])];
    const kept = keepChoicesInPlace(plain);
    kept.forEach((q, i) => expect([...q.choices].sort()).toEqual([...plain[i].choices].sort()));
  });

  it('does not apply to shuffled modes', () => {
    const questions = buildQuestions(mode('next-card'), round(upTo(10)));
    expect(questions.map((q) => q.target).sort((a, b) => a - b)).toEqual(positionsIn(upTo(10)).slice(1));
  });
});

describe('hints', () => {
  it('reveal colour, then suit, then rank', () => {
    expect(HINTS.map((hint) => hint.reveal('QH'))).toEqual(['Red', '♥ Hearts', 'Queen']);
    expect(HINTS.map((hint) => hint.reveal('TS'))).toEqual(['Black', '♠ Spades', 'Ten']);
  });

  it('cost a quarter of the point each; wrong answers score nothing', () => {
    expect(HINT_COST).toBe(0.25);
    expect(points({correct: true, hints: 0})).toBe(1);
    expect(points({correct: true, hints: 3})).toBe(0.25);
    expect(points({correct: false, hints: 1})).toBe(0);
  });

  it('are counted per question, up to three, and reset for the next one', () => {
    let state = initQuiz(asQuestions([5, 6]), {}, 0);
    for (let i = 0; i < 5; i++) state = quizReducer(state, {type: 'hint'});
    expect(state.hints).toBe(3);
    state = quizReducer(state, {type: 'answer', given: [5], at: 100});
    expect(quizReducer(state, {type: 'hint'})).toBe(state); // no hints after answering
    expect(state.results[0]).toMatchObject({correct: true, hints: 3});
    state = quizReducer(state, {type: 'next', at: 200});
    expect(state.hints).toBe(0);
    state = quizReducer(state, {type: 'answer', given: [6], at: 300});
    expect(score(state.results)).toBe(1.25);
  });

  it('exist for modes answered with a card', () => {
    expect(MODES.filter(offersHints).map((m) => m.id)).toEqual(['number-to-card', 'grid', 'next-card', 'distance', 'survival', 'speed-run']);
  });
});

describe('find all four', () => {
  const four = mode('find-four');

  it('asks each rank once, through its first card in the range', () => {
    const targets = questionTargets(four, FULL_RANGE, MNEMONICA);
    expect(targets).toHaveLength(13);
    expect(new Set(targets.map((p) => MNEMONICA.cardAt(p)[0])).size).toBe(13);
    // In 33–40 (8C TS KH JC 7S TH AD 4S) the Tens come up once, through position 34.
    expect(questionTargets(four, {from: 33, to: 40}, MNEMONICA)).toEqual([33, 34, 35, 36, 37, 39, 40]);
  });

  it('wants every card of the rank within the range', () => {
    const queens = makeQuestion(four, 11, round());
    expect(queens.solution).toEqual([11, 13, 46, 48]);
    expect(queens.choices).toEqual([]);
    expect(four.question(queens, MNEMONICA)).toBe('Where are the four Queens?');
    expect(four.explain(queens, MNEMONICA)).toBe('The Queens are at 11, 13, 46 and 48');

    const tens = makeQuestion(four, 34, round({from: 33, to: 40}));
    expect(tens.solution).toEqual([34, 38]);
    expect(four.question(tens, MNEMONICA)).toBe('Where are the 2 Tens?');
    const ace = makeQuestion(four, 39, round({from: 33, to: 40}));
    expect(four.question(ace, MNEMONICA)).toBe('Where is the Ace?');
    expect(four.question(makeQuestion(four, 6, round()), MNEMONICA)).toBe('Where are the four Sixes?');
  });

  it('is right only for exactly the solution, in any order', () => {
    const questions = [makeQuestion(four, 11, round()), makeQuestion(four, 11, round())];
    let state = initQuiz(questions, {}, 0);
    state = quizReducer(state, {type: 'answer', given: [48, 11, 46, 13], at: 1});
    expect(state.results[0]).toMatchObject({correct: true, given: [11, 13, 46, 48]});
    state = quizReducer(state, {type: 'next', at: 2});
    state = quizReducer(state, {type: 'answer', given: [11, 13, 46, 47], at: 3});
    expect(state.results[1].correct).toBe(false);
  });
});

describe('spot the error', () => {
  const spot = mode('spot-the-error');

  it('swaps the target with another card of an 8-card stretch inside the range', () => {
    for (const range of [FULL_RANGE, {from: 33, to: 40}, upTo(3)]) {
      for (let seed = 1; seed <= 30; seed++) {
        let state = seed;
        const random = () => ((state = (state * 16807) % 2147483647) - 1) / 2147483646;
        for (const question of buildQuestions(spot, round(range), random)) {
          const {target, context, solution} = question;
          expect(context).toHaveLength(Math.min(8, range.to - range.from + 1));
          expect(solution).toHaveLength(2);
          expect(solution).toContain(target);
          expect(solution[0]).toBeLessThan(solution[1]);
          solution.forEach((position) => expect(context).toContain(position));
          // Exactly the pair is misplaced.
          const shown = context.map((position) => displayedAt(spot, position, question));
          expect(shown.filter((card, i) => card !== context[i]).sort((a, b) => a - b)).toEqual(solution);
        }
      }
    }
  });

  it('needs at least two cards', () => {
    expect(questionTargets(spot, upTo(1), MNEMONICA)).toEqual([]);
    expect(questionTargets(spot, upTo(2), MNEMONICA)).toEqual([1, 2]);
  });

  it('asks and explains', () => {
    const facts = {target: 11, context: [9, 10, 11, 12], solution: [11, 12]};
    expect(spot.question(facts, MNEMONICA)).toBe('Which two cards have swapped places?');
    expect(spot.explain(facts, MNEMONICA)).toBe('Q♥ belongs at 11 and 3♦ at 12');
  });
});
