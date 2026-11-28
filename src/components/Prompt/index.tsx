import type {ReactNode} from 'react';
import type {GameMode, Question} from '@site/src/game/modes';
import {AnswerFace, CardGrid, HiddenCard, NumberCard, PlayingCard} from '@site/src/components/Cards';
import styles from './styles.module.css';

interface PromptProps {
  mode: GameMode;
  question: Pick<Question, 'target' | 'context'>;
  /** Show the answer in place of (or next to) the hidden part. */
  revealed: boolean;
}

/** `from → to`, the layout of single-card prompts. */
function Arrow({from, to}: {from: ReactNode; to?: ReactNode}) {
  return (
    <div className={styles.single}>
      {from}
      {to && (
        <>
          <span className={styles.arrow} aria-hidden>
            →
          </span>
          {to}
        </>
      )}
    </div>
  );
}

/** The visual cue of a question. */
export default function Prompt({mode, question: {target, context}, revealed}: PromptProps) {
  const answer = revealed ? <AnswerFace kind={mode.answer} position={target} /> : undefined;

  switch (mode.prompt) {
    case 'position':
      return <Arrow from={<NumberCard position={target} />} to={answer} />;
    case 'card':
      return <Arrow from={<PlayingCard position={target} />} to={answer} />;
    case 'next':
      return <Arrow from={<PlayingCard position={context[0]} />} to={answer ?? <HiddenCard />} />;
    case 'window':
      return (
        <div className={styles.grid}>
          <CardGrid positions={context} hidden={revealed ? undefined : target} />
        </div>
      );
  }
}
