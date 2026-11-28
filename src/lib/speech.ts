/** Understanding spoken answers, and writing cards out for speech. Pure text handling, no browser APIs. */
import {cardName, parseCard, type CardCode, type Rank, type Suit} from './cards';
import {isPosition} from './positions';

/** Spoken words for ranks, including common mishearings of short number words. */
const RANK_WORDS: Record<string, Rank> = {
  ace: 'A', one: 'A', '1': 'A',
  two: '2', to: '2', too: '2', '2': '2',
  three: '3', '3': '3',
  four: '4', for: '4', '4': '4',
  five: '5', '5': '5',
  six: '6', '6': '6',
  seven: '7', '7': '7',
  eight: '8', ate: '8', '8': '8',
  nine: '9', '9': '9',
  ten: 'T', '10': 'T',
  jack: 'J', j: 'J',
  queen: 'Q', q: 'Q',
  king: 'K', k: 'K',
};

const SUIT_WORDS: Record<string, Suit> = {
  spade: 'S', spades: 'S',
  heart: 'H', hearts: 'H', harts: 'H',
  club: 'C', clubs: 'C',
  diamond: 'D', diamonds: 'D',
};

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS: Record<string, number> = {twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50};

const words = (transcript: string) =>
  transcript
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

/** "the queen of hearts", "10 of spades", "QH" → card code, or null. */
export function parseSpokenCard(transcript: string): CardCode | null {
  const tokens = words(transcript);
  for (let i = 0; i < tokens.length; i++) {
    const rank = RANK_WORDS[tokens[i]];
    if (!rank) continue;
    const suit = tokens.slice(i + 1).map((token) => SUIT_WORDS[token]).find(Boolean);
    if (suit) return `${rank}${suit}`;
  }
  // Codes spelled out as typed ("QH", "10s").
  return parseCard(transcript);
}

/** "eleven", "forty two", "number 52" → 1..52, or null. */
export function parseSpokenNumber(transcript: string): number | null {
  const tokens = words(transcript);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    let value: number | undefined;
    if (/^\d+$/.test(token)) value = Number(token);
    else if (token in TENS) {
      const ones = ONES.indexOf(tokens[i + 1] ?? '');
      value = TENS[token] + (ones > 0 && ones < 10 ? ones : 0);
    } else if (ONES.includes(token)) value = ONES.indexOf(token);
    if (value !== undefined) return isPosition(value) ? value : null;
  }
  return null;
}

const SPOKEN_RANKS: Record<string, string> = {A: 'A', 10: 'T', J: 'J', Q: 'Q', K: 'K'};
const SPOKEN_SUITS: Record<string, string> = {'♠': 'S', '♥': 'H', '♣': 'C', '♦': 'D'};

/** Card symbols written out for speech: "Position 11 is Q♥" → "Position 11 is Queen of Hearts". */
export const toSpeech = (text: string) =>
  text.replace(/\b(10|[2-9AJQK])([♠♥♣♦])/g, (_, rank: string, suit: string) =>
    cardName(`${SPOKEN_RANKS[rank] ?? rank}${SPOKEN_SUITS[suit]}` as CardCode),
  );
