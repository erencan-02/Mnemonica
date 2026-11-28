import {useEffect, useState, type ComponentType, type FormEvent} from 'react';
import clsx from 'clsx';
import {ANSWERS, type AnswerKind, type InputStyle} from '@site/src/game/modes';
import type {Result} from '@site/src/game/quiz';
import {AnswerFace, LabeledCard} from '@site/src/components/Cards';
import {useStack} from '@site/src/game/useSettings';
import styles from './styles.module.css';

export interface AnswerProps {
  kind: AnswerKind;
  choices: number[];
  /** Set once the question has been answered. */
  result?: Result;
  /** Show each option's stack position once answered (see `GameMode.revealPositions`). */
  revealPositions?: boolean;
  onAnswer: (position: number) => void;
}

/** Four visual options; keys 1–4 pick one. */
function ChoiceAnswer({kind, choices, result, revealPositions = false, onAnswer}: AnswerProps) {
  useEffect(() => {
    if (result) return undefined;
    const onKey = (event: KeyboardEvent) => {
      const choice = choices[Number(event.key) - 1];
      if (choice !== undefined && !event.ctrlKey && !event.metaKey && !event.altKey) onAnswer(choice);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choices, result, onAnswer]);

  return (
    <div className={styles.choices}>
      {choices.map((position, index) => (
        <button
          key={position}
          type="button"
          className={clsx(
            styles.choice,
            result && position === result.target && styles.correct,
            result && position === result.given && !result.correct && styles.wrong,
          )}
          disabled={!!result}
          aria-keyshortcuts={String(index + 1)}
          onClick={() => onAnswer(position)}>
          {revealPositions && kind === 'card' ? (
            <LabeledCard position={position} labelHidden={!result} />
          ) : (
            <AnswerFace kind={kind} position={position} />
          )}
          <kbd className={styles.key}>{index + 1}</kbd>
        </button>
      ))}
    </div>
  );
}

/** Free text input, parsed leniently for the answer kind. */
function TypedAnswer({kind, result, onAnswer}: AnswerProps) {
  const spec = ANSWERS[kind];
  const stack = useStack();
  const [text, setText] = useState('');
  const [invalid, setInvalid] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const position = spec.parse(text, stack);
    setInvalid(position === null);
    if (position !== null) onAnswer(position);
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
        inputMode={kind === 'position' ? 'numeric' : 'text'}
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

export const ANSWER_COMPONENTS: Record<InputStyle, ComponentType<AnswerProps>> = {
  type: TypedAnswer,
  choice: ChoiceAnswer,
};
