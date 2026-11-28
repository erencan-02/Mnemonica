import type {CSSProperties} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import {POSITIONS} from '@site/src/lib/positions';
import {formatDuration} from '@site/src/lib/format';
import {accuracy, averageMs, heatColor, resetDeck, totals, weakest, type Tally} from '@site/src/game/stats';
import {useSettings} from '@site/src/game/useSettings';
import {useStats} from '@site/src/game/useStored';
import {CardGrid, PlayingCard} from '@site/src/components/Cards';
import page from './page.module.css';
import styles from './statistics.module.css';

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** One position of the heat map: its card, framed in the colour of its accuracy. */
function HeatCell({position, tally}: {position: number; tally?: Tally}) {
  const title = tally
    ? `Position ${position}: ${tally.correct} of ${tally.attempts} right, ${formatDuration(averageMs(tally))} on average`
    : `Position ${position}: not practised yet`;
  return (
    <figure
      className={clsx(styles.cell, !tally && styles.untried)}
      style={tally ? ({'--heat': heatColor(accuracy(tally))} as CSSProperties) : undefined}
      title={title}>
      <figcaption className={styles.position}>{position}</figcaption>
      <PlayingCard position={position} />
      <span className={styles.numbers}>{tally ? `${percent(accuracy(tally))} · ${formatDuration(averageMs(tally))}` : '–'}</span>
    </figure>
  );
}

function Legend() {
  return (
    <div className={styles.legend} aria-hidden>
      <span>0% right</span>
      <span className={styles.gradient} />
      <span>100%</span>
      <span className={clsx(styles.swatch, styles.untried)} />
      <span>not practised</span>
    </div>
  );
}

function Figure({value, label}: {value: string; label: string}) {
  return (
    <div className={styles.figure}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

export default function StatisticsPage() {
  const {stack} = useSettings();
  const [stats, updateStats] = useStats();
  const deck = stats[stack.id] ?? {};
  const total = totals(deck);

  const reset = () => {
    if (window.confirm(`Delete all statistics for ${stack.name}? This cannot be undone.`)) {
      updateStats((current) => resetDeck(current, stack.id));
    }
  };

  return (
    <Layout title="Statistics" description="Accuracy and answer time per position of the memorized deck">
      <main className="container margin-vert--lg">
        <header className={page.header}>
          <Heading as="h1">Statistics</Heading>
          <p className={page.subtitle}>
            {stack.name}: how well you know each position, from every game mode. Change the deck in the settings.
          </p>
        </header>

        {total.attempts === 0 ? (
          <p className={clsx('alert alert--info', styles.empty)}>
            No answers yet for {stack.name}. Play any mode, and your results show up here.
          </p>
        ) : (
          <>
            <div className={styles.overview}>
              <Figure value={String(total.attempts)} label="answers" />
              <Figure value={percent(accuracy(total))} label="right" />
              <Figure value={formatDuration(averageMs(total))} label="average time" />
              <Figure value={`${Object.keys(deck).length} / ${POSITIONS.length}`} label="positions practised" />
            </div>

            <section className={styles.section}>
              <Heading as="h2">Weakest cards</Heading>
              <div className={styles.weakest}>
                <CardGrid positions={weakest(deck)} />
              </div>
            </section>
          </>
        )}

        <section className={styles.section}>
          <Heading as="h2">All positions</Heading>
          <Legend />
          <div className={styles.map}>
            <CardGrid positions={POSITIONS} renderCard={(position) => <HeatCell position={position} tally={deck[position]} />} />
          </div>
        </section>

        {total.attempts > 0 && (
          <div className={styles.reset}>
            <button type="button" className="button button--outline button--danger button--sm" onClick={reset}>
              Reset statistics for {stack.name}
            </button>
          </div>
        )}
      </main>
    </Layout>
  );
}
