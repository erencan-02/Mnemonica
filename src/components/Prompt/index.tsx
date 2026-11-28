import type {ReactNode} from 'react';
import {suitIndex} from '@site/src/lib/cards';
import {distanceOf, type Facts, type GameMode} from '@site/src/game/modes';
import {useStack} from '@site/src/game/useSettings';
import {AnswerFace, CardGrid, HiddenCard, LabeledCard, NumberCard, PlayingCard} from '@site/src/components/Cards';
import styles from './styles.module.css';

interface PromptProps {
  mode: GameMode;
  question: Facts;
  /** Show the answer in place of (or next to) the hidden part. */
  revealed: boolean;
}

/** `from → to`, the layout of single-card prompts, with an optional label on the arrow. */
function Arrow({from, to, label}: {from: ReactNode; to?: ReactNode; label?: string}) {
  return (
    <div className={styles.single}>
      {from}
      {to && (
        <>
          <span className={styles.arrow} aria-hidden>
            {label && <span className={styles.label}>{label}</span>}→
          </span>
          {to}
        </>
      )}
    </div>
  );
}

/** The visual cue of a question. */
export default function Prompt({mode, question, revealed}: PromptProps) {
  const {target, context, solution} = question;
  const stack = useStack();
  const answer = revealed ? <AnswerFace kind={mode.answer} position={target} /> : undefined;

  switch (mode.prompt) {
    case 'position':
      return <Arrow from={<NumberCard position={target} />} to={answer} />;
    case 'card':
      return <Arrow from={<PlayingCard position={target} />} to={answer} />;
    case 'ahead': {
      const distance = distanceOf(question);
      const label = distance > 1 ? `+${distance}` : undefined;
      if (mode.revealPositions) {
        // Positions appear above both cards once answered.
        return (
          <Arrow
            from={<LabeledCard position={context[0]} labelHidden={!revealed} />}
            to={<LabeledCard position={target} hidden={!revealed} labelHidden={!revealed} />}
            label={label}
          />
        );
      }
      return <Arrow from={<PlayingCard position={context[0]} />} to={answer ?? <HiddenCard />} label={label} />;
    }
    case 'window':
      return (
        <div className={styles.grid}>
          <CardGrid positions={context} hidden={revealed ? undefined : target} />
        </div>
      );
    case 'set': {
      // Suit order, so the order of the cards says nothing about their positions.
      const bySuit = [...solution].sort((a, b) => suitIndex(stack.cardAt(a)) - suitIndex(stack.cardAt(b)));
      return (
        <div className={styles.grid}>
          <CardGrid positions={bySuit} renderCard={(position) => <LabeledCard position={position} labelHidden={!revealed} />} />
        </div>
      );
    }
    case 'none':
      return null;
  }
}
