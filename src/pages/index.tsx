import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import {INPUT_STYLES, makeQuestion, MENU_MODES, playUrl, questionTargets, type GameMode} from '@site/src/game/modes';
import {STACK_SIZE} from '@site/src/lib/positions';
import {DEFAULT_STACK} from '@site/src/lib/stacks';
import OptionGroup from '@site/src/components/OptionGroup';
import Prompt from '@site/src/components/Prompt';
import styles from './page.module.css';

/** The position every preview is built around (Q♥ in Mnemonica). */
const PREVIEW_TARGET = 11;

const PREVIEW_ROUND = {stack: DEFAULT_STACK, limit: STACK_SIZE};

/** Fixed (non-random, so it renders the same on server and client) preview question; survival starts at the top. */
const previewQuestion = (mode: GameMode) =>
  makeQuestion(mode, mode.survival ? questionTargets(mode, STACK_SIZE)[0] : PREVIEW_TARGET, PREVIEW_ROUND, () => 0.5);

function ModeCard({mode}: {mode: GameMode}) {
  return (
    <section className={clsx('card', styles.mode)} title={mode.description}>
      <div className={styles.preview} aria-hidden>
        <Prompt mode={mode} question={previewQuestion(mode)} revealed={false} />
      </div>
      <div className={styles.modeBody}>
        <Heading as="h2" className={styles.modeTitle}>
          {mode.title}
        </Heading>
        <p>{mode.description}</p>
        <OptionGroup
          block
          label={`Start ${mode.title}`}
          options={INPUT_STYLES.map((style) => ({key: style.id, label: style.label, to: playUrl(mode.id, style.id)}))}
        />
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
          <p className={styles.subtitle}>Choose a game mode and how you want to answer.</p>
        </header>

        <div className={styles.modes}>
          {MENU_MODES.map((mode) => (
            <ModeCard key={mode.id} mode={mode} />
          ))}
        </div>
      </main>
    </Layout>
  );
}
