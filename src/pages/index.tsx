import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import {INPUT_STYLES, MODES, playUrl} from '@site/src/game/modes';
import OptionGroup from '@site/src/components/OptionGroup';
import Prompt from '@site/src/components/Prompt';
import styles from './page.module.css';

/** Position used for the mode previews (Q♥). */
const PREVIEW_TARGET = 11;

export default function Home() {
  return (
    <Layout description="Learn Juan Tamariz's Mnemonica stack with three practice modes.">
      <main className="container margin-vert--lg">
        <header className={styles.header}>
          <Heading as="h1">Mnemonica Trainer</Heading>
          <p className={styles.subtitle}>Choose a game mode and how you want to answer.</p>
        </header>

        <div className={styles.modes}>
          {MODES.map((mode) => (
            <section key={mode.id} className={clsx('card', styles.mode)}>
              <div className="card__header">
                <Heading as="h2" className={styles.modeTitle}>
                  {mode.title}
                </Heading>
              </div>
              <div className={clsx('card__body', styles.modeBody)}>
                <div className={styles.preview} aria-hidden>
                  <Prompt mode={mode} target={PREVIEW_TARGET} revealed={false} />
                </div>
                <p>{mode.description}</p>
              </div>
              <div className="card__footer">
                <OptionGroup
                  block
                  label={`Start ${mode.title}`}
                  options={INPUT_STYLES.map((style) => ({key: style.id, label: style.label, to: playUrl(mode.id, style.id)}))}
                />
              </div>
            </section>
          ))}
        </div>
      </main>
    </Layout>
  );
}
