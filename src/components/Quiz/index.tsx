import {useEffect, useRef, useState} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import {FiClock, FiHelpCircle, FiWatch} from 'react-icons/fi';
import type {Stack} from '@site/src/lib/stacks';
import type {CardCode} from '@site/src/lib/cards';
import {formatDuration} from '@site/src/lib/format';
import {ANSWERS, type GameMode, type InputStyle, type Round} from '@site/src/game/modes';
import {penaltyMs, runTime, score, useQuiz, type Result} from '@site/src/game/quiz';
import {HINT_COST, HINTS, offersHints} from '@site/src/game/hints';
import {recordKey} from '@site/src/game/records';
import {useCountdown} from '@site/src/game/useCountdown';
import {useCues} from '@site/src/game/useCues';
import {useKeyDown} from '@site/src/game/useKeyDown';
import {useNow} from '@site/src/game/useNow';
import {useRecords, useStats} from '@site/src/game/useStored';
import {addResult} from '@site/src/game/stats';
import {answerComponent} from '@site/src/components/Answer';
import {CardGrid} from '@site/src/components/Cards';
import FitToScreen from '@site/src/components/FitToScreen';
import Prompt from '@site/src/components/Prompt';
import styles from './styles.module.css';

const countCorrect = (results: readonly Result[]) => results.filter((result) => result.correct).length;

const countHinted = (results: readonly Result[]) => results.filter((result) => result.hints > 0).length;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const resultState = (result?: Result) =>
  !result ? 'unanswered'
  : result.correct ? (result.hints > 0 ? `correct with ${plural(result.hints, 'hint')}` : 'correct')
  : result.given === null ? 'timed out'
  : 'wrong';

/** One dot per question: green correct, red wrong, grey unanswered; the current one is outlined. */
function ProgressDots({total, index, results}: {total: number; index: number; results: Result[]}) {
  return (
    <ol className={styles.dots} aria-label="Progress">
      {Array.from({length: total}, (_, i) => {
        const result = results[i];
        return (
          <li
            key={i}
            className={clsx(
              styles.dot,
              result && (result.correct ? (result.hints > 0 ? styles.hinted : styles.correct) : styles.wrong),
              i === index && styles.current,
            )}
            title={`Question ${i + 1}: ${resultState(result)}`}
            aria-current={i === index ? 'step' : undefined}
          />
        );
      })}
    </ol>
  );
}

/** The outcome of the question just answered, or of the previous one if it moved on by itself. */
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
    result.correct && result.hints > 0 ? `Correct, with ${plural(result.hints, 'hint')}. `
    : result.correct ? 'Correct! '
    : result.given === null ? "Time's up! "
    : `Not quite, you answered ${ANSWERS[mode.answer].format(result.given, stack)}. `;
  const tone = result.correct ? 'success' : result.given === null ? 'warning' : 'danger';

  return (
    <>
      <div className={clsx('alert', `alert--${tone}`, styles.alert)} role="status">
        {verdict}
        {mode.explain(result, stack)}.
      </div>
      {onNext && (
        <button type="button" className="button button--primary" onClick={onNext} autoFocus>
          {last ? 'See results' : 'Next →'}
        </button>
      )}
    </>
  );
}

/** The missed questions: labeled cards, or the answered prompts as asked for modes that hide positions. */
function Review({mode, missed}: {mode: GameMode; missed: Result[]}) {
  if (!mode.hidePositions) {
    const positions = [...new Set(missed.flatMap((result) => result.solution))].sort((a, b) => a - b);
    return <CardGrid positions={positions} />;
  }
  return (
    <div className={styles.prompts}>
      {missed.map((result) => (
        <Prompt key={result.target} mode={mode} question={result} revealed />
      ))}
    </div>
  );
}

interface RoundProps {
  mode: GameMode;
  style: InputStyle;
  round: Round;
  total: number;
  results: Result[];
}

/** Stopwatch modes: the time with penalties, compared with (and saved as) the personal best. */
function TimeHeadline({mode, style, round, total, results}: RoundProps) {
  const time = runTime(results);
  const penalties = results.reduce((total, result) => total + penaltyMs(result), 0);
  const key = recordKey(mode.id, round, style);
  const [records, updateRecords] = useRecords();
  // The best before this run, kept while the new one is saved.
  const [previousBest] = useState<number | undefined>(() => records[key]);
  const isBest = previousBest === undefined || time < previousBest;

  useEffect(() => {
    if (isBest && records[key] !== time) updateRecords((current) => ({...current, [key]: time}));
  }, [isBest, key, records, updateRecords, time]);

  return (
    <>
      <Heading as="h2">{isBest ? 'New personal best!' : 'Finished!'}</Heading>
      <p className={styles.score}>{formatDuration(time)}</p>
      <p>
        {countCorrect(results)} of {total} correct
        {penalties > 0 && `, including ${formatDuration(penalties)} of penalties`}
      </p>
      {previousBest !== undefined && (
        <p className={styles.best}>
          {isBest ? 'Previous best' : 'Personal best'}: {formatDuration(previousBest)}
        </p>
      )}
    </>
  );
}

/** Sudden-death modes: the streak, and the mistake that ended it. */
function StreakHeadline({mode, round, total, results}: RoundProps) {
  const ending = results[results.length - 1];
  const streak = countCorrect(results);
  return (
    <>
      <Heading as="h2">{ending.correct ? 'Perfect run!' : 'Game over'}</Heading>
      <p className={styles.score}>{streak}</p>
      <p>
        {streak === 1 ? 'card' : 'cards'} in a row, out of {total}
      </p>
      {!ending.correct && <Feedback mode={mode} stack={round.stack} result={ending} />}
    </>
  );
}

