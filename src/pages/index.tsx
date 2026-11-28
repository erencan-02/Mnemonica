import type {ReactNode} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import {INPUT_STYLES, makeQuestion, MODES, playUrl, POSITION_GRID, questionTargets, type GameMode} from '@site/src/game/modes';
import {STACK_SIZE} from '@site/src/lib/positions';
import {DEFAULT_STACK} from '@site/src/lib/stacks';
import OptionGroup, {type Option} from '@site/src/components/OptionGroup';
import Prompt from '@site/src/components/Prompt';
import {CardGrid, NumberCard, PlayingCard} from '@site/src/components/Cards';
import styles from './page.module.css';

/** The position every preview is built around (Q♥ in Mnemonica). */
const PREVIEW_TARGET = 11;

const PREVIEW_ROUND = {stack: DEFAULT_STACK, limit: STACK_SIZE};

/** Fixed (non-random, so it renders the same on server and client) preview question; survival starts at the top. */
const previewQuestion = (mode: GameMode) =>
  makeQuestion(mode, mode.survival ? questionTargets(mode, STACK_SIZE)[0] : PREVIEW_TARGET, PREVIEW_ROUND, () => 0.5);

function ModeCard({title, description, preview, options}: {title: string; description: string; preview: ReactNode; options: Option[]}) {
  return (
    <section className={clsx('card', styles.mode)}>
      <div className="card__header">
        <Heading as="h2" className={styles.modeTitle}>
          {title}
        </Heading>
      </div>
      <div className={clsx('card__body', styles.modeBody)}>
        <div className={styles.preview} aria-hidden>
          {preview}
        </div>
        <p>{description}</p>
      </div>
      <div className="card__footer">
        <OptionGroup block label={`Start ${title}`} options={options} />
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <Layout description="Learn Juan Tamariz's Mnemonica stack with several practice modes.">
      <main className="container margin-vert--lg">
        <header className={styles.header}>
          <Heading as="h1">Mnemonica Trainer</Heading>
          <p className={styles.subtitle}>Choose a game mode and how you want to answer.</p>
        </header>

        <div className={styles.modes}>
          {MODES.map((mode) => (
            <ModeCard
              key={mode.id}
              title={mode.title}
              description={mode.description}
              preview={<Prompt mode={mode} question={previewQuestion(mode)} revealed={false} />}
              options={INPUT_STYLES.map((style) => ({key: style.id, label: style.label, to: playUrl(mode.id, style.id)}))}
            />
          ))}
          <ModeCard
            title={POSITION_GRID.title}
            description={POSITION_GRID.description}
            preview={
              <div className={styles.previewGrid}>
                <CardGrid
                  positions={[9, 10, 11, 12]}
                  renderCard={(position) =>
                    position === PREVIEW_TARGET ? <PlayingCard position={position} /> : <NumberCard position={position} />
                  }
                />
              </div>
            }
            options={[{key: 'open', label: 'Open grid', to: POSITION_GRID.path}]}
          />
        </div>
      </main>
    </Layout>
  );
}
