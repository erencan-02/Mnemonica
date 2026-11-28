import {describe, expect, it} from 'vitest';
import {accuracy, addResult, averageMs, heatColor, parseStats, resetDeck, scoreShare, totals, weakest, type Stats} from './stats';

/** A single-card answer: right, or wrong (answered with the card after it). */
const answer = (target: number, correct: boolean, ms: number, hints = 0) => ({
  solution: [target],
  given: [correct ? target : target + 1],
  correct,
  ms,
  hints,
});

describe('statistics', () => {
  it('counts answers per deck and position', () => {
    let stats: Stats = {};
    stats = addResult(stats, 'mnemonica', answer(11, true, 2000));
    stats = addResult(stats, 'mnemonica', answer(11, false, 4000));
    stats = addResult(stats, 'aronson', answer(11, true, 1000));
    expect(stats.mnemonica[11]).toEqual({attempts: 2, correct: 1, points: 1, hinted: 0, ms: 6000});
    expect(accuracy(stats.mnemonica[11])).toBe(0.5);
    expect(averageMs(stats.mnemonica[11])).toBe(3000);
    expect(stats.aronson[11]).toEqual({attempts: 1, correct: 1, points: 1, hinted: 0, ms: 1000});
  });

  it('adds up a deck and resets only that deck', () => {
    let stats: Stats = {};
    stats = addResult(stats, 'mnemonica', answer(1, true, 1000));
    stats = addResult(stats, 'mnemonica', answer(2, false, 3000));
    stats = addResult(stats, 'aronson', answer(1, true, 500));
    expect(totals(stats.mnemonica)).toEqual({attempts: 2, correct: 1, points: 1, hinted: 0, ms: 4000});
    expect(totals(undefined)).toEqual({attempts: 0, correct: 0, points: 0, hinted: 0, ms: 0});
    expect(resetDeck(stats, 'mnemonica')).toEqual({aronson: stats.aronson});
  });

  it('lists the weakest positions: least accurate, then slowest', () => {
    let stats: Stats = {};
    stats = addResult(stats, 'm', answer(5, true, 1000));
    stats = addResult(stats, 'm', answer(6, false, 1000));
    stats = addResult(stats, 'm', answer(7, true, 9000));
    stats = addResult(stats, 'm', answer(8, false, 5000));
    expect(weakest(stats.m)).toEqual([8, 6, 7, 5]);
    expect(weakest(stats.m, 2)).toEqual([8, 6]);
    expect(weakest(undefined)).toEqual([]);
  });

  it('records which cards needed hints, and scores them lower', () => {
    let stats: Stats = {};
    stats = addResult(stats, 'm', answer(4, true, 1000, 2));
    stats = addResult(stats, 'm', answer(4, true, 1000));
    expect(stats.m[4]).toEqual({attempts: 2, correct: 2, points: 1.5, hinted: 1, ms: 2000});
    expect(scoreShare(stats.m[4])).toBe(0.75);
    // A right answer with hints counts as weaker than one without.
    stats = addResult(stats, 'm', answer(9, true, 1000));
    expect(weakest(stats.m)).toEqual([4, 9]);
  });

  it('colours from red to green', () => {
    expect(heatColor(0)).toBe('hsl(0 70% 42%)');
    expect(heatColor(0.5)).toBe('hsl(60 70% 42%)');
    expect(heatColor(1)).toBe('hsl(120 70% 42%)');
    expect(heatColor(2)).toBe('hsl(120 70% 42%)');
  });

  it('reads stored statistics, dropping anything malformed', () => {
    const stored = JSON.stringify({
      mnemonica: {11: {attempts: 2, correct: 1, ms: 10}, 99: {attempts: 1, correct: 1, ms: 1}, 3: {attempts: 1, correct: 2, ms: 1}},
      broken: 'x',
    });
    // Tallies stored before hints existed count as hint-free.
    expect(parseStats(stored)).toEqual({mnemonica: {11: {attempts: 2, correct: 1, points: 1, hinted: 0, ms: 10}}});
    const withHints = JSON.stringify({m: {5: {attempts: 2, correct: 2, points: 1.5, hinted: 1, ms: 9}, 6: {attempts: 1, correct: 1, points: 2, hinted: 0, ms: 1}}});
    expect(parseStats(withHints)).toEqual({m: {5: {attempts: 2, correct: 2, points: 1.5, hinted: 1, ms: 9}}});
    expect(parseStats('nope')).toEqual({});
    expect(parseStats(null)).toEqual({});
  });
});

describe('statistics of selections', () => {
  it('count each card of the solution, right if it was picked', () => {
    const stats = addResult({}, 'm', {solution: [11, 13, 46, 48], given: [11, 13, 46, 47], correct: false, ms: 8000, hints: 0});
    expect(stats.m[11]).toEqual({attempts: 1, correct: 1, points: 1, hinted: 0, ms: 2000});
    expect(stats.m[48]).toEqual({attempts: 1, correct: 0, points: 0, hinted: 0, ms: 2000});
    expect(stats.m[47]).toBeUndefined();
  });
});
