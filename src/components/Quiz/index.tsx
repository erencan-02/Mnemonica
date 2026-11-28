import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import {ANSWERS, type GameMode, type InputStyle} from '@site/src/game/modes';
import {useQuiz, type Result} from '@site/src/game/quiz';
import {ANSWER_COMPONENTS} from '@site/src/components/Answer';
import {CardGrid} from '@site/src/components/Cards';
import Prompt from '@site/src/components/Prompt';
import styles from './styles.module.css';

const countCorrect = (results: Result[]) => results.filter((result) => result.correct).length;

/** One dot per question: green correct, red wrong, grey unanswered; the current one is outlined. */
function ProgressDots({total, index, results}: {total: number; index: number; results: Result[]}) {
  return (
    <ol className={styles.dots} aria-label="Progress">
      {Array.from({length: total}, (_, i) => {
        const result = results[i];
        const state = result ? (result.correct ? 'correct' : 'wrong') : 'unanswered';
        return (
          <li
            key={i}
            className={clsx(styles.dot, result && (result.correct ? styles.correct : styles.wrong), i === index && styles.current)}
            title={`Question ${i + 1}: ${state}`}
            aria-current={i === index ? 'step' : undefined}
          />
        );
      })}
    </ol>
  );
}

function Feedback({mode, result, onNext}: {mode: GameMode; result: Result; onNext: () => void}) {
  return (
    <>
      <div className={clsx('alert', result.correct ? 'alert--success' : 'alert--danger', styles.alert)} role="status">
        {result.correct ? 'Correct! ' : `Not quite, you answered ${ANSWERS[mode.answer].format(result.given)}. `}
        {mode.explain(result.target)}.
      </div>
      <button type="button" className="button button--primary" onClick={onNext} autoFocus>
        Next →
      </button>
    </>
  );
}

/** The missed questions: labeled cards, or answered prompts for modes that hide positions. */
function Review({mode, limit, missed}: {mode: GameMode; limit: number; missed: number[]}) {
  if (!mode.hidePositions) return <CardGrid positions={missed} />;
  return (
    <div className={styles.prompts}>
      {missed.map((target) => (
        <Prompt
          key={target}
          mode={mode}
          // Fixed "random" value: the review must render the same on every render.
          question={{target, context: mode.context?.(target, limit, () => 0) ?? []}}
          revealed
        />
      ))}
    </div>
  );
}

function Summary({mode, limit, results, onRestart}: {mode: GameMode; limit: number; results: Result[]; onRestart: () => void}) {
  const correct = countCorrect(results);
  const missed = results.filter((result) => !result.correct).map((result) => result.target).sort((a, b) => a - b);

  return (
    <div className={styles.quiz}>
      <Heading as="h2">Round complete</Heading>
      <p className={styles.score}>{Math.round((correct / results.length) * 100)}%</p>
      <p>
        {correct} of {results.length} correct
      </p>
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
          <Review mode={mode} limit={limit} missed={missed} />
        </section>
      )}
    </div>
  );
}

/** One round over the mode's positions within 1..limit, in random order. */
export default function Quiz({mode, style, limit}: {mode: GameMode; style: InputStyle; limit: number}) {
  const quiz = useQuiz(mode, limit);
  const {question} = quiz;
  if (quiz.total === 0) {
    return <p className={clsx('alert alert--warning', styles.quiz)}>This mode needs at least 2 cards. Raise the card limit in the settings.</p>;
  }
  if (!question) return <Summary mode={mode} limit={limit} results={quiz.results} onRestart={quiz.restart} />;

  const Answer = ANSWER_COMPONENTS[style];
  return (
    <div className={styles.quiz}>
      <div className={styles.status}>
        <span>
          Question {quiz.index + 1} of {quiz.total}
        </span>
        <span>{countCorrect(quiz.results)} correct</span>
      </div>
      <ProgressDots total={quiz.total} index={quiz.index} results={quiz.results} />

      <Prompt mode={mode} question={question} revealed={!!quiz.result} />
      <p className={styles.question}>{mode.question(question.target)}</p>
      {/* Keyed by question so typed text and hints reset. */}
      <Answer key={quiz.index} kind={mode.answer} choices={question.choices} result={quiz.result} onAnswer={quiz.answer} />

      <div className={styles.feedback}>{quiz.result && <Feedback mode={mode} result={quiz.result} onNext={quiz.next} />}</div>
    </div>
  );
}
