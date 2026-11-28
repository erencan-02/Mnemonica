import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import {POSITIONS} from '@site/src/lib/stack';
import {CardGrid} from '@site/src/components/Cards';
import styles from './page.module.css';

export default function StackPage() {
  return (
    <Layout title="Stack" description="The full Mnemonica stack in the classic 4 × 13 grid">
      <main className="container margin-vert--lg">
        <header className={styles.header}>
          <Heading as="h1">The Mnemonica Stack</Heading>
          <p className={styles.subtitle}>All 52 cards in the classic 4 × 13 grid, read left to right, top to bottom.</p>
        </header>
        <div className={styles.stack}>
          <CardGrid positions={POSITIONS} />
        </div>
      </main>
    </Layout>
  );
}
