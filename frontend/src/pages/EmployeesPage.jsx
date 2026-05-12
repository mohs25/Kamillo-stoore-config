import { useState } from 'react';
import { Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import { Field, Input, Select } from '../components/Field';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import { useToast } from '../context/ToastContext';
import { employeesApi } from '../services/erpApi';
import { useAsyncData } from '../hooks/useAsyncData';
import { dateTime } from '../utils/format';
import { getApiErrorMessage } from '../utils/errors';

const emptyEmployee = {
  full_name: '',
  username: '',
  password: '',
  role: 'employee',
  status: 'active'
};

export default function EmployeesPage() {
  const { showToast } = useToast();
  const { t } = useTranslation();
  const [query, setQuery] = useState({ page: 1 });
  const [form, setForm] = useState(emptyEmployee);
  const [editingId, setEditingId] = useState(null);
  const { data, loading, reload } = useAsyncData(() => employeesApi.list({ ...query, limit: 15 }), [query.page]);

  const submit = async (event) => {
    event.preventDefault();
    try {
      if (editingId) {
        const { password, ...payload } = form;
        await employeesApi.update(editingId, payload);
      } else {
        await employeesApi.create(form);
      }
      showToast(t(editingId ? 'messages.employeeUpdated' : 'messages.employeeCreated'));
      setEditingId(null);
      setForm(emptyEmployee);
      reload();
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.employeeSaveFailed'), 'error');
    }
  };

  return (
    <>
      <PageHeader title={t('employees.title')} description={t('employees.description')} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section>
          {loading ? <Loading /> : data?.data?.length ? (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('employees.headers.name')}</th>
                      <th>{t('employees.headers.username')}</th>
                      <th>{t('employees.headers.role')}</th>
                      <th>{t('employees.headers.status')}</th>
                      <th>{t('employees.headers.created')}</th>
                      <th>{t('employees.headers.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {data.data.map((employee) => (
                      <tr key={employee.id}>
                        <td className="font-semibold text-slate-950 dark:text-white">{employee.full_name}</td>
                        <td>{employee.username}</td>
                        <td>{t(`roles.${employee.role}`)}</td>
                        <td><Badge value={employee.status} /></td>
                        <td>{dateTime(employee.created_at)}</td>
                        <td>
                          <div className="flex flex-wrap gap-2">
                            <button className="btn-secondary" type="button" onClick={() => { setEditingId(employee.id); setForm({ ...emptyEmployee, ...employee, password: '' }); }}>{t('actions.edit')}</button>
                            <button
                              className="btn-secondary"
                              type="button"
                              onClick={async () => {
                                const password = window.prompt(t('prompt.newPassword'));
                                if (!password) return;
                                await employeesApi.resetPassword(employee.id, password);
                                showToast(t('messages.passwordReset'));
                              }}
                            >
                              {t('actions.resetPassword')}
                            </button>
                            {employee.status === 'active' && <button className="btn-danger" type="button" onClick={async () => { await employeesApi.disable(employee.id); showToast(t('messages.employeeDisabled')); reload(); }}>{t('actions.disable')}</button>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={data.pagination} onPage={(page) => setQuery({ ...query, page })} />
            </>
          ) : <EmptyState title={t('empty.noEmployeesTitle')} message={t('empty.noEmployeesMessage')} />}
        </section>

        <form onSubmit={submit} className="surface rounded-lg p-4">
          <h2 className="mb-4 text-base font-bold text-slate-950 dark:text-white">{editingId ? t('employees.edit') : t('employees.new')}</h2>
          <div className="grid gap-3">
            <Field label={t('employees.fullName')}><Input required value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} /></Field>
            <Field label={t('employees.username')}><Input required value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} /></Field>
            {!editingId && <Field label={t('employees.password')}><Input type="password" required minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></Field>}
            <Field label={t('employees.role')}>
              <Select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                <option value="employee">{t('roles.employee')}</option>
                <option value="admin">{t('roles.admin')}</option>
              </Select>
            </Field>
            <Field label={t('employees.status')}>
              <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="active">{t('status.active')}</option>
                <option value="disabled">{t('status.disabled')}</option>
              </Select>
            </Field>
            <div className="flex gap-2">
              <button className="btn-primary flex-1" type="submit"><Save size={18} /> {t('actions.save')}</button>
              {editingId && <button className="btn-secondary" type="button" onClick={() => { setEditingId(null); setForm(emptyEmployee); }}>{t('actions.cancel')}</button>}
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
