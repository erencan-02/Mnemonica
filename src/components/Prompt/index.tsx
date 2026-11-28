import type {GameMode, Question} from '@site/src/game/modes';
import {AnswerFace, CardGrid, NumberCard, PlayingCard} from '@site/src/components/Cards';
import styles from './styles.module.css';

interface PromptProps {
  mode: GameMode;
  question: Pick<Question, 'target' | 'context'>;
  /** Show the answer next to (or inside) the prompt. */
  revealed: boolean;
}

/** The visual cue of a question. */
export default function Prompt({mode, question: {target, context}, revealed}: PromptProps) {
  if (context.length > 0) {
    return (
      <div className={styles.grid}>
        <CardGrid positions={context} hidden={revealed ? undefined : target} />
      </div>
    );
  }

  return (
    <div className={styles.single}>
      {mode.answer === 'card' ? <NumberCard position={target} /> : <PlayingCard position={target} />}
      {revealed && (
        <>
          <span className={styles.arrow} aria-hidden>
            →
          </span>
          <AnswerFace kind={mode.answer} position={target} />
        </>
      )}
    </div>
  );
}
