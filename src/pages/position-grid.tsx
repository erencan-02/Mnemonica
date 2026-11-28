import {useState} from 'react';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import {POSITION_GRID} from '@site/src/game/modes';
import {POSITIONS} from '@site/src/lib/positions';
import {CardGrid, FlipCard} from '@site/src/components/Cards';
import styles from './page.module.css';

export default function PositionGridPage() {
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set());

  const toggle = (position: number) =>
    setRevealed((current) => {
      const next = new Set(current);
      if (!next.delete(position)) next.add(position);
      return next;
    });

  return (
    <Layout title={POSITION_GRID.title} description={POSITION_GRID.description}>
      <main className="container margin-vert--lg">
        <header className={styles.header}>
          <Heading as="h1">{POSITION_GRID.title}</Heading>
          <p className={styles.subtitle}>{POSITION_GRID.description}</p>
          <div className={styles.options}>
            <button type="button" className="button button--primary button--sm" onClick={() => setRevealed(new Set(POSITIONS))}>
              Reveal all
            </button>
            <button type="button" className="button button--secondary button--sm" onClick={() => setRevealed(new Set())}>
              Hide all
            </button>
          </div>
        </header>
        <div className={styles.stack}>
          <CardGrid
            positions={POSITIONS}
            renderCard={(position) => (
              <FlipCard position={position} flipped={revealed.has(position)} onFlip={() => toggle(position)} />
            )}
          />
        </div>
      </main>
    </Layout>
  );
}
