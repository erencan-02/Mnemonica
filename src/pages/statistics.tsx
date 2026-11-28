import type {CSSProperties} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import {POSITIONS} from '@site/src/lib/positions';
import {formatDuration} from '@site/src/lib/format';
import {accuracy, averageMs, heatColor, resetDeck, scoreShare, totals, weakest, type Tally} from '@site/src/game/stats';
import {useSettings} from '@site/src/game/useSettings';
import {useStats} from '@site/src/game/useStored';
import {CardGrid, PlayingCard} from '@site/src/components/Cards';
import page from './page.module.css';
import styles from './statistics.module.css';

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** "3 of 4 right (1 with hints), 2.1 s on average" */
const describeTally = (tally: Tally) =>
  `${tally.correct} of ${tally.attempts} right${tally.hinted > 0 ? ` (${tally.hinted} with hints)` : ''}, ` +
  `${formatDuration(averageMs(tally))} on average`;

/** One position of the heat map: its card, framed in the colour of its score (hints count against it). */
function HeatCell({position, tally}: {position: number; tally?: Tally}) {
  return (
    <figure
      className={clsx(styles.cell, !tally && styles.untried)}
      style={tally ? ({'--heat': heatColor(scoreShare(tally))} as CSSProperties) : undefined}
      title={`Position ${position}: ${tally ? describeTally(tally) : 'not practised yet'}`}>
      <figcaption className={styles.position}>{position}</figcaption>
      <PlayingCard position={position} />
      <span className={styles.numbers}>
        {tally ? `${percent(scoreShare(tally))} · ${formatDuration(averageMs(tally))}` : '–'}
        {tally && tally.hinted > 0 && <span className={styles.hinted}> · {tally.hinted} hinted</span>}
      </span>
    </figure>
  );
}

function Legend() {
  return (
    <div className={styles.legend} aria-hidden>
      <span>Score 0%</span>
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
              <Figure value={String(total.attempts)} label={total.attempts === 1 ? 'answer' : 'answers'} />
              <Figure value={percent(accuracy(total))} label="right" />
              <Figure value={percent(scoreShare(total))} label="score (hints cost part of a point)" />
              <Figure value={String(total.hinted)} label={total.hinted === 1 ? 'answer with hints' : 'answers with hints'} />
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
