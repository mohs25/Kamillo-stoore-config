import { useTranslation } from 'react-i18next';

export default function Pagination({ pagination, onPage }) {
  const { t } = useTranslation();
  if (!pagination) return null;
  return (
    <div className="mt-4 flex flex-col gap-2 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:text-slate-400">
      <span>{t('pagination.summary', pagination)}</span>
      <div className="flex gap-2">
        <button className="btn-secondary" type="button" disabled={pagination.page <= 1} onClick={() => onPage(pagination.page - 1)}>
          {t('actions.previous')}
        </button>
        <button className="btn-secondary" type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => onPage(pagination.page + 1)}>
          {t('actions.next')}
        </button>
      </div>
    </div>
  );
}
