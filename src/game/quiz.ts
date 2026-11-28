import {useMemo, useReducer} from 'react';
import {buildQuestions, type Facts, type GameMode, type Pace, type Question, type Round} from './modes';

/** The outcome of one question, with the question as it was asked. */
export interface Result extends Facts {
  /** The answered position, or null when time ran out. */
  given: number | null;
  correct: boolean;
  /** Milliseconds from showing the question to the answer. */
  ms: number;
}

export interface QuizState {
  /** One per question, asked in this order. */
  questions: Question[];
  index: number;
  results: Result[];
  pace: Pace;
  /** When the current question was shown (ms timestamp). */
  askedAt: number;
}

/** Actions carry the time they happen (`at`), which keeps the reducer pure. */
export type QuizAction =
  | {type: 'answer'; given: number; at: number}
  | {type: 'timeout'; at: number}
  | {type: 'next'; at: number}
  /** Starts over with freshly built questions (building them is random, so it happens outside the reducer). */
  | {type: 'restart'; questions: Question[]; at: number};

export const initQuiz = (questions: Question[], pace: Pace = {}, at = 0): QuizState => ({
  questions,
  index: 0,
  results: [],
  pace,
  askedAt: at,
});

const isAnswered = (state: QuizState) => state.results.length > state.index;

/** Index after the current question: the next one, or the end after a mistake in sudden death. */
const following = (state: QuizState) =>
  state.pace.suddenDeath && !state.results[state.index].correct ? state.questions.length : state.index + 1;

const record = (state: QuizState, given: number | null, at: number): QuizState => {
  const {target, context} = state.questions[state.index];
  const result = {target, context, given, correct: given === target, ms: at - state.askedAt};
  return {...state, results: [...state.results, result]};
};

/** Records the answer and moves straight on, without waiting for "next". */
const recordAndAdvance = (state: QuizState, given: number | null, at: number): QuizState => {
  const answered = record(state, given, at);
  return {...answered, index: following(answered), askedAt: at};
};

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  if (action.type === 'restart') return initQuiz(action.questions, state.pace, action.at);
  if (state.index >= state.questions.length) return state;
  switch (action.type) {
    case 'answer':
      if (isAnswered(state)) return state;
      return state.pace.autoAdvance ? recordAndAdvance(state, action.given, action.at) : record(state, action.given, action.at);
    case 'timeout':
      // Counts as wrong and moves straight on.
      return isAnswered(state) ? state : recordAndAdvance(state, null, action.at);
    case 'next':
      return isAnswered(state) ? {...state, index: following(state), askedAt: action.at} : state;
  }
}

/** Seconds added to a stopwatch run per wrong (or timed-out) answer. */
export const PENALTY_SECONDS = 5;

/** A stopwatch run's score: answer time plus penalties, in ms. Lower is better. */
export const runTime = (results: readonly Result[]) =>
  results.reduce((total, result) => total + result.ms + (result.correct ? 0 : PENALTY_SECONDS * 1000), 0);

/** Quiz session for one mode and round: questions, progress, scoring. */
export function useQuiz(mode: GameMode, round: Round) {
  const [state, dispatch] = useReducer(quizReducer, undefined, () =>
    initQuiz(buildQuestions(mode, round), mode.pace, Date.now()),
  );
  const {stack, range} = round;

  // Stable as long as the round is: safe to use as effect dependencies.
  const actions = useMemo(
    () => ({
      answer: (given: number) => dispatch({type: 'answer', given, at: Date.now()}),
      timeout: () => dispatch({type: 'timeout', at: Date.now()}),
      next: () => dispatch({type: 'next', at: Date.now()}),
      restart: () => dispatch({type: 'restart', questions: buildQuestions(mode, {stack, range}), at: Date.now()}),
    }),
    [mode, stack, range],
  );

  return {
    ...actions,
    question: state.questions[state.index] as Question | undefined,
    index: state.index,
    total: state.questions.length,
    result: isAnswered(state) ? state.results[state.index] : undefined,
    results: state.results,
    askedAt: state.askedAt,
    /** Whether moving on from the answered question ends the round. */
    lastQuestion: isAnswered(state) && following(state) >= state.questions.length,
  };
}
