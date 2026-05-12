import { useEffect, useState } from 'react';
import { Save, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import EmptyState from '../components/EmptyState';
import { Field, Input, Select, Textarea } from '../components/Field';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { customersApi } from '../services/erpApi';
import { useAsyncData } from '../hooks/useAsyncData';
import { getApiErrorMessage } from '../utils/errors';
import { algeriaWilayas } from '../data/algeria';

const emptyCustomer = {
  full_name: '',
  phone1: '',
  phone2: '',
  wilaya: '',
  municipality: '',
  address: '',
  notes: ''
};

export default function CustomersPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const [query, setQuery] = useState({ page: 1, search: '' });
  const [form, setForm] = useState(emptyCustomer);
  const [editingId, setEditingId] = useState(null);
  const [history, setHistory] = useState(null);
  const [wilayaSearch, setWilayaSearch] = useState('');
  const [municipalitySearch, setMunicipalitySearch] = useState('');
  const { data, loading, reload } = useAsyncData(() => customersApi.list({ ...query, limit: 15 }), [query.page, query.search]);

  useEffect(() => {
    setQuery((current) => ({ ...current, page: 1 }));
  }, [query.search]);

  const selectedWilaya = algeriaWilayas.find((w) => w.name === form.wilaya);

  const submit = async (event) => {
    event.preventDefault();
    try {
      if (editingId) await customersApi.update(editingId, form);
      else await customersApi.create(form);
      showToast(t(editingId ? 'messages.customerUpdated' : 'messages.customerCreated'));
      setForm(emptyCustomer);
      setEditingId(null);
      reload();
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.customerSaveFailed'), 'error');
    }
  };

  const openHistory = async (id) => {
    try {
      setHistory(await customersApi.history(id));
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.historyFailed'), 'error');
    }
  };

  return (
    <>
      <PageHeader title={t('customers.title')} description={t('customers.description')} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section>
          <div className="relative mb-4">
            <Search className="absolute top-1/2 -translate-y-1/2 text-slate-400 icon-start" size={18} />
            <Input className="field input-with-icon" placeholder={t('customers.search')} value={query.search} onChange={(event) => setQuery({ ...query, search: event.target.value })} />
          </div>
          {loading ? <Loading /> : data?.data?.length ? (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('customers.headers.name')}</th>
                      <th>{t('customers.headers.phone')}</th>
                      <th>{t('customers.headers.wilaya')}</th>
                      <th>{t('customers.headers.municipality')}</th>
                      <th>{t('customers.headers.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {data.data.map((customer) => (
                      <tr key={customer.id}>
                        <td className="font-semibold text-slate-950 dark:text-white">{customer.full_name}</td>
                        <td>{customer.phone1}</td>
                        <td>{customer.wilaya || '-'}</td>
                        <td>{customer.municipality || '-'}</td>
                        <td>
                          <div className="flex flex-wrap gap-2">
                            <button className="btn-secondary" type="button" onClick={() => openHistory(customer.id)}>{t('actions.history')}</button>
                            <button className="btn-secondary" type="button" onClick={() => { setEditingId(customer.id); setForm({ ...emptyCustomer, ...customer }); }}>{t('actions.edit')}</button>
                            {isAdmin && (
                              <button
                                className="btn-danger"
                                type="button"
                                onClick={async () => {
                                  if (!window.confirm(t('confirm.deleteCustomer'))) return;
                                  await customersApi.remove(customer.id);
                                  showToast(t('messages.customerDeleted'));
                                  reload();
                                }}
                              >
                                {t('actions.delete')}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={data.pagination} onPage={(page) => setQuery({ ...query, page })} />
            </>
          ) : <EmptyState />}
        </section>

        <aside className="grid gap-4">
          <form onSubmit={submit} className="surface rounded-lg p-4">
            <h2 className="mb-4 text-base font-bold text-slate-950 dark:text-white">{editingId ? t('customers.edit') : t('customers.new')}</h2>
            <div className="grid gap-3">
              <Field label={t('customers.fullName')}><Input required value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} /></Field>
              <Field label={t('customers.phone1')}><Input required value={form.phone1} onChange={(event) => setForm({ ...form, phone1: event.target.value })} /></Field>
              <Field label={t('customers.phone2')}><Input value={form.phone2 || ''} onChange={(event) => setForm({ ...form, phone2: event.target.value })} /></Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t('customers.wilaya')}>
                  <div className="relative">
                    <Search className="absolute top-1/2 -translate-y-1/2 text-slate-400 icon-start" size={14} />
                    <Input
                      className="field input-with-icon mb-1"
                      placeholder={t('customers.searchWilaya')}
                      value={wilayaSearch}
                      onChange={(e) => setWilayaSearch(e.target.value)}
                    />
                  </div>
                  <Select value={form.wilaya || ''} onChange={(e) => { setForm({ ...form, wilaya: e.target.value, municipality: '' }); setWilayaSearch(''); }}>
                    <option value="">{t('customers.selectWilaya')}</option>
                    {algeriaWilayas
                      .filter((w) => w.name.includes(wilayaSearch))
                      .map((w) => <option key={w.id} value={w.name}>{w.name}</option>)}
                  </Select>
                </Field>
                <Field label={t('customers.municipality')}>
                  <div className="relative">
                    <Search className="absolute top-1/2 -translate-y-1/2 text-slate-400 icon-start" size={14} />
                    <Input
                      className="field input-with-icon mb-1"
                      placeholder={t('customers.searchMunicipality')}
                      value={municipalitySearch}
                      onChange={(e) => setMunicipalitySearch(e.target.value)}
                    />
                  </div>
                  <Select value={form.municipality || ''} onChange={(e) => { setForm({ ...form, municipality: e.target.value }); setMunicipalitySearch(''); }}>
                    <option value="">{t('customers.selectMunicipality')}</option>
                    {selectedWilaya?.municipalities
                      ?.filter((m) => m.includes(municipalitySearch))
                      .map((m) => <option key={m} value={m}>{m}</option>)}
                  </Select>
                </Field>
              </div>
              <Field label={t('customers.address')}><Textarea value={form.address || ''} onChange={(event) => setForm({ ...form, address: event.target.value })} /></Field>
              <Field label={t('customers.notes')}><Textarea value={form.notes || ''} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
              <div className="flex gap-2">
                <button className="btn-primary flex-1" type="submit"><Save size={18} /> {t('actions.save')}</button>
                {editingId && <button className="btn-secondary" type="button" onClick={() => { setEditingId(null); setForm(emptyCustomer); }}>{t('actions.cancel')}</button>}
              </div>
            </div>
          </form>
          {history && (
            <div className="surface rounded-lg p-4">
              <h2 className="text-base font-bold text-slate-950 dark:text-white">{history.customer.full_name}</h2>
              <p className="mb-3 text-sm text-slate-500">{t('customers.salesCount', { count: history.sales.length })} · {t('customers.ordersCount', { count: history.orders.length })}</p>
              <div className="max-h-72 space-y-2 overflow-auto text-sm">
                {[...history.sales.map((sale) => ({ type: 'Sale', ref: sale.invoice_number, total: sale.total, status: sale.status })), ...history.orders.map((order) => ({ type: 'Order', ref: order.order_number, total: order.total, status: order.status }))].map((row) => (
                  <div key={`${row.type}-${row.ref}`} className="flex justify-between gap-3 rounded-md bg-slate-50 p-2 dark:bg-slate-950">
                    <span>{t(`status.${row.type.toLowerCase()}`, { defaultValue: row.type })} {row.ref}</span>
                    <span className="font-semibold">{t(`status.${row.status}`, { defaultValue: row.status })}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
