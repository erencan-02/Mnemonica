import {isPosition, STACK_SIZE} from '@site/src/lib/positions';
import {DEFAULT_STACK, findStack, type Stack} from '@site/src/lib/stacks';
import {isInputStyle, type InputStyle} from './modes';

/** Allowed answer time per question, in seconds. */
export const TIMER_RANGE = {min: 1, max: 300} as const;

/** User preferences, persisted in localStorage. */
export interface Settings {
  /** Id of the memorized deck being practised. */
  stack: string;
  /** Type the answer, or pick it from four choices. */
  answerStyle: InputStyle;
  /** Practise only the first `limit` cards of the stack. */
  limitEnabled: boolean;
  limit: number;
  /** Give up to `timerSeconds` per question; unanswered questions count as wrong. */
  timerEnabled: boolean;
  timerSeconds: number;
}

const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
const isIntegerIn = (min: number, max: number) => (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

/** Default and validator of every setting: adding a setting means adding one line here. */
const FIELDS: {[K in keyof Settings]: {fallback: Settings[K]; valid: (value: unknown) => value is Settings[K]}} = {
  stack: {fallback: DEFAULT_STACK.id, valid: (value): value is string => typeof value === 'string' && !!findStack(value)},
  answerStyle: {fallback: 'choice', valid: isInputStyle},
  limitEnabled: {fallback: false, valid: isBoolean},
  limit: {fallback: 10, valid: (value): value is number => typeof value === 'number' && isPosition(value)},
  timerEnabled: {fallback: false, valid: isBoolean},
  timerSeconds: {fallback: 10, valid: isIntegerIn(TIMER_RANGE.min, TIMER_RANGE.max)},
};

const KEYS = Object.keys(FIELDS) as (keyof Settings)[];

export const DEFAULT_SETTINGS = Object.fromEntries(KEYS.map((key) => [key, FIELDS[key].fallback])) as unknown as Settings;

export const SETTINGS_STORAGE_KEY = 'mnemonica.settings';

/** Reads stored settings, falling back to the default for anything missing or invalid. */
export function parseSettings(raw: string | null): Settings {
  let stored: Record<string, unknown> = {};
  try {
    stored = JSON.parse(raw ?? '{}') ?? {};
  } catch {
    // Corrupt storage: use defaults.
  }
  return Object.fromEntries(
    KEYS.map((key) => [key, FIELDS[key].valid(stored[key]) ? stored[key] : FIELDS[key].fallback]),
  ) as unknown as Settings;
}

/** Highest position the quizzes ask about. */
export const maxPosition = (settings: Settings) => (settings.limitEnabled ? settings.limit : STACK_SIZE);

export const selectedStack = (settings: Settings): Stack => findStack(settings.stack) ?? DEFAULT_STACK;

/** Seconds per question, or null without a timer. */
export const timeLimit = (settings: Settings) => (settings.timerEnabled ? settings.timerSeconds : null);
