import {useState, type ComponentType, type FormEvent, type ReactNode} from 'react';
import clsx from 'clsx';
import {positionsIn, type Range} from '@site/src/lib/positions';
import {ANSWERS, displayedAt, type GameMode, type InputStyle, type Question} from '@site/src/game/modes';
import type {Result} from '@site/src/game/quiz';
import {AnswerFace, CardGrid, LabeledCard, NumberCard, PlayingCard} from '@site/src/components/Cards';
import {useStack} from '@site/src/game/useSettings';
import {useKeyDown} from '@site/src/game/useKeyDown';
import VoiceAnswer from './VoiceAnswer';
import styles from './styles.module.css';

export interface AnswerProps {
  mode: GameMode;
  question: Question;
  range: Range;
  /** Set once the question has been answered. */
  result?: Result;
  /** The positions given: one for most modes, several for selections. */
  onAnswer: (given: readonly number[]) => void;
  /** Moves on to the next question (after answering). */
  onNext: () => void;
}

/** Four visual options; keys 1–4 pick one. */
function ChoiceAnswer({mode, question: {choices}, result, onAnswer}: AnswerProps) {
  useKeyDown((event) => {
    const choice = choices[Number(event.key) - 1];
    if (choice !== undefined) onAnswer([choice]);
  }, !result);

  return (
    <div className={styles.choices}>
      {choices.map((position, index) => (
        <button
          key={position}
          type="button"
          className={clsx(
            styles.choice,
            result?.solution.includes(position) && styles.correct,
            result && !result.correct && result.given?.includes(position) && styles.wrong,
          )}
          disabled={!!result}
          aria-keyshortcuts={String(index + 1)}
          onClick={() => onAnswer([position])}>
          {mode.revealPositions && mode.answer === 'card' ? (
            <LabeledCard position={position} labelHidden={!result} />
          ) : (
            <AnswerFace kind={mode.answer} position={position} />
          )}
          <kbd className={styles.key}>{index + 1}</kbd>
        </button>
      ))}
    </div>
  );
}

/** Free text input, parsed leniently for the answer kind. */
function TypedAnswer({mode, result, onAnswer}: AnswerProps) {
  const spec = ANSWERS[mode.answer];
  const stack = useStack();
  const [text, setText] = useState('');
  const [invalid, setInvalid] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const position = spec.parse(text, stack);
    setInvalid(position === null);
    if (position !== null) onAnswer([position]);
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <input
        className={clsx(styles.input, result && (result.correct ? styles.correct : styles.wrong))}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setInvalid(false);
        }}
        disabled={!!result}
        placeholder={spec.placeholder}
        aria-label={spec.label}
        inputMode={mode.answer === 'position' ? 'numeric' : 'text'}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        autoFocus
      />
      {!result && (
        <button type="submit" className="button button--primary" disabled={!text.trim()}>
          Submit
        </button>
      )}
      {invalid && <p className={styles.hint}>{spec.invalidHint}</p>}
    </form>
  );
}

/**
 * Tap the positions that make up the answer; it is checked as soon as enough are picked (a second tap
 * unpicks). Picks from the numbered positions of the range, or from the cards of the context as shown.
 */
function SelectionAnswer({mode, question, range, result, onAnswer}: AnswerProps) {
  const [picked, setPicked] = useState<number[]>([]);
  const needed = question.solution.length;
  const fromContext = mode.selectFrom === 'context';
  const options = fromContext ? question.context : positionsIn(range);

  const toggle = (position: number) => {
    const next = picked.includes(position) ? picked.filter((p) => p !== position) : [...picked, position];
    setPicked(next);
    if (next.length === needed) onAnswer(next);
  };

  const face = (position: number): ReactNode => {
    // Cards as shown (e.g. with two swapped); once answered, back in their right places.
    if (fromContext) return <LabeledCard position={result ? position : displayedAt(mode, position, question)} caption={position} />;
    // The numbered grid; once answered, the solution's cards turn face up.
    return result && question.solution.includes(position) ? <PlayingCard position={position} /> : <NumberCard position={position} />;
  };

  return (
    <div className={clsx(styles.selection, fromContext ? styles.fromContext : styles.fromRange)}>
      {!result && (
        <p className={styles.count} aria-live="polite">
          {picked.length} of {needed} picked
        </p>
      )}
      <CardGrid
        positions={options}
        renderCard={(position) => (
          <button
            type="button"
            className={clsx(
              styles.cell,
              picked.includes(position) && styles.picked,
              result && question.solution.includes(position) && styles.correct,
              result && picked.includes(position) && !question.solution.includes(position) && styles.wrong,
            )}
            disabled={!!result}
            aria-pressed={picked.includes(position)}
            aria-label={`Position ${position}`}
            onClick={() => toggle(position)}>
            {face(position)}
          </button>
        )}
      />
    </div>
  );
}

const BY_STYLE: Record<InputStyle, ComponentType<AnswerProps>> = {
  type: TypedAnswer,
  choice: ChoiceAnswer,
  voice: VoiceAnswer,
};

/** How a question is answered: by selecting, for selection modes; otherwise in the chosen answer style. */
export const answerComponent = (mode: GameMode, style: InputStyle): ComponentType<AnswerProps> =>
  mode.answer === 'selection' ? SelectionAnswer : BY_STYLE[style];
