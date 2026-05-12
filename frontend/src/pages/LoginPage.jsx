import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LockKeyhole, ReceiptText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Field, Input } from '../components/Field';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { getApiErrorMessage } from '../utils/errors';

export default function LoginPage() {
  const { user, login } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: 'erp_admin', password: 'Erp@2024Admin!' });
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      await login(form);
      showToast(t('messages.signedIn'));
      navigate('/');
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.loginFailed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4 dark:bg-slate-950">
      <form onSubmit={submit} className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-teal-700 text-white">
            <ReceiptText size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-950 dark:text-white">{t('auth.title')}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t('auth.subtitle')}</p>
          </div>
        </div>
        <div className="mb-4 flex justify-end">
          <LanguageSwitcher />
        </div>
        <div className="grid gap-4">
          <Field label={t('auth.username')}>
            <Input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} autoComplete="username" />
          </Field>
          <Field label={t('auth.password')}>
            <Input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete="current-password" />
          </Field>
          <button className="btn-primary w-full" type="submit" disabled={loading}>
            <LockKeyhole size={18} />
            {loading ? t('auth.signingIn') : t('actions.signIn')}
          </button>
        </div>
      </form>
    </main>
  );
}
