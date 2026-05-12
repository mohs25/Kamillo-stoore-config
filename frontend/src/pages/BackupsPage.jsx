import { useState } from 'react';
import { Archive, DatabaseBackup, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import { useToast } from '../context/ToastContext';
import { backupsApi } from '../services/erpApi';
import { useAsyncData } from '../hooks/useAsyncData';
import { dateTime } from '../utils/format';
import { getApiErrorMessage } from '../utils/errors';

const sizeLabel = (bytes, t) => {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / (1024 ** index)).toFixed(index ? 1 : 0)} ${t(`backups.units.${units[index]}`)}`;
};

export default function BackupsPage() {
  const { showToast } = useToast();
  const { t } = useTranslation();
  const [creating, setCreating] = useState(false);
  const { data, loading, reload } = useAsyncData(() => backupsApi.list(), []);

  const createBackup = async () => {
    setCreating(true);
    try {
      await backupsApi.create();
      showToast(t('messages.backupCreated'));
      reload();
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.backupFailed'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const restore = async (filename) => {
    if (!window.confirm(t('confirm.restoreBackup'))) return;
    try {
      const result = await backupsApi.restore(filename);
      showToast(result.message ? t('messages.restoreRequested') : t('messages.restoreRequested'));
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.restoreFailed'), 'error');
    }
  };

  return (
    <>
      <PageHeader
        title={t('backups.title')}
        description={t('backups.description')}
        action={<button className="btn-primary" type="button" onClick={createBackup} disabled={creating}><DatabaseBackup size={18} /> {creating ? t('backups.creating') : t('actions.createBackup')}</button>}
      />
      {loading ? <Loading label={t('loading.backups')} /> : data?.length ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('backups.headers.backup')}</th>
                <th>{t('backups.headers.size')}</th>
                <th>{t('backups.headers.created')}</th>
                <th>{t('backups.headers.modified')}</th>
                <th>{t('backups.headers.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.map((backup) => (
                <tr key={backup.filename}>
                  <td>
                    <div className="flex items-center gap-2 font-semibold text-slate-950 dark:text-white">
                      <Archive size={16} />
                      {backup.filename}
                    </div>
                  </td>
                  <td>{sizeLabel(backup.size, t)}</td>
                  <td>{dateTime(backup.created_at)}</td>
                  <td>{dateTime(backup.modified_at)}</td>
                  <td>
                    <button className="btn-secondary" type="button" onClick={() => restore(backup.filename)}><RotateCcw size={16} /> {t('actions.restoreRequest')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyState title={t('empty.noBackupsTitle')} message={t('empty.noBackupsMessage')} />}
    </>
  );
}
