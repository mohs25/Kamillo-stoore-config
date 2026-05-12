import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

export function Field({ label, children }) {
  return (
    <label className="grid gap-1.5">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function Input(props) {
  const { t } = useTranslation();
  return (
    <input
      {...props}
      className={clsx('field', props.className)}
      onInvalid={(event) => {
        event.currentTarget.setCustomValidity(event.currentTarget.validity.valueMissing ? t('validation.required') : t('validation.invalid'));
        props.onInvalid?.(event);
      }}
      onInput={(event) => {
        event.currentTarget.setCustomValidity('');
        props.onInput?.(event);
      }}
    />
  );
}

export function Textarea(props) {
  const { t } = useTranslation();
  return (
    <textarea
      {...props}
      className={clsx('field min-h-24 resize-y', props.className)}
      onInvalid={(event) => {
        event.currentTarget.setCustomValidity(event.currentTarget.validity.valueMissing ? t('validation.required') : t('validation.invalid'));
        props.onInvalid?.(event);
      }}
      onInput={(event) => {
        event.currentTarget.setCustomValidity('');
        props.onInput?.(event);
      }}
    />
  );
}

export function Select({ children, ...props }) {
  const { t } = useTranslation();
  return (
    <select
      {...props}
      className={clsx('field', props.className)}
      onInvalid={(event) => {
        event.currentTarget.setCustomValidity(t('validation.required'));
        props.onInvalid?.(event);
      }}
      onInput={(event) => {
        event.currentTarget.setCustomValidity('');
        props.onInput?.(event);
      }}
    >
      {children}
    </select>
  );
}
