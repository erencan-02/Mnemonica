import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import BrowserOnly from '@docusaurus/BrowserOnly';
import {useLocation} from '@docusaurus/router';
import {DEFAULT_MODE, findMode} from '@site/src/game/modes';
import {useSettings} from '@site/src/game/useSettings';
import {canListen} from '@site/src/lib/voice';
import {isFullRange} from '@site/src/lib/positions';
import {DEFAULT_STACK} from '@site/src/lib/stacks';
import Quiz from '@site/src/components/Quiz';
import styles from './page.module.css';

/** The mode comes from the URL (?mode=…) so every mode is linkable; everything else from the settings. */
function Play() {
  const mode = findMode(new URLSearchParams(useLocation().search).get('mode')) ?? DEFAULT_MODE;
  const {settings, stack, range, timeLimit} = useSettings();
  // Voice answers where the browser can listen; multiple choice otherwise.
  const style = settings.answerStyle === 'voice' && !canListen() ? 'choice' : settings.answerStyle;

  return (
    <>
      <header className={styles.header}>
        <Heading as="h1">{mode.title}</Heading>
        <p className={styles.subtitle}>
          <span className={styles.description}>{mode.description}</span>
          {[
            stack !== DEFAULT_STACK && stack.name,
            !isFullRange(range) && `Cards ${range.from}–${range.to}`,
            timeLimit !== null && `${timeLimit}s per question`,
          ]
            .filter(Boolean)
            .map((badge) => (
              <span key={String(badge)} className="badge badge--secondary margin-left--sm" title="Change this in the settings">
                {badge}
              </span>
            ))}
        </p>
      </header>
      {/* Any change to the settings starts a new round. */}
      <Quiz
        key={`${mode.id}-${stack.id}-${range.from}-${range.to}-${style}-${timeLimit}`}
        mode={mode}
        style={style}
        round={{stack, range}}
        timeLimit={timeLimit}
      />
    </>
  );
}

export default function PlayPage() {
  return (
    <Layout title="Practice" description="Practise the Mnemonica stack">
      <main className={clsx('container', styles.play)}>
        {/* Questions are random, so render only in the browser. */}
        <BrowserOnly fallback={<p className={styles.header}>Loading…</p>}>{() => <Play />}</BrowserOnly>
      </main>
    </Layout>
  );
}
