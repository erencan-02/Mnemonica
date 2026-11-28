import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import {ANSWERS, describeAnswer, type GameMode, type InputStyle} from '@site/src/game/modes';
import {useQuiz, type Result} from '@site/src/game/quiz';
import {ANSWER_COMPONENTS} from '@site/src/components/Answer';
import {CardGrid} from '@site/src/components/Cards';
import Prompt from '@site/src/components/Prompt';
import styles from './styles.module.css';

const countCorrect = (results: Result[]) => results.filter((result) => result.correct).length;

function Feedback({mode, result, onNext}: {mode: GameMode; result: Result; onNext: () => void}) {
  return (
    <>
      <div className={clsx('alert', result.correct ? 'alert--success' : 'alert--danger', styles.alert)} role="status">
        {result.correct ? 'Correct! ' : `Not quite, you answered ${ANSWERS[mode.answer].format(result.given)}. `}
        {describeAnswer(result.target)}.
      </div>
      <button type="button" className="button button--primary" onClick={onNext} autoFocus>
        Next →
      </button>
    </>
  );
}

function Summary({results, onRestart}: {results: Result[]; onRestart: () => void}) {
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
          <CardGrid positions={missed} />
        </section>
      )}
    </div>
  );
}

/** One round over positions 1..limit in random order. */
export default function Quiz({mode, style, limit}: {mode: GameMode; style: InputStyle; limit: number}) {
  const quiz = useQuiz(mode, limit);
  const {question} = quiz;
  if (!question) return <Summary results={quiz.results} onRestart={quiz.restart} />;

  const Answer = ANSWER_COMPONENTS[style];
  return (
    <div className={styles.quiz}>
      <div className={styles.status}>
        <span>
          Question {quiz.index + 1} of {quiz.total}
        </span>
        <span>{countCorrect(quiz.results)} correct</span>
      </div>
      <progress className={styles.progress} value={quiz.index} max={quiz.total} />

      <Prompt mode={mode} question={question} revealed={!!quiz.result} />
      <p className={styles.question}>{mode.question(question.target)}</p>
      {/* Keyed by question so typed text and hints reset. */}
      <Answer key={quiz.index} kind={mode.answer} choices={question.choices} result={quiz.result} onAnswer={quiz.answer} />

      <div className={styles.feedback}>{quiz.result && <Feedback mode={mode} result={quiz.result} onNext={quiz.next} />}</div>
    </div>
  );
}
