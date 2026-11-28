import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import {FiClock} from 'react-icons/fi';
import type {Stack} from '@site/src/lib/stacks';
import type {Range} from '@site/src/lib/positions';
import {ANSWERS, type GameMode, type InputStyle, type Round} from '@site/src/game/modes';
import {useQuiz, type Result} from '@site/src/game/quiz';
import {useCountdown} from '@site/src/game/useCountdown';
import {ANSWER_COMPONENTS} from '@site/src/components/Answer';
import {CardGrid} from '@site/src/components/Cards';
import Prompt from '@site/src/components/Prompt';
import styles from './styles.module.css';

const countCorrect = (results: Result[]) => results.filter((result) => result.correct).length;

const resultState = (result?: Result) =>
  !result ? 'unanswered' : result.correct ? 'correct' : result.given === null ? 'timed out' : 'wrong';

/** One dot per question: green correct, red wrong, grey unanswered; the current one is outlined. */
function ProgressDots({total, index, results}: {total: number; index: number; results: Result[]}) {
  return (
    <ol className={styles.dots} aria-label="Progress">
      {Array.from({length: total}, (_, i) => {
        const result = results[i];
        return (
          <li
            key={i}
            className={clsx(styles.dot, result && (result.correct ? styles.correct : styles.wrong), i === index && styles.current)}
            title={`Question ${i + 1}: ${resultState(result)}`}
            aria-current={i === index ? 'step' : undefined}
          />
        );
      })}
    </ol>
  );
}

/** The outcome of the question just answered, or of the previous one if its time ran out. */
function Feedback({
  mode,
  stack,
  result,
  onNext,
  last = false,
}: {
  mode: GameMode;
  stack: Stack;
  result: Result;
  onNext?: () => void;
  /** Moving on ends the round. */
  last?: boolean;
}) {
  const verdict =
    result.correct ? 'Correct! '
    : result.given === null ? "Time's up! "
    : `Not quite, you answered ${ANSWERS[mode.answer].format(result.given, stack)}. `;
  const tone = result.correct ? 'success' : result.given === null ? 'warning' : 'danger';

  return (
    <>
      <div className={clsx('alert', `alert--${tone}`, styles.alert)} role="status">
        {verdict}
        {mode.explain(result.target, stack)}.
      </div>
      {onNext && (
        <button type="button" className="button button--primary" onClick={onNext} autoFocus>
          {last ? 'See results' : 'Next →'}
        </button>
      )}
    </>
  );
}

/** The missed questions: labeled cards, or answered prompts for modes that hide positions. */
function Review({mode, range, missed}: {mode: GameMode; range: Range; missed: number[]}) {
  if (!mode.hidePositions) return <CardGrid positions={missed} />;
  return (
    <div className={styles.prompts}>
      {missed.map((target) => (
        <Prompt
          key={target}
          mode={mode}
          // Fixed "random" value: the review must render the same on every render.
          question={{target, context: mode.context?.(target, range, () => 0) ?? []}}
          revealed
        />
      ))}
    </div>
  );
}

interface SummaryProps {
  mode: GameMode;
  round: Round;
  total: number;
  results: Result[];
  onRestart: () => void;
}

function Summary({mode, round, total, results, onRestart}: SummaryProps) {
  const correct = countCorrect(results);
  const missed = results.filter((result) => !result.correct).map((result) => result.target).sort((a, b) => a - b);
  const ending = results[results.length - 1];

  return (
    <div className={styles.quiz}>
      {mode.survival ? (
        <>
          <Heading as="h2">{ending?.correct ? 'Perfect run!' : 'Game over'}</Heading>
          <p className={styles.score}>{correct}</p>
          <p>
            {correct === 1 ? 'card' : 'cards'} in a row, out of {total}
          </p>
          {!ending.correct && <Feedback mode={mode} stack={round.stack} result={ending} />}
        </>
      ) : (
        <>
          <Heading as="h2">Round complete</Heading>
          <p className={styles.score}>{Math.round((correct / results.length) * 100)}%</p>
          <p>
            {correct} of {results.length} correct
          </p>
        </>
      )}
      <div className={styles.actions}>
        <button type="button" className="button button--primary" onClick={onRestart} autoFocus>
          Play again
        </button>
        <Link className="button button--secondary" to="/">
          All modes
        </Link>
      </div>
      {missed.length > 0 && (
        <section className={styles.review}>
          <Heading as="h3">Review the ones you missed</Heading>
          <Review mode={mode} range={round.range} missed={missed} />
        </section>
      )}
    </div>
  );
}

interface QuizProps {
  mode: GameMode;
  style: InputStyle;
  round: Round;
  /** Seconds per question, or null for no timer. */
  timeLimit: number | null;
}

/** One round over the mode's positions within the range. */
export default function Quiz({mode, style, round, timeLimit}: QuizProps) {
  const quiz = useQuiz(mode, round);
  const {question, result} = quiz;
  const secondsLeft = useCountdown(timeLimit, !!question && !result, quiz.index, quiz.timeout);

  if (quiz.total === 0) {
    return <p className={clsx('alert alert--warning', styles.quiz)}>This mode needs at least 2 cards. Widen the card range in the settings.</p>;
  }
  if (!question) return <Summary mode={mode} round={round} total={quiz.total} results={quiz.results} onRestart={quiz.restart} />;

  const Answer = ANSWER_COMPONENTS[style];
  const previous = quiz.results[quiz.index - 1];
  /** The last seconds of an unanswered question. */
  const hurry = secondsLeft !== null && secondsLeft <= 3 && !result;
  return (
    <div className={styles.quiz}>
      <div className={styles.status}>
        <span>
          Question {quiz.index + 1} of {quiz.total}
        </span>
        {secondsLeft !== null && (
          <span className={clsx(styles.timer, hurry && styles.urgent)} role="timer" aria-label="Seconds left">
            <FiClock aria-hidden /> {secondsLeft}s
          </span>
        )}
        <span>{countCorrect(quiz.results)} correct</span>
      </div>
      <ProgressDots total={quiz.total} index={quiz.index} results={quiz.results} />

      <Prompt mode={mode} question={question} revealed={!!result} />
      <p className={clsx(styles.question, hurry && styles.hurry)}>{mode.question(question.target)}</p>
      {/* Keyed by question so typed text and hints reset. */}
      <Answer key={quiz.index} kind={mode.answer} choices={question.choices} result={result} onAnswer={quiz.answer} />

      <div className={styles.feedback}>
        {result ? (
          <Feedback mode={mode} stack={round.stack} result={result} onNext={quiz.next} last={quiz.lastQuestion} />
        ) : (
          // Answers that moved on by themselves (timeouts, survival) are reported on the next question.
          previous &&
          (previous.given === null || mode.survival) && <Feedback mode={mode} stack={round.stack} result={previous} />
        )}
      </div>
    </div>
  );
}
