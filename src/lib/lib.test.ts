import {describe, expect, it} from 'vitest';
import {cardName, cardSymbol, parseCard, RANKS, SUITS} from './cards';
import {cardAt, MNEMONICA, neighbourhood, parsePosition, positionOf, POSITIONS, positionsUpTo} from './stack';
import {buildChoices, shuffle} from './random';

describe('cards', () => {
  it.each([
    ['QH', 'QH'],
    ['qh', 'QH'],
    [' q h ', 'QH'],
    ['Q♥', 'QH'],
    ['10s', 'TS'],
    ['TS', 'TS'],
    ['1d', 'AD'],
    ['ad', 'AD'],
    ['9♣', '9C'],
  ])('parses %j as %s', (input, expected) => {
    expect(parseCard(input)).toBe(expected);
  });

  it.each(['', 'Q', 'H', '11H', 'QX', 'QHH', '0S', 'queen of hearts'])('rejects %j', (input) => {
    expect(parseCard(input)).toBeNull();
  });

  it('names cards', () => {
    expect(cardName('QH')).toBe('Queen of Hearts');
    expect(cardSymbol('TS')).toBe('10♠');
  });
});

describe('stack', () => {
  it('contains every card exactly once', () => {
    const deck = RANKS.flatMap((rank) => SUITS.map((suit) => `${rank}${suit}`));
    expect([...MNEMONICA].sort()).toEqual(deck.sort());
  });

  it('maps positions and cards both ways', () => {
    expect(cardAt(1)).toBe('4C');
    expect(cardAt(52)).toBe('9D');
    expect(positionOf('QH')).toBe(11);
    POSITIONS.forEach((position) => expect(positionOf(cardAt(position))).toBe(position));
  });

  it('lists positions up to a limit', () => {
    expect(positionsUpTo(3)).toEqual([1, 2, 3]);
    expect(positionsUpTo(52)).toEqual(POSITIONS);
  });

  describe('neighbourhood', () => {
    /** Index of `position` in its window for a sequence of random values. */
    const offsets = (position: number, limit: number) =>
      [0, 0.25, 0.5, 0.75, 0.999].map((r) => neighbourhood(position, limit, 4, () => r).indexOf(position));

    it('places a middle card at every offset', () => {
      expect(offsets(11, 52)).toEqual([3, 2, 1, 0, 0]);
    });

    it('has no left neighbours for the first card and no right neighbours for the last', () => {
      expect(new Set(offsets(1, 52))).toEqual(new Set([0]));
      expect(new Set(offsets(2, 52))).toEqual(new Set([0, 1]));
      expect(new Set(offsets(52, 52))).toEqual(new Set([3]));
      expect(new Set(offsets(10, 10))).toEqual(new Set([3]));
    });

    it('always returns consecutive positions within 1..limit containing the card', () => {
      for (const limit of [1, 3, 4, 10, 52]) {
        for (const position of positionsUpTo(limit)) {
          for (const r of [0, 0.3, 0.6, 0.999]) {
            const window = neighbourhood(position, limit, 4, () => r);
            expect(window).toHaveLength(Math.min(4, limit));
            expect(window).toContain(position);
            expect(window[0]).toBeGreaterThanOrEqual(1);
            expect(window[window.length - 1]).toBeLessThanOrEqual(limit);
            window.forEach((p, i) => expect(p).toBe(window[0] + i));
          }
        }
      }
    });
  });

  it('parses positions', () => {
    expect(parsePosition(' 7 ')).toBe(7);
    expect(parsePosition('52')).toBe(52);
    ['0', '53', '-1', '3.5', 'abc', ''].forEach((input) => expect(parsePosition(input)).toBeNull());
  });
});

describe('random', () => {
  it('shuffles without losing items', () => {
    expect(shuffle(POSITIONS).sort((a, b) => a - b)).toEqual(POSITIONS);
  });

  it('builds distinct choices with the answer, preferring the given distractors', () => {
    const choices = buildChoices({answer: 10, preferred: [9, 11, 6], pool: POSITIONS, exclude: [11]});
    expect(choices).toHaveLength(4);
    expect(new Set(choices).size).toBe(4);
    expect(choices).toContain(10);
    expect(choices).toEqual(expect.arrayContaining([9, 6]));
    expect(choices).not.toContain(11);
  });

  it('ignores preferred values outside the pool and uses the fallback only when needed', () => {
    const small = buildChoices({answer: 2, preferred: [9], pool: [1, 2, 3], fallback: POSITIONS});
    expect(small).toHaveLength(4);
    expect(small).toEqual(expect.arrayContaining([1, 2, 3]));
    const enough = buildChoices({answer: 2, preferred: [9], pool: [1, 2, 3, 4, 5], fallback: POSITIONS});
    expect(enough.every((c) => c <= 5)).toBe(true);
  });
});