function ScoreHeadline({results}: RoundProps) {
  const hinted = countHinted(results);
  return (
    <>
      <Heading as="h2">Round complete</Heading>
      <p className={styles.score}>{Math.round((score(results) / results.length) * 100)}%</p>
      <p>
        {countCorrect(results)} of {results.length} correct
        {hinted > 0 && `, ${hinted} of them with hints`}
      </p>
    </>
  );
}

/** Reveals the answer card bit by bit (colour, suit, rank); each hint costs part of the point. */
function HintBar({card, used, onHint}: {card: CardCode; used: number; onHint: () => void}) {
  const left = HINTS.length - used;
  useKeyDown((event) => {
    if (event.key === 'h' || event.key === 'H') onHint();
  }, left > 0);

  return (
    <div className={styles.hints}>
      {HINTS.slice(0, used).map((hint) => (
        <span key={hint.label} className="badge badge--warning" title={hint.label}>
          {hint.reveal(card)}
        </span>
      ))}
      {left > 0 && (
        <button
          type="button"
          className="button button--sm button--outline button--warning"
          onClick={onHint}
          aria-keyshortcuts="H"
          title={`Reveal the ${HINTS[used].label.toLowerCase()}, for a quarter of this question's point (key H)`}>
          <FiHelpCircle aria-hidden /> Hint: {HINTS[used].label.toLowerCase()} (−{Math.round(HINT_COST * 100)}%)
        </button>
      )}
    </div>
  );
}

function Summary({onRestart, ...round}: RoundProps & {onRestart: () => void}) {
  const {mode, results} = round;
  const missed = results.filter((result) => !result.correct).sort((a, b) => a.target - b.target);
  const Headline = mode.pace?.stopwatch ? TimeHeadline : mode.pace?.suddenDeath ? StreakHeadline : ScoreHeadline;

  return (
    <div className={styles.quiz}>
      <Headline {...round} />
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
          <Review mode={mode} missed={missed} />
        </section>
      )}
    </div>
  );
}

/** Running time of a stopwatch round, penalties included. */
function Stopwatch({results, askedAt, running}: {results: Result[]; askedAt: number; running: boolean}) {
  const now = useNow(running);
  const elapsed = runTime(results) + (running ? Math.max(0, now - askedAt) : 0);
  return (
    <span className={styles.timer} role="timer" aria-label="Time">
      <FiWatch aria-hidden /> {formatDuration(elapsed)}
    </span>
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
  const asking = !!question && !result;
  const secondsLeft = useCountdown(timeLimit, asking, quiz.index, quiz.timeout);
  /** The last seconds of an unanswered question. */
  const hurry = secondsLeft !== null && secondsLeft <= 3 && asking;

  // Each new result, exactly once: count it in the statistics and play its cue.
  const cue = useCues();
  const [, updateStats] = useStats();
  const lastResult = quiz.results[quiz.results.length - 1];
  const handled = useRef<Result | undefined>(undefined);
  useEffect(() => {
    if (!lastResult || handled.current === lastResult) return;
    handled.current = lastResult;
    updateStats((stats) => addResult(stats, round.stack.id, lastResult));
    cue(lastResult.correct ? 'correct' : 'wrong');
  }, [lastResult, cue, updateStats, round.stack.id]);
  // A tick per second when time is short.
  useEffect(() => {
    if (hurry && secondsLeft > 0) cue('tick');
  }, [hurry, secondsLeft, cue]);

  // Enter moves on after answering, wherever the focus is (a focused button handles Enter itself).
  useKeyDown((event) => {
    if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) quiz.next();
  }, !!result);

  if (quiz.total === 0) {
    return <p className={clsx('alert alert--warning', styles.quiz)}>This mode needs more cards. Widen the card range in the settings.</p>;
  }
  if (!question) {
    return <Summary mode={mode} style={style} round={round} total={quiz.total} results={quiz.results} onRestart={quiz.restart} />;
  }

  const Answer = answerComponent(mode, style);
  const previous = quiz.results[quiz.index - 1];
  // While playing, the question fills the screen without scrolling; the summary below may scroll.
  return (
    <FitToScreen>
      <div className={styles.quiz}>
        <div className={styles.status}>
          <span>
            Question {quiz.index + 1} of {quiz.total}
          </span>
          {mode.pace?.stopwatch && <Stopwatch results={quiz.results} askedAt={quiz.askedAt} running={asking} />}
          {secondsLeft !== null && (
            <span className={clsx(styles.timer, hurry && styles.urgent)} role="timer" aria-label="Seconds left">
              <FiClock aria-hidden /> {secondsLeft}s
            </span>
          )}
          <span>{countCorrect(quiz.results)} correct</span>
        </div>
        <ProgressDots total={quiz.total} index={quiz.index} results={quiz.results} />

        <Prompt mode={mode} question={question} revealed={!!result} />
        <p className={clsx(styles.question, hurry && styles.hurry)}>{mode.question(question, round.stack)}</p>
        {offersHints(mode) && !result && (
          <HintBar card={round.stack.cardAt(question.target)} used={quiz.hints} onHint={quiz.hint} />
        )}
        {/* Keyed by question so typed text and hints reset. */}
        <Answer
          key={quiz.index}
          mode={mode}
          question={question}
          range={round.range}
          result={result}
          onAnswer={quiz.answer}
          onNext={quiz.next}
        />

        <div className={styles.feedback}>
          {result ? (
            <Feedback mode={mode} stack={round.stack} result={result} onNext={quiz.next} last={quiz.lastQuestion} />
          ) : (
            // Answers that moved on by themselves (timeouts, auto-advancing modes) are reported on the next question.
            previous &&
            (previous.given === null || mode.pace?.autoAdvance) && <Feedback mode={mode} stack={round.stack} result={previous} />
          )}
        </div>
      </div>
    </FitToScreen>
  );
}
