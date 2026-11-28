import {useMemo, useReducer} from 'react';
import {positionsUpTo} from '@site/src/lib/stack';
import {shuffle} from '@site/src/lib/random';
import {makeQuestion, type GameMode, type Question} from './modes';

export interface Result {
  target: number;
  given: number;
  correct: boolean;
}

export interface QuizState {
  /** Shuffled positions, one question each. */
  order: number[];
  index: number;
  results: Result[];
}

export type QuizAction = {type: 'answer'; given: number} | {type: 'next'} | {type: 'restart'};

export const initQuiz = (positions: readonly number[]): QuizState => ({
  order: shuffle(positions),
  index: 0,
  results: [],
});

const isAnswered = (state: QuizState) => state.results.length > state.index;

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  switch (action.type) {
    case 'answer': {
      if (isAnswered(state) || state.index >= state.order.length) return state;
      const target = state.order[state.index];
      return {...state, results: [...state.results, {target, given: action.given, correct: action.given === target}]};
    }
    case 'next':
      return isAnswered(state) ? {...state, index: state.index + 1} : state;
    case 'restart':
      return initQuiz(state.order);
  }
}

/** Quiz session for one mode over positions 1..limit: question order, choices, scoring. */
export function useQuiz(mode: GameMode, limit: number) {
  const [state, dispatch] = useReducer(quizReducer, limit, (max) => initQuiz(positionsUpTo(max)));
  const target = state.order[state.index];

  const question: Question | undefined = useMemo(
    () => (target === undefined ? undefined : makeQuestion(mode, target, limit)),
    // Re-roll per question, including when the same target comes up again after a restart.
    [mode, target, limit, state.order],
  );

  // `dispatch` is stable, so are the actions: safe to use as effect dependencies.
  const actions = useMemo(
    () => ({
      answer: (given: number) => dispatch({type: 'answer', given}),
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
  };
}
