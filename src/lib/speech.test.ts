import {describe, expect, it} from 'vitest';
import {parseSpokenCard, parseSpokenNumber, toSpeech} from './speech';

describe('spoken answers', () => {
  it.each([
    ['queen of hearts', 'QH'],
    ['The Queen of Hearts.', 'QH'],
    ['10 of spades', 'TS'],
    ['ten of spades', 'TS'],
    ['ace of diamonds', 'AD'],
    ['for of clubs', '4C'],
    ['two of hearts', '2H'],
    ['to of hearts', '2H'],
    ['eight of spades', '8S'],
    ['king clubs', 'KC'],
    ['QH', 'QH'],
  ])('hears %j as %s', (transcript, card) => {
    expect(parseSpokenCard(transcript)).toBe(card);
  });

  it.each(['', 'hello', 'queen', 'of hearts', 'eleven'])('does not hear a card in %j', (transcript) => {
    expect(parseSpokenCard(transcript)).toBeNull();
  });

  it.each([
    ['eleven', 11],
    ['11', 11],
    ['forty two', 42],
    ['Forty-two.', 42],
    ['fifty two', 52],
    ['twenty', 20],
    ['position seven', 7],
    ['one', 1],
  ])('hears %j as %i', (transcript, position) => {
    expect(parseSpokenNumber(transcript)).toBe(position);
  });

  it.each(['', 'zero', 'fifty three', '99', 'queen of hearts'])('does not hear a position in %j', (transcript) => {
    expect(parseSpokenNumber(transcript)).toBeNull();
  });

  it('writes card symbols out for speech', () => {
    expect(toSpeech('Position 11 is Q♥')).toBe('Position 11 is Queen of Hearts');
    expect(toSpeech('5 places after 6♦ is 10♠')).toBe('5 places after Six of Diamonds is Ten of Spades');
    expect(toSpeech('Which card comes next?')).toBe('Which card comes next?');
  });
});
