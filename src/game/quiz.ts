import {useMemo, useReducer} from 'react';
import {shuffle} from '@site/src/lib/random';
import {makeQuestion, questionTargets, type GameMode, type Question, type Round} from './modes';

export interface Result {
  target: number;
  /** The answered position, or null when time ran out. */
  given: number | null;
  correct: boolean;
}

export interface QuizState {
  /** Positions, one question each: shuffled, or in stack order for survival. */
  order: number[];
  index: number;
  results: Result[];
  /** Answers move on by themselves and the first mistake ends the round (see `GameMode.survival`). */
  survival: boolean;
}

export type QuizAction = {type: 'answer'; given: number} | {type: 'timeout'} | {type: 'next'} | {type: 'restart'};

export const initQuiz = (positions: readonly number[], survival = false): QuizState => ({
  order: survival ? [...positions].sort((a, b) => a - b) : shuffle(positions),
  index: 0,
  results: [],
  survival,
});

const isAnswered = (state: QuizState) => state.results.length > state.index;

/** Index after the current question: the next one, or the end if survival just failed. */
const following = (state: QuizState) =>
  state.survival && !state.results[state.index].correct ? state.order.length : state.index + 1;

const record = (state: QuizState, given: number | null): QuizState => {
  const target = state.order[state.index];
  return {...state, results: [...state.results, {target, given, correct: given === target}]};
};

/** Records the answer and moves straight on, without waiting for "next". */
const recordAndAdvance = (state: QuizState, given: number | null): QuizState => {
  const answered = record(state, given);
  return {...answered, index: following(answered)};
};

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  if (state.index >= state.order.length) return action.type === 'restart' ? initQuiz(state.order, state.survival) : state;
  switch (action.type) {
    case 'answer':
      if (isAnswered(state)) return state;
      return state.survival ? recordAndAdvance(state, action.given) : record(state, action.given);
    case 'timeout':
      // Counts as wrong and moves straight on.
      return isAnswered(state) ? state : recordAndAdvance(state, null);
    case 'next':
      return isAnswered(state) ? {...state, index: following(state)} : state;
    case 'restart':
      return initQuiz(state.order, state.survival);
  }
}

/** Quiz session for one mode and round: question order, choices, scoring. */
export function useQuiz(mode: GameMode, {stack, limit}: Round) {
  const [state, dispatch] = useReducer(quizReducer, undefined, () => initQuiz(questionTargets(mode, limit), mode.survival));
  const target = state.order[state.index];

  const question: Question | undefined = useMemo(
    () => (target === undefined ? undefined : makeQuestion(mode, target, {stack, limit})),
    // Re-roll per question, including when the same target comes up again after a restart.
    [mode, target, stack, limit, state.order],
  );

  // `dispatch` is stable, so are the actions: safe to use as effect dependencies.
  const actions = useMemo(
    () => ({
      answer: (given: number) => dispatch({type: 'answer', given}),
      timeout: () => dispatch({type: 'timeout'}),
      next: () => dispatch({type: 'next'}),
      restart: () => dispatch({type: 'restart'}),
    }),
    [],
  );

  return {
    ...actions,
    question,
    index: state.index,
    total: state.order.length,
    result: isAnswered(state) ? state.results[state.index] : undefined,
    results: state.results,
    /** Whether moving on from the answered question ends the round. */
    lastQuestion: isAnswered(state) && following(state) >= state.order.length,
  };
}
