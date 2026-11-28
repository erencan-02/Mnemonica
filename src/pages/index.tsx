import type {CSSProperties} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import {displayedAt, makeQuestion, MENU_MODES, playUrl, questionTargets, type GameMode} from '@site/src/game/modes';
import {FULL_RANGE, GRID_COLUMNS} from '@site/src/lib/positions';
import {DEFAULT_STACK} from '@site/src/lib/stacks';
import Prompt from '@site/src/components/Prompt';
import {CardGrid, LabeledCard} from '@site/src/components/Cards';
import styles from './page.module.css';

/** The position every preview is built around (Q♥ in Mnemonica). */
const PREVIEW_TARGET = 11;

const PREVIEW_ROUND = {stack: DEFAULT_STACK, range: FULL_RANGE};

/** Fixed (non-random, so it renders the same on server and client) preview question; in-order modes start at the top. */
const previewQuestion = (mode: GameMode) =>
  makeQuestion(mode, mode.pace?.inOrder ? questionTargets(mode, FULL_RANGE, DEFAULT_STACK)[0] : PREVIEW_TARGET, PREVIEW_ROUND, () => 0.5);

/** Columns and rows of the menu grid: 2 columns on tall screens; on wide ones 2, 3 or 4, so two rows suffice (see page.module.css). */
const WIDE_COLUMNS = Math.min(4, Math.max(2, Math.ceil(MENU_MODES.length / 2)));
const MENU_GRID = {
  '--cols-wide': WIDE_COLUMNS,
  '--rows-wide': Math.ceil(MENU_MODES.length / WIDE_COLUMNS),
  '--rows-tall': Math.ceil(MENU_MODES.length / 2),
} as CSSProperties;

/** What a mode's questions look like: its prompt, or for modes that show their cards in the answer area, a row of them. */
function Preview({mode}: {mode: GameMode}) {
  const question = previewQuestion(mode);
  if (mode.prompt !== 'none') return <Prompt mode={mode} question={question} revealed={false} />;
  const {context, solution} = question;
  const first = Math.max(0, Math.min(context.indexOf(solution[0]), context.length - GRID_COLUMNS));
  return (
    <div className={styles.previewRow}>
      <CardGrid
        positions={context.slice(first, first + GRID_COLUMNS)}
        renderCard={(position) => <LabeledCard position={displayedAt(mode, position, question)} caption={position} />}
      />
    </div>
  );
}

function ModeCard({mode}: {mode: GameMode}) {
  return (
    <section className={clsx('card', styles.mode)} title={mode.description}>
      <div className={styles.modeInner}>
        <div className={styles.preview} aria-hidden>
          <Preview mode={mode} />
        </div>
        <div className={styles.modeBody}>
          <Heading as="h2" className={styles.modeTitle}>
            {mode.title}
          </Heading>
          <p>{mode.description}</p>
          {/* Its stretched click area (see .play) makes the whole card open the mode. */}
          <Link className={clsx('button button--primary button--sm button--block', styles.play)} to={playUrl(mode.id)}>
            Play
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <Layout description="Learn a memorized deck such as Juan Tamariz's Mnemonica with several practice modes.">
      <main className="container margin-vert--md">
        <header className={styles.header}>
          <Heading as="h1">Mnemonica Trainer</Heading>
          <p className={styles.subtitle}>Choose a game mode. Deck, answer style, card range and timer are in the settings.</p>
        </header>

        <div className={styles.modes} style={MENU_GRID}>
          {MENU_MODES.map((mode) => (
            <ModeCard key={mode.id} mode={mode} />
          ))}
        </div>
      </main>
    </Layout>
  );
}
