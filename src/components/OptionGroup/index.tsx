import clsx from 'clsx';
import Link from '@docusaurus/Link';

export interface Option {
  key: string;
  label: string;
  to: string;
  active?: boolean;
}

/** A row of link buttons (Infima button group), highlighting the active one. */
export default function OptionGroup({options, label, block = false}: {options: Option[]; label: string; block?: boolean}) {
  return (
    <div className={clsx('button-group', block && 'button-group--block')} role="group" aria-label={label}>
      {options.map(({key, label: text, to, active}) => (
        <Link
          key={key}
          to={to}
          className={clsx('button button--primary button--sm', active ? 'button--active' : 'button--outline')}
          aria-current={active ? 'page' : undefined}>
          {text}
        </Link>
      ))}
    </div>
  );
}
