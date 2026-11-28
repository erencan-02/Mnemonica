import {useRef, useState, type CSSProperties} from 'react';
import clsx from 'clsx';
import {useSwipeable} from 'react-swipeable';
import {FiChevronLeft, FiChevronRight} from 'react-icons/fi';
import {positionsIn, type Range} from '@site/src/lib/positions';
import {useKeyDown} from '@site/src/game/useKeyDown';
import {FlipCard} from '@site/src/components/Cards';
import styles from './styles.module.css';

/** How far (px) a card must be dragged to be swiped away. */
const SWIPE_DISTANCE = 80;

/** How long a swiped card takes to fly off, in ms (the CSS transition of `.card` matches it). */
const LEAVE_MS = 250;

/** Leaving to the left shows the next card, to the right the previous one. */
type Direction = -1 | 1;

/**
 * Flip through the cards of a range one at a time: tap (or Space, ↑, ↓) turns the card over, swiping
 * (or ←, →) throws it off to the side and brings in the next or previous position, wrapping around.
 */
export default function Flashcards({range}: {range: Range}) {
  const positions = positionsIn(range);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [leaving, setLeaving] = useState<Direction | null>(null);
  // A drag must not count as a tap that flips the card.
  const dragged = useRef(false);

  const position = positions[index];

  /**
   * Throws the card off towards `direction`, then shows the next (or previous) one, number side up.
   * A timer rather than the transition's end event, so the card moves on even where animations do not run.
   */
  const move = (direction: Direction) => {
    if (leaving !== null) return;
    setLeaving(direction);
    setTimeout(() => {
      setIndex((current) => (current - direction + positions.length) % positions.length);
      setFlipped(false);
      setLeaving(null);
      setDragX(0);
    }, LEAVE_MS);
  };

  const swipe = useSwipeable({
    onSwiping: ({deltaX}) => {
      if (leaving !== null) return;
      if (Math.abs(deltaX) > 8) dragged.current = true;
      setDragX(deltaX);
    },
    onSwiped: ({deltaX}) => {
      if (Math.abs(deltaX) >= SWIPE_DISTANCE) move(deltaX < 0 ? -1 : 1);
      else setDragX(0);
      // Cleared only after the click that ends a mouse drag (which must not flip); touch drags may end without one.
      setTimeout(() => {
        dragged.current = false;
      }, 0);
    },
    trackMouse: true,
    preventScrollOnSwipe: true,
  });

  useKeyDown((event) => {
    if (event.key === 'ArrowLeft') move(1);
    else if (event.key === 'ArrowRight') move(-1);
    else if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key) && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      setFlipped((current) => !current);
    }
  });

  if (positions.length === 0) return null;

  // Follows the finger while dragging; flies off (and fades) when swiped away.
  const offset = leaving !== null ? `${leaving * 130}%` : `${dragX}px`;
  const tilt = leaving !== null ? leaving * 25 : dragX / 15;
  const cardStyle = {'--offset': offset, '--tilt': `${tilt}deg`} as CSSProperties;

  return (
    <div className={styles.flashcards}>
      <p className={styles.counter}>
        {index + 1} of {positions.length}
      </p>
      <div className={styles.table} {...swipe}>
        <div
          key={position}
          className={clsx(styles.card, dragX !== 0 && leaving === null && styles.dragging, leaving !== null && styles.leaving)}
          style={cardStyle}>
          <FlipCard
            position={position}
            flipped={flipped}
            onFlip={() => {
              if (!dragged.current) setFlipped((current) => !current);
            }}
          />
        </div>
      </div>
      <div className={styles.controls}>
        <button type="button" className="button button--secondary" onClick={() => move(1)} aria-label="Previous card">
          <FiChevronLeft aria-hidden /> Previous
        </button>
        <button type="button" className="button button--primary" onClick={() => move(-1)} aria-label="Next card">
          Next <FiChevronRight aria-hidden />
        </button>
      </div>
      <p className={styles.hint}>Tap the card or press Space to turn it over. Swipe, or use ← and →, to move through the stack.</p>
    </div>
  );
}
