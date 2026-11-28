import {FULL_RANGE, isPosition, type Range} from '@site/src/lib/positions';
import {readJson} from '@site/src/lib/json';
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
  /** Practise only positions `start`..`limit` of the stack. */
  limitEnabled: boolean;
  start: number;
  limit: number;
  /** Give up to `timerSeconds` per question; unanswered questions count as wrong. */
  timerEnabled: boolean;
  timerSeconds: number;
  /** Tones for right and wrong answers and the timer's last seconds. */
  sound: boolean;
  /** The same cues as vibrations, where the device supports it. */
  vibration: boolean;
}

const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
const isPositionValue = (value: unknown): value is number => typeof value === 'number' && isPosition(value);
const isIntegerIn = (min: number, max: number) => (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

/** Default and validator of every setting: adding a setting means adding one line here. */
const FIELDS: {[K in keyof Settings]: {fallback: Settings[K]; valid: (value: unknown) => value is Settings[K]}} = {
  stack: {fallback: DEFAULT_STACK.id, valid: (value): value is string => typeof value === 'string' && !!findStack(value)},
  answerStyle: {fallback: 'choice', valid: isInputStyle},
  limitEnabled: {fallback: false, valid: isBoolean},
  start: {fallback: 1, valid: isPositionValue},
  limit: {fallback: 10, valid: isPositionValue},
  timerEnabled: {fallback: false, valid: isBoolean},
  timerSeconds: {fallback: 10, valid: isIntegerIn(TIMER_RANGE.min, TIMER_RANGE.max)},
  sound: {fallback: false, valid: isBoolean},
  vibration: {fallback: false, valid: isBoolean},
};

const KEYS = Object.keys(FIELDS) as (keyof Settings)[];

export const DEFAULT_SETTINGS = Object.fromEntries(KEYS.map((key) => [key, FIELDS[key].fallback])) as unknown as Settings;

export const SETTINGS_STORAGE_KEY = 'mnemonica.settings';

/** Reads stored settings, falling back to the default for anything missing or invalid. */
export function parseSettings(raw: string | null): Settings {
  const json = readJson(raw);
  const stored = (typeof json === 'object' && json !== null ? json : {}) as Record<string, unknown>;
  return Object.fromEntries(
    KEYS.map((key) => [key, FIELDS[key].valid(stored[key]) ? stored[key] : FIELDS[key].fallback]),
  ) as unknown as Settings;
}

/** The positions the quizzes ask about: the whole stack, or the configured range (either order). */
export const practiceRange = ({limitEnabled, start, limit}: Settings): Range =>
  limitEnabled ? {from: Math.min(start, limit), to: Math.max(start, limit)} : FULL_RANGE;

export const selectedStack = (settings: Settings): Stack => findStack(settings.stack) ?? DEFAULT_STACK;

/** Seconds per question, or null without a timer. */
export const timeLimit = (settings: Settings) => (settings.timerEnabled ? settings.timerSeconds : null);
