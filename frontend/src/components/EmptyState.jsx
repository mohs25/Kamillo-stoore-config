import { Inbox } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function EmptyState({ title, message }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-44 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900">
      <Inbox className="mb-3 text-slate-400" size={28} />
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title || t('empty.defaultTitle')}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{message || t('empty.defaultMessage')}</p>
    </div>
  );
}
