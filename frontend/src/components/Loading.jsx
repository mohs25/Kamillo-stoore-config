import { useTranslation } from 'react-i18next';

export default function Loading({ label }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-48 items-center justify-center text-sm font-medium text-slate-500 dark:text-slate-400">
      {label || t('loading.default')}...
    </div>
  );
}
