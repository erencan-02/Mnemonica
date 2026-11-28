import {useMemo, useReducer} from 'react';
import {buildQuestions, type Facts, type GameMode, type Question, type Round} from './modes';

/** The outcome of one question, with the question as it was asked. */
export interface Result extends Facts {
  /** The answered position, or null when time ran out. */
  given: number | null;
  correct: boolean;
}

export interface QuizState {
  /** One per question, asked in this order. */
  questions: Question[];
  index: number;
  results: Result[];
  /** Answers move on by themselves and the first mistake ends the round (see `GameMode.survival`). */
  survival: boolean;
}

export type QuizAction =
  | {type: 'answer'; given: number}
  | {type: 'timeout'}
  | {type: 'next'}
  /** Starts over with freshly built questions (building them is random, so it happens outside the reducer). */
  | {type: 'restart'; questions: Question[]};

export const initQuiz = (questions: Question[], survival = false): QuizState => ({questions, index: 0, results: [], survival});

const isAnswered = (state: QuizState) => state.results.length > state.index;

/** Index after the current question: the next one, or the end if survival just failed. */
const following = (state: QuizState) =>
  state.survival && !state.results[state.index].correct ? state.questions.length : state.index + 1;

const record = (state: QuizState, given: number | null): QuizState => {
  const {target, context} = state.questions[state.index];
  return {...state, results: [...state.results, {target, context, given, correct: given === target}]};
};

/** Records the answer and moves straight on, without waiting for "next". */
const recordAndAdvance = (state: QuizState, given: number | null): QuizState => {
  const answered = record(state, given);
  return {...answered, index: following(answered)};
};

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  if (action.type === 'restart') return initQuiz(action.questions, state.survival);
  if (state.index >= state.questions.length) return state;
  switch (action.type) {
    case 'answer':
      if (isAnswered(state)) return state;
      return state.survival ? recordAndAdvance(state, action.given) : record(state, action.given);
    case 'timeout':
      // Counts as wrong and moves straight on.
      return isAnswered(state) ? state : recordAndAdvance(state, null);
    case 'next':
      return isAnswered(state) ? {...state, index: following(state)} : state;
  }
}

/** Quiz session for one mode and round: questions, progress, scoring. */
export function useQuiz(mode: GameMode, round: Round) {
  const [state, dispatch] = useReducer(quizReducer, undefined, () => initQuiz(buildQuestions(mode, round), mode.survival));
  const {stack, range} = round;

  // Stable as long as the round is: safe to use as effect dependencies.
  const actions = useMemo(
    () => ({
      answer: (given: number) => dispatch({type: 'answer', given}),
      timeout: () => dispatch({type: 'timeout'}),
      next: () => dispatch({type: 'next'}),
      restart: () => dispatch({type: 'restart', questions: buildQuestions(mode, {stack, range})}),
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
    /** Whether moving on from the answered question ends the round. */
    lastQuestion: isAnswered(state) && following(state) >= state.questions.length,
  };
}
