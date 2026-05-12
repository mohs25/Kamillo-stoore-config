import { useState } from 'react';
import { Download, FileJson, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import EmptyState from '../components/EmptyState';
import { Field, Input, Select } from '../components/Field';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import api from '../services/api';
import { reportsApi } from '../services/erpApi';
import { useAsyncData } from '../hooks/useAsyncData';

const reportTypes = [
  'daily_sales',
  'monthly_sales',
  'top_products',
  'employee_performance',
  'inventory',
  'returned_sales',
  'revenue'
];

export default function ReportsPage() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState({ type: 'daily_sales', start_date: '', end_date: '' });
  const { data, loading, reload } = useAsyncData(() => reportsApi.get(filters.type, {
    start_date: filters.start_date || undefined,
    end_date: filters.end_date || undefined
  }), [filters.type, filters.start_date, filters.end_date]);

  const rows = data?.data || [];
  const columns = rows.length ? Object.keys(rows[0]) : [];

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filters.type}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = async () => {
    const response = await api.get(`/reports/${filters.type}`, {
      params: {
        start_date: filters.start_date || undefined,
        end_date: filters.end_date || undefined,
        format: 'csv'
      },
      responseType: 'blob'
    });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filters.type}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        title={t('reports.title')}
        description={t('reports.description')}
        action={(
          <>
            <button className="btn-secondary" type="button" onClick={exportJson} disabled={!rows.length}><FileJson size={18} /> {t('actions.exportJson')}</button>
            <button className="btn-secondary" type="button" onClick={exportCsv} disabled={!rows.length}><Download size={18} /> {t('actions.exportCsv')}</button>
          </>
        )}
      />
      <div className="surface mb-5 rounded-lg p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_180px_180px_auto] md:items-end">
          <Field label={t('reports.report')}>
            <Select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>
              {reportTypes.map((value) => <option key={value} value={value}>{t(`reports.types.${value}`)}</option>)}
            </Select>
          </Field>
          <Field label={t('reports.startDate')}><Input type="date" value={filters.start_date} onChange={(event) => setFilters({ ...filters, start_date: event.target.value })} /></Field>
          <Field label={t('reports.endDate')}><Input type="date" value={filters.end_date} onChange={(event) => setFilters({ ...filters, end_date: event.target.value })} /></Field>
          <button className="btn-primary" type="button" onClick={reload}><RefreshCw size={18} /> {t('actions.run')}</button>
        </div>
      </div>
      {loading ? <Loading label={t('loading.report')} /> : rows.length ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>{columns.map((column) => <th key={column}>{t(`reportColumns.${column}`, { defaultValue: column.replaceAll('_', ' ') })}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((row, index) => (
                <tr key={index}>
                  {columns.map((column) => <td key={column}>{String(row[column] ?? '-')}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyState title={t('empty.noReportsTitle')} message={t('empty.noReportsMessage')} />}
    </>
  );
}
