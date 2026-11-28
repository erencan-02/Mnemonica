import {describe, expect, it} from 'vitest';
import {cardName, cardSymbol, parseCard, RANKS, SUITS} from './cards';
import {cardAt, GRID_ROWS, gridRow, MNEMONICA, parsePosition, positionOf, POSITIONS} from './stack';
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

  it('splits the stack into 13 rows of 4', () => {
    expect(GRID_ROWS).toHaveLength(13);
    expect(gridRow(11)).toEqual([9, 10, 11, 12]);
    expect(gridRow(52)).toEqual([49, 50, 51, 52]);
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
});
