import type {ReactNode} from 'react';
import clsx from 'clsx';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {cardName} from '@site/src/lib/cards';
import {cardAt} from '@site/src/lib/stack';
import type {AnswerKind} from '@site/src/game/modes';
import styles from './styles.module.css';

/**
 * Card sizes are set by the surrounding layout through the `--card-width` CSS variable,
 * so the same components render at any size.
 */

function CardFrame({className, label, children}: {className?: string; label: string; children: ReactNode}) {
  return (
    <div className={clsx(styles.frame, className)} role="img" aria-label={label}>
      {children}
    </div>
  );
}

function CardImage({file}: {file: string}) {
  return <img className={styles.image} src={useBaseUrl(`/img/cards/${file}.svg`)} alt="" draggable={false} />;
}

/** Face of the card at a stack position. */
export function PlayingCard({position}: {position: number}) {
  const card = cardAt(position);
  return (
    <CardFrame label={cardName(card)}>
      <CardImage file={card} />
    </CardFrame>
  );
}

/** Card back with a position number on it. */
export function NumberCard({position}: {position: number}) {
  return (
    <CardFrame label={`Position ${position}`}>
      <CardImage file="2B" />
      <span className={styles.number}>{position}</span>
    </CardFrame>
  );
}

/** Greyed-out placeholder for a card the player has to recall. */
export function HiddenCard() {
  return (
    <CardFrame className={styles.hidden} label="Hidden card">
      <span className={styles.number}>?</span>
    </CardFrame>
  );
}

/** A position rendered the way an answer of `kind` looks. */
export function AnswerFace({kind, position}: {kind: AnswerKind; position: number}) {
  return kind === 'card' ? <PlayingCard position={position} /> : <NumberCard position={position} />;
}

/** A card with its stack position printed above it, as in the study grid. */
export function LabeledCard({position, hidden = false}: {position: number; hidden?: boolean}) {
  return (
    <figure className={styles.labeled}>
      <figcaption className={styles.caption}>{position}</figcaption>
      {hidden ? <HiddenCard /> : <PlayingCard position={position} />}
    </figure>
  );
}

/** Labeled cards laid out 4 per row: one row of the study grid, or the whole stack. */
export function CardGrid({positions, hidden}: {positions: readonly number[]; hidden?: number}) {
  return (
    <div className={styles.grid}>
      {positions.map((position) => (
        <LabeledCard key={position} position={position} hidden={position === hidden} />
      ))}
    </div>
  );
}
