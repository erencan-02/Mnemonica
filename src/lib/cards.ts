/** Card model: codes are two characters, rank + suit, e.g. "QH" or "TS". */

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K'] as const;
export const SUITS = ['S', 'H', 'C', 'D'] as const;

export type Rank = (typeof RANKS)[number];
export type Suit = (typeof SUITS)[number];
export type CardCode = `${Rank}${Suit}`;

const RANK_NAMES: Record<Rank, string> = {
  A: 'Ace', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven',
  8: 'Eight', 9: 'Nine', T: 'Ten', J: 'Jack', Q: 'Queen', K: 'King',
};

const SUIT_NAMES: Record<Suit, string> = {S: 'Spades', H: 'Hearts', C: 'Clubs', D: 'Diamonds'};
const SUIT_SYMBOLS: Record<Suit, string> = {S: '♠', H: '♥', C: '♣', D: '♦'};

/** Alternative spellings accepted when typing a card. */
const RANK_ALIASES: Record<string, Rank> = {'1': 'A', '10': 'T'};
const SUIT_ALIASES: Record<string, Suit> = {'♠': 'S', '♥': 'H', '♣': 'C', '♦': 'D'};

const rankOf = (card: CardCode) => card[0] as Rank;
const suitOf = (card: CardCode) => card[1] as Suit;

/** "Queen" */
export const rankName = (card: CardCode) => RANK_NAMES[rankOf(card)];

/** "Hearts" */
export const suitName = (card: CardCode) => SUIT_NAMES[suitOf(card)];

/** "♥" */
export const suitSymbol = (card: CardCode) => SUIT_SYMBOLS[suitOf(card)];

export const isRed = (card: CardCode) => suitOf(card) === 'H' || suitOf(card) === 'D';

/** Index of the card's suit in `SUITS`, for sorting by suit. */
export const suitIndex = (card: CardCode) => SUITS.indexOf(suitOf(card));

/** "Queen of Hearts" */
export const cardName = (card: CardCode) => `${rankName(card)} of ${suitName(card)}`;

/** "Q♥", "10♠" */
export const cardSymbol = (card: CardCode) => {
  const rank = rankOf(card);
  return `${rank === 'T' ? '10' : rank}${SUIT_SYMBOLS[suitOf(card)]}`;
};

const isRank = (value: string): value is Rank => (RANKS as readonly string[]).includes(value);
const isSuit = (value: string): value is Suit => (SUITS as readonly string[]).includes(value);

/**
 * Leniently parses a typed card. Case and whitespace are ignored, ranks may be
 * written as A/1 and T/10, suits as letters or symbols: "qh", "Q♥", "10s", "1 d".
 */
export function parseCard(input: string): CardCode | null {
  const match = /^(10|[2-9TJQKA1])([SHCD♠♥♣♦])$/.exec(input.replace(/\s+/g, '').toUpperCase());
  if (!match) return null;
  const rank = RANK_ALIASES[match[1]] ?? match[1];
  const suit = SUIT_ALIASES[match[2]] ?? match[2];
  return isRank(rank) && isSuit(suit) ? `${rank}${suit}` : null;
}
