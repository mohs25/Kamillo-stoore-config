import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { languages } from '../utils/i18n';

export default function LanguageSwitcher({ compact = false }) {
  const { i18n, t } = useTranslation();

  const changeLanguage = async (language) => {
    await i18n.changeLanguage(language);
    localStorage.setItem('erp_language', language);
  };

  return (
    <label className={compact ? 'flex items-center' : 'flex items-center gap-2'}>
      <span className={compact ? 'sr-only' : 'text-xs font-semibold uppercase tracking-normal text-slate-500 dark:text-slate-400'}>{t('language.label')}</span>
      <div className="relative">
        <Languages className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400 icon-start" size={16} />
        <select
          className="field h-10 min-w-32 input-with-icon"
          value={i18n.language}
          onChange={(event) => changeLanguage(event.target.value)}
          aria-label={t('language.label')}
        >
          {Object.entries(languages).map(([value, language]) => (
            <option key={value} value={value}>{t(language.labelKey)}</option>
          ))}
        </select>
      </div>
    </label>
  );
}
