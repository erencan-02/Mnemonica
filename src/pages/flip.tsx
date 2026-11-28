import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import {isFullRange} from '@site/src/lib/positions';
import {useSettings} from '@site/src/game/useSettings';
import Flashcards from '@site/src/components/Flashcards';
import styles from './page.module.css';

export default function FlipPage() {
  const {stack, range} = useSettings();
  return (
    <Layout title="Flip" description="Flip through the memorized deck card by card">
      <main className="container margin-vert--lg">
        <header className={styles.header}>
          <Heading as="h1">Flip Through the Cards</Heading>
          <p className={styles.subtitle}>
            {stack.name}, {isFullRange(range) ? 'all 52 positions' : `positions ${range.from}–${range.to}`}, one at a time.
          </p>
        </header>
        {/* A new range starts again at its first card. */}
        <Flashcards key={`${range.from}-${range.to}`} range={range} />
      </main>
    </Layout>
  );
}
