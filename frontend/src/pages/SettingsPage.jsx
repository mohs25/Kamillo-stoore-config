import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Field, Input, Select } from '../components/Field';
import LanguageSwitcher from '../components/LanguageSwitcher';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import { useToast } from '../context/ToastContext';
import { settingsApi } from '../services/erpApi';
import { getApiErrorMessage } from '../utils/errors';

const defaults = {
  company_name: '',
  company_logo: '',
  theme_mode: 'light',
  default_language: 'en',
  currency: 'DZD',
  backup_enabled: 'false',
  print_phone: '',
  print_paper_size: 'a4',
  print_header: '',
  print_footer: '',
  print_show_logo: 'true',
  print_show_phone: 'true',
  print_show_notes: 'true',
};

export default function SettingsPage() {
  const { showToast } = useToast();
  const { t } = useTranslation();
  const [settings, setSettings] = useState(defaults);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    settingsApi.get()
      .then((result) => setSettings({ ...defaults, ...result }))
      .catch((error) => showToast(getApiErrorMessage(error, t, 'messages.settingsLoadFailed'), 'error'))
      .finally(() => setLoading(false));
  }, [showToast, t]);

  const submit = async (event) => {
    event.preventDefault();
    try {
      const saved = await settingsApi.update(settings);
      setSettings({ ...defaults, ...saved });
      showToast(t('messages.settingsSaved'));
      document.documentElement.classList.toggle('dark', saved.theme_mode === 'dark');
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.settingsSaveFailed'), 'error');
    }
  };

  if (loading) return <Loading label={t('loading.settings')} />;

  return (
    <>
      <PageHeader title={t('settings.title')} description={t('settings.description')} />
      <form onSubmit={submit} className="surface max-w-3xl rounded-lg p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('settings.companyName')}>
            <Input value={settings.company_name} onChange={(event) => setSettings({ ...settings, company_name: event.target.value })} />
          </Field>
          <Field label={t('settings.companyLogo')}>
            <Input value={settings.company_logo} onChange={(event) => setSettings({ ...settings, company_logo: event.target.value })} />
          </Field>
          <Field label={t('theme.label')}>
            <Select value={settings.theme_mode} onChange={(event) => setSettings({ ...settings, theme_mode: event.target.value })}>
              <option value="light">{t('theme.light')}</option>
              <option value="dark">{t('theme.dark')}</option>
            </Select>
          </Field>
          <Field label={t('settings.defaultLanguage')}>
            <Select value={settings.default_language} onChange={(event) => setSettings({ ...settings, default_language: event.target.value })}>
              <option value="en">{t('language.english')}</option>
              <option value="ar">{t('language.arabic')}</option>
            </Select>
          </Field>
          <Field label={t('settings.currency')}>
            <Input value={settings.currency} onChange={(event) => setSettings({ ...settings, currency: event.target.value.toUpperCase() })} />
          </Field>
          <Field label={t('settings.backupFlag')}>
            <Select value={settings.backup_enabled} onChange={(event) => setSettings({ ...settings, backup_enabled: event.target.value })}>
              <option value="false">{t('settings.backupDisabled')}</option>
              <option value="true">{t('settings.backupEnabled')}</option>
            </Select>
          </Field>
          <Field label={t('settings.printPhone')} className="sm:col-span-2">
            <Input value={settings.print_phone || ''} onChange={(e) => setSettings({ ...settings, print_phone: e.target.value })} placeholder="05XX XX XX XX" />
          </Field>
          <Field label={t('settings.printPaperSize')} className="sm:col-span-2">
            <Select value={settings.print_paper_size || 'a4'} onChange={(e) => setSettings({ ...settings, print_paper_size: e.target.value })}>
              <option value="a4">A4</option>
              <option value="80mm">80mm (حراري)</option>
            </Select>
          </Field>
          <Field label={t('settings.printHeader')} className="sm:col-span-2">
            <Input value={settings.print_header || ''} onChange={(e) => setSettings({ ...settings, print_header: e.target.value })} placeholder={t('settings.printHeaderPlaceholder')} />
          </Field>
          <Field label={t('settings.printFooter')} className="sm:col-span-2">
            <Input value={settings.print_footer || ''} onChange={(e) => setSettings({ ...settings, print_footer: e.target.value })} placeholder={t('settings.printFooterPlaceholder')} />
          </Field>
          <Field label={t('settings.printOptions')} className="sm:col-span-2">
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={settings.print_show_logo !== 'false'} onChange={(e) => setSettings({ ...settings, print_show_logo: String(e.target.checked) })} />
                {t('settings.printShowLogo')}
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={settings.print_show_phone !== 'false'} onChange={(e) => setSettings({ ...settings, print_show_phone: String(e.target.checked) })} />
                {t('settings.printShowPhone')}
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={settings.print_show_notes !== 'false'} onChange={(e) => setSettings({ ...settings, print_show_notes: String(e.target.checked) })} />
                {t('settings.printShowNotes')}
              </label>
            </div>
          </Field>
          <div className="grid gap-1.5">
            <span className="label">{t('settings.activeLanguage')}</span>
            <LanguageSwitcher compact />
          </div>
        </div>
        <button className="btn-primary mt-5" type="submit"><Save size={18} /> {t('actions.saveSettings')}</button>
      </form>
    </>
  );
}
