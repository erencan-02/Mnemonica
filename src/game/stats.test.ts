import {describe, expect, it} from 'vitest';
import {accuracy, addResult, averageMs, heatColor, parseStats, resetDeck, totals, weakest, type Stats} from './stats';

const answer = (target: number, correct: boolean, ms: number) => ({target, correct, ms});

describe('statistics', () => {
  it('counts answers per deck and position', () => {
    let stats: Stats = {};
    stats = addResult(stats, 'mnemonica', answer(11, true, 2000));
    stats = addResult(stats, 'mnemonica', answer(11, false, 4000));
    stats = addResult(stats, 'aronson', answer(11, true, 1000));
    expect(stats.mnemonica[11]).toEqual({attempts: 2, correct: 1, ms: 6000});
    expect(accuracy(stats.mnemonica[11])).toBe(0.5);
    expect(averageMs(stats.mnemonica[11])).toBe(3000);
    expect(stats.aronson[11]).toEqual({attempts: 1, correct: 1, ms: 1000});
  });

  it('adds up a deck and resets only that deck', () => {
    let stats: Stats = {};
    stats = addResult(stats, 'mnemonica', answer(1, true, 1000));
    stats = addResult(stats, 'mnemonica', answer(2, false, 3000));
    stats = addResult(stats, 'aronson', answer(1, true, 500));
    expect(totals(stats.mnemonica)).toEqual({attempts: 2, correct: 1, ms: 4000});
    expect(totals(undefined)).toEqual({attempts: 0, correct: 0, ms: 0});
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
    expect(parseStats(stored)).toEqual({mnemonica: {11: {attempts: 2, correct: 1, ms: 10}}});
    expect(parseStats('nope')).toEqual({});
    expect(parseStats(null)).toEqual({});
  });
});
