import {useRef, useState} from 'react';
import clsx from 'clsx';
import {FiSettings, FiX} from 'react-icons/fi';
import {cardAt, parsePosition, STACK_SIZE} from '@site/src/lib/stack';
import {cardSymbol} from '@site/src/lib/cards';
import {useSettings} from '@site/src/game/useSettings';
import {PlayingCard} from '@site/src/components/Cards';
import styles from './styles.module.css';

/** The settings themselves. Changes are saved immediately. */
function SettingsForm() {
  const {settings, update} = useSettings();
  // Raw text, so the field can be empty or invalid while typing; only valid numbers are saved.
  const [limitText, setLimitText] = useState(String(settings.limit));
  const limitValid = parsePosition(limitText) !== null;

  return (
    <>
      <label className={styles.row}>
        <span>
          <strong>Limit cards</strong>
          <small>Only practise the first cards of the stack, to learn it step by step.</small>
        </span>
        <input
          type="checkbox"
          role="switch"
          className={styles.switch}
          checked={settings.limitEnabled}
          onChange={(event) => update({limitEnabled: event.target.checked})}
        />
      </label>

      {settings.limitEnabled && (
        <div className={styles.limit}>
          <div>
            <label className={styles.row}>
              <strong>Maximum card</strong>
              <input
                type="number"
                className={clsx(styles.number, !limitValid && styles.invalid)}
                min={1}
                max={STACK_SIZE}
                value={limitText}
                onChange={(event) => {
                  setLimitText(event.target.value);
                  const limit = parsePosition(event.target.value);
                  if (limit !== null) update({limit});
                }}
                onBlur={() => setLimitText(String(settings.limit))}
              />
            </label>
            <small className={clsx(!limitValid && styles.error)}>
              {limitValid
                ? `Quizzes cover positions 1–${settings.limit}, up to the ${cardSymbol(cardAt(settings.limit))}.`
                : `Enter a number from 1 to ${STACK_SIZE}.`}
            </small>
          </div>
          <PlayingCard position={settings.limit} />
        </div>
      )}
    </>
  );
}

/**
 * Gear button in the navbar (custom navbar item type `custom-settings`) that opens the settings dialog.
 * It stays in the top bar on small screens too, so it renders nothing in the mobile sidebar.
 */
export default function SettingsNavbarItem({mobile = false}: {mobile?: boolean}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Remount the form on every opening so it shows the current settings.
  const [openings, setOpenings] = useState(0);

  if (mobile) return null;

  const open = () => {
    setOpenings((count) => count + 1);
    dialog.current?.showModal();
  };

  return (
    <>
      <button type="button" className={clsx('clean-btn', styles.trigger)} onClick={open} aria-label="Settings" title="Settings">
        <FiSettings className={styles.icon} aria-hidden />
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="settings-title"
        // A click on the dialog element itself is a click on the backdrop.
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}>
        <form method="dialog" className={styles.panel}>
          <header className={styles.header}>
            <h2 id="settings-title">Settings</h2>
            <button type="submit" className={clsx('clean-btn', styles.trigger)} aria-label="Close settings">
              <FiX className={styles.icon} aria-hidden />
            </button>
          </header>
          <SettingsForm key={openings} />
          <button type="submit" className="button button--primary button--block">
            Done
          </button>
        </form>
      </dialog>
    </>
  );
}
