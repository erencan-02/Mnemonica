import {useRef, useState, type ReactNode} from 'react';
import clsx from 'clsx';
import {FiSettings, FiX} from 'react-icons/fi';
import {parseInteger, STACK_SIZE} from '@site/src/lib/positions';
import {STACKS} from '@site/src/lib/stacks';
import {cardSymbol} from '@site/src/lib/cards';
import {TIMER_RANGE} from '@site/src/game/settings';
import {INPUT_STYLES, isInputStyle} from '@site/src/game/modes';
import {useSettings} from '@site/src/game/useSettings';
import {useCanListen} from '@site/src/game/useCanListen';
import {CardGrid, PlayingCard} from '@site/src/components/Cards';
import {playCue} from '@site/src/lib/cues';
import styles from './styles.module.css';

/** A titled setting with its control on the right. */
function SettingRow({title, description, children}: {title: string; description?: string; children: ReactNode}) {
  return (
    <label className={styles.row}>
      <span>
        <strong>{title}</strong>
        {description && <small>{description}</small>}
      </span>
      {children}
    </label>
  );
}

/** A choice between named options. */
function SelectSetting({
  title,
  description,
  value,
  options,
  onChange,
}: {
  title: string;
  description?: string;
  value: string;
  options: readonly {id: string; label: string}[];
  onChange: (value: string) => void;
}) {
  return (
    <SettingRow title={title} description={description}>
      <select className={styles.select} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(({id, label}) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </SettingRow>
  );
}

/** An on/off setting; its details are shown only while it is on. */
function ToggleSetting({
  title,
  description,
  checked,
  onChange,
  children,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <>
      <SettingRow title={title} description={description}>
        <input
          type="checkbox"
          role="switch"
          className={styles.switch}
          aria-label={title}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
      </SettingRow>
      {checked && children && <div className={styles.details}>{children}</div>}
    </>
  );
}

/** Whole-number setting. Keeps the raw text so the field can be empty or invalid while typing; saves only valid values. */
function NumberSetting({
  title,
  value,
  min,
  max,
  onChange,
  hint,
}: {
  title: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  hint: string;
}) {
  const [text, setText] = useState(String(value));
  const valid = parseInteger(text, min, max) !== null;

  return (
    <div className={styles.number}>
      <SettingRow title={title}>
        <input
          type="number"
          className={clsx(styles.numberInput, !valid && styles.invalid)}
          min={min}
          max={max}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            const parsed = parseInteger(event.target.value, min, max);
            if (parsed !== null) onChange(parsed);
          }}
          onBlur={() => setText(String(value))}
        />
      </SettingRow>
      <small className={clsx(!valid && styles.error)}>{valid ? hint : `Enter a whole number from ${min} to ${max}.`}</small>
    </div>
  );
}

/** The settings themselves. Changes are saved immediately. */
function SettingsForm() {
  const {settings, stack, range, update} = useSettings();
  const canListen = useCanListen();

  return (
    <>
      <SelectSetting
        title="Memorized deck"
        description={stack.description}
        value={stack.id}
        options={STACKS.map(({id, name}) => ({id, label: name}))}
        onChange={(id) => update({stack: id})}
      />
      <div className={clsx(styles.details, styles.deckPreview)} aria-label={`First cards of ${stack.name}`}>
        <CardGrid positions={[1, 2, 3, 4]} renderCard={(position) => <PlayingCard position={position} />} />
        <span aria-hidden>…</span>
      </div>

      <SelectSetting
        title="Answer style"
        description={
          settings.answerStyle === 'voice'
            ? "Questions are read aloud and you answer out loud. Uses the browser's speech recognition (Chrome sends the audio to Google)."
            : 'Type the card or number, pick one of four cards, or (where the browser supports it) answer out loud.'
        }
        value={settings.answerStyle}
        options={INPUT_STYLES.filter((style) => style.id !== 'voice' || canListen || settings.answerStyle === 'voice')}
        onChange={(id) => isInputStyle(id) && update({answerStyle: id})}
      />

      <ToggleSetting
        title="Card range"
        description="Only practise part of the stack: 1–10 to learn it step by step, then 11–20, and so on."
        checked={settings.limitEnabled}
        onChange={(limitEnabled) => update({limitEnabled})}>
        <div className={styles.fields}>
          <NumberSetting
            title="From"
            value={range.from}
            min={1}
            max={range.to}
            onChange={(start) => update({start})}
            hint={`Starts at the ${cardSymbol(stack.cardAt(range.from))}.`}
          />
          <NumberSetting
            title="To"
            value={range.to}
            min={range.from}
            max={STACK_SIZE}
            onChange={(limit) => update({limit})}
            hint={`Ends at the ${cardSymbol(stack.cardAt(range.to))}: ${range.to - range.from + 1} cards.`}
          />
        </div>
        <div className={styles.rangeCards} aria-hidden>
          <PlayingCard position={range.from} />
          <PlayingCard position={range.to} />
        </div>
      </ToggleSetting>

      <ToggleSetting
        title="Timer"
        description="A question not answered in time counts as wrong, and the next one starts."
        checked={settings.timerEnabled}
        onChange={(timerEnabled) => update({timerEnabled})}>
        <NumberSetting
          title="Seconds per question"
          value={settings.timerSeconds}
          min={TIMER_RANGE.min}
          max={TIMER_RANGE.max}
          onChange={(timerSeconds) => update({timerSeconds})}
          hint={`${settings.timerSeconds} seconds to answer each question.`}
        />
      </ToggleSetting>

      <ToggleSetting
        title="Sound"
        description="A tone for right and wrong answers, and a tick in the timer's last 3 seconds."
        checked={settings.sound}
        onChange={(sound) => {
          update({sound});
          // Switching on plays a sample (and unlocks audio, which browsers allow only after a click).
          if (sound) playCue('correct', {sound, vibration: false});
        }}
      />

      <ToggleSetting
        title="Vibration"
        description="The same cues as short vibrations, on phones that support it."
        checked={settings.vibration}
        onChange={(vibration) => {
          update({vibration});
          if (vibration) playCue('correct', {sound: false, vibration});
        }}
      />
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
          <small className={styles.note}>Changing a setting during a game starts a new round.</small>
          <button type="submit" className="button button--primary button--block">
            Done
          </button>
        </form>
      </dialog>
    </>
  );
}
