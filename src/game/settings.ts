import {isPosition, STACK_SIZE} from '@site/src/lib/stack';

/** User preferences, persisted in localStorage. */
export interface Settings {
  /** Practise only the first `limit` cards of the stack. */
  limitEnabled: boolean;
  limit: number;
}

export const DEFAULT_SETTINGS: Settings = {limitEnabled: false, limit: 10};

export const SETTINGS_STORAGE_KEY = 'mnemonica.settings';

/** Reads stored settings, falling back to defaults for anything missing or invalid. */
export function parseSettings(raw: string | null): Settings {
  let stored: Partial<Record<keyof Settings, unknown>> = {};
  try {
    stored = JSON.parse(raw ?? '{}') ?? {};
  } catch {
    // Corrupt storage: use defaults.
  }
  return {
    limitEnabled: typeof stored.limitEnabled === 'boolean' ? stored.limitEnabled : DEFAULT_SETTINGS.limitEnabled,
    limit: typeof stored.limit === 'number' && isPosition(stored.limit) ? stored.limit : DEFAULT_SETTINGS.limit,
  };
}

/** Highest position the quizzes ask about. */
export const maxPosition = (settings: Settings) => (settings.limitEnabled ? settings.limit : STACK_SIZE);
