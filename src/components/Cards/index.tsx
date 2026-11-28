import {Fragment, type ReactNode} from 'react';
import clsx from 'clsx';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {cardName} from '@site/src/lib/cards';
import type {AnswerKind} from '@site/src/game/modes';
import {useStack} from '@site/src/game/useSettings';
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

/** Face of the card at a position of the selected stack. */
export function PlayingCard({position}: {position: number}) {
  const card = useStack().cardAt(position);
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

/**
 * A card with its stack position printed above it, as in the study grid. With `labelHidden` the
 * position is not shown yet, but its space is kept, so revealing it later does not move anything.
 */
export function LabeledCard({
  position,
  caption = position,
  hidden = false,
  labelHidden = false,
}: {
  position: number;
  /** What is printed above the card; its own position by default. */
  caption?: number;
  hidden?: boolean;
  labelHidden?: boolean;
}) {
  return (
    <figure className={styles.labeled}>
      <figcaption className={clsx(styles.caption, labelHidden && styles.captionHidden)} aria-hidden={labelHidden}>
        {caption}
      </figcaption>
      {hidden ? <HiddenCard /> : <PlayingCard position={position} />}
    </figure>
  );
}

/** Card back with its position that flips over to the card face when clicked. */
export function FlipCard({position, flipped, onFlip}: {position: number; flipped: boolean; onFlip: () => void}) {
  const stack = useStack();
  return (
    <button
      type="button"
      className={styles.flip}
      onClick={onFlip}
      aria-pressed={flipped}
      aria-label={flipped ? cardName(stack.cardAt(position)) : `Reveal position ${position}`}>
      <span className={clsx(styles.flipInner, flipped && styles.flipped)} aria-hidden>
        <span className={styles.flipFace}>
          <NumberCard position={position} />
        </span>
        <span className={clsx(styles.flipFace, styles.flipBack)}>
          <PlayingCard position={position} />
        </span>
      </span>
    </button>
  );
}

const defaultCard = (hidden?: number) => (position: number) => <LabeledCard position={position} hidden={position === hidden} />;

/**
 * Cards laid out 4 per row, as in the study grid: one row, a neighbourhood or the whole stack.
 * Renders labeled cards (with `hidden` greyed out) unless `renderCard` says otherwise.
 */
export function CardGrid({
  positions,
  hidden,
  renderCard = defaultCard(hidden),
}: {
  positions: readonly number[];
  hidden?: number;
  renderCard?: (position: number) => ReactNode;
}) {
  return (
    <div className={styles.grid}>
      {positions.map((position) => (
        <Fragment key={position}>{renderCard(position)}</Fragment>
      ))}
    </div>
  );
}
