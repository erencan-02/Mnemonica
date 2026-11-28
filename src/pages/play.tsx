import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import BrowserOnly from '@docusaurus/BrowserOnly';
import {useLocation} from '@docusaurus/router';
import {DEFAULT_MODE, findInputStyle, findMode, INPUT_STYLES, MODES, playUrl} from '@site/src/game/modes';
import {useSettings} from '@site/src/game/useSettings';
import {STACK_SIZE} from '@site/src/lib/positions';
import {DEFAULT_STACK} from '@site/src/lib/stacks';
import OptionGroup from '@site/src/components/OptionGroup';
import Quiz from '@site/src/components/Quiz';
import styles from './page.module.css';

/** Mode and answer style come from the URL (?mode=…&answer=…) so every setup is linkable. */
function Play() {
  const params = new URLSearchParams(useLocation().search);
  const mode = findMode(params.get('mode')) ?? DEFAULT_MODE;
  const style = findInputStyle(params.get('answer'))?.id ?? INPUT_STYLES[0].id;
  const {stack, maxPosition, timeLimit} = useSettings();

  return (
    <>
      <header className={styles.header}>
        <Heading as="h1">{mode.title}</Heading>
        <p className={styles.subtitle}>
          {mode.description}
          {[
            stack !== DEFAULT_STACK && stack.name,
            maxPosition < STACK_SIZE && `Cards 1–${maxPosition}`,
            timeLimit !== null && `${timeLimit}s per question`,
          ]
            .filter(Boolean)
            .map((badge) => (
              <span key={String(badge)} className="badge badge--secondary margin-left--sm" title="Change this in the settings">
                {badge}
              </span>
            ))}
        </p>
        <div className={styles.options}>
          <OptionGroup
            label="Game mode"
            options={MODES.map((m) => ({key: m.id, label: m.title, to: playUrl(m.id, style), active: m === mode}))}
          />
          <OptionGroup
            label="Answer style"
            options={INPUT_STYLES.map((s) => ({key: s.id, label: s.label, to: playUrl(mode.id, s.id), active: s.id === style}))}
          />
        </div>
      </header>
      {/* Switching the answer style or timer keeps the round; switching the mode, deck or card limit starts a new one. */}
      <Quiz
        key={`${mode.id}-${stack.id}-${maxPosition}`}
        mode={mode}
        style={style}
        round={{stack, limit: maxPosition}}
        timeLimit={timeLimit}
      />
    </>
  );
}

export default function PlayPage() {
  return (
    <Layout title="Practice" description="Practise the Mnemonica stack">
      <main className="container margin-vert--lg">
        {/* Questions are random, so render only in the browser. */}
        <BrowserOnly fallback={<p className={styles.header}>Loading…</p>}>{() => <Play />}</BrowserOnly>
      </main>
    </Layout>
  );
}
