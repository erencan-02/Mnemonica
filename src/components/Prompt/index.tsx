import {gridRow} from '@site/src/lib/stack';
import type {GameMode} from '@site/src/game/modes';
import {AnswerFace, CardGrid, NumberCard, PlayingCard} from '@site/src/components/Cards';
import styles from './styles.module.css';

interface PromptProps {
  mode: GameMode;
  target: number;
  /** Show the answer next to (or inside) the prompt. */
  revealed: boolean;
}

/** The visual cue of a question. */
export default function Prompt({mode, target, revealed}: PromptProps) {
  if (mode.id === 'grid') {
    return (
      <div className={styles.grid}>
        <CardGrid positions={gridRow(target)} hidden={revealed ? undefined : target} />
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
