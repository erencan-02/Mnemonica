import {describe, expect, it} from 'vitest';
import {cardName, cardSymbol, parseCard, RANKS, SUITS} from './cards';
import {FULL_RANGE, isFullRange, neighbourhood, parseInteger, parsePosition, POSITIONS, positionsIn, type Range} from './positions';
import {cyclic, DEFAULT_STACK, defineStack, findStack, listed, STACKS} from './stacks';
import {buildChoices, shuffle} from './random';
import {formatDuration} from './format';
import {readJson} from './json';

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

describe('stacks', () => {
  const deck = RANKS.flatMap((rank) => SUITS.map((suit) => `${rank}${suit}`)).sort();
  const order = (id: string) => findStack(id)!.cards.join(' ');

  it.each(STACKS.map((stack) => [stack.id, stack] as const))('%s contains every card once and maps both ways', (_, stack) => {
    expect([...stack.cards].sort()).toEqual(deck);
    POSITIONS.forEach((position) => expect(stack.positionOf(stack.cardAt(position))).toBe(position));
  });

  it('has unique ids, Mnemonica first as the default', () => {
    expect(new Set(STACKS.map((stack) => stack.id)).size).toBe(STACKS.length);
    expect(DEFAULT_STACK.id).toBe('mnemonica');
    expect(findStack('nope')).toBeUndefined();
  });

  it('knows the published orders', () => {
    expect(order('mnemonica')).toMatch(/^4C 2H 7D 3C 4H 6D AS 5H 9S 2S QH .* 6C AH 9D$/);
    expect(DEFAULT_STACK.positionOf('QH')).toBe(11);
    expect(order('aronson')).toMatch(/^JS KC 5C 2H 9S AS 3H 6C 8D AC .* 2C 9D$/);
    expect(findStack('aronson')!.positionOf('QH')).toBe(26);
    expect(order('si-stebbins')).toMatch(/^AC 4H 7S TD KC 3H 6S 9D QC 2H 5S 8D JC AH 4S/);
    expect(order('eight-kings')).toMatch(/^8C KH 3S TD 2C 7H 9S 5D QC 4H AS 6D JC 8H KS/);
  });

  it('rejects incomplete or invalid orders', () => {
    expect(() => defineStack({id: 'x', name: 'x', description: ''}, listed('AS 2S'))).toThrow();
    expect(() => defineStack({id: 'x', name: 'x', description: ''}, cyclic(() => 'A', ['S']))).toThrow();
    expect(() => listed('AS ZZ')).toThrow();
  });
});

describe('positions', () => {
  it('lists the positions of a range', () => {
    expect(positionsIn({from: 3, to: 5})).toEqual([3, 4, 5]);
    expect(positionsIn(FULL_RANGE)).toEqual(POSITIONS);
    expect(isFullRange(FULL_RANGE)).toBe(true);
    expect(isFullRange({from: 2, to: 52})).toBe(false);
  });

  describe('neighbourhood', () => {
    /** Index of `position` in its window for a sequence of random values. */
    const offsets = (position: number, range: Range = FULL_RANGE) =>
      [0, 0.25, 0.5, 0.75, 0.999].map((r) => neighbourhood(position, range, 4, () => r).indexOf(position));

    it('places a middle card at every offset', () => {
      expect(offsets(11)).toEqual([3, 2, 1, 0, 0]);
    });

    it('has no left neighbours for the first card and no right neighbours for the last', () => {
      expect(new Set(offsets(1))).toEqual(new Set([0]));
      expect(new Set(offsets(2))).toEqual(new Set([0, 1]));
      expect(new Set(offsets(52))).toEqual(new Set([3]));
      expect(new Set(offsets(10, {from: 1, to: 10}))).toEqual(new Set([3]));
      expect(new Set(offsets(27, {from: 27, to: 40}))).toEqual(new Set([0]));
      expect(new Set(offsets(40, {from: 27, to: 40}))).toEqual(new Set([3]));
    });

    it('always returns consecutive positions within the range containing the card', () => {
      for (const range of [{from: 1, to: 1}, {from: 1, to: 3}, {from: 5, to: 8}, {from: 27, to: 40}, FULL_RANGE]) {
        for (const position of positionsIn(range)) {
          for (const r of [0, 0.3, 0.6, 0.999]) {
            const window = neighbourhood(position, range, 4, () => r);
            expect(window).toHaveLength(Math.min(4, range.to - range.from + 1));
            expect(window).toContain(position);
            expect(window[0]).toBeGreaterThanOrEqual(range.from);
            expect(window[window.length - 1]).toBeLessThanOrEqual(range.to);
            window.forEach((p, i) => expect(p).toBe(window[0] + i));
          }
        }
      }
    });
  });

  it('parses positions and bounded integers', () => {
    expect(parsePosition(' 7 ')).toBe(7);
    expect(parsePosition('52')).toBe(52);
    ['0', '53', '-1', '3.5', 'abc', ''].forEach((input) => expect(parsePosition(input)).toBeNull());
    expect(parseInteger('300', 1, 300)).toBe(300);
    expect(parseInteger('301', 1, 300)).toBeNull();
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

describe('format and storage helpers', () => {
  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0.0 s');
    expect(formatDuration(12_345)).toBe('12.3 s');
    expect(formatDuration(59_999)).toBe('59.9 s');
    expect(formatDuration(65_200)).toBe('1:05.2');
    expect(formatDuration(-5)).toBe('0.0 s');
  });

  it('reads stored JSON leniently', () => {
    expect(readJson('{"a":1}')).toEqual({a: 1});
    expect(readJson('nope')).toBeUndefined();
    expect(readJson(null)).toBeUndefined();
  });
});
