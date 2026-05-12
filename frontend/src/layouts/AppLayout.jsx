import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Archive,
  BarChart3,
  Boxes,
  ClipboardList,
  Gauge,
  Menu,
  Moon,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Sun,
  Truck,
  Users,
  X
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { settingsApi } from '../services/erpApi';
import { languageDirection } from '../utils/i18n';
import LanguageSwitcher from '../components/LanguageSwitcher';

const baseNav = [
  { to: '/', labelKey: 'nav.dashboard', icon: Gauge },
  { to: '/products', labelKey: 'nav.products', icon: Package },
  { to: '/customers', labelKey: 'nav.customers', icon: Users },
  { to: '/sales', labelKey: 'nav.sales', icon: ShoppingCart },
  { to: '/orders', labelKey: 'nav.orders', icon: Truck },
  { to: '/inventory', labelKey: 'nav.inventory', icon: Boxes }
];

const adminNav = [
  { to: '/employees', labelKey: 'nav.employees', icon: ClipboardList },
  { to: '/reports', labelKey: 'nav.reports', icon: BarChart3 },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
  { to: '/backups', labelKey: 'nav.backups', icon: Archive }
];

export default function AppLayout() {
  const { user, logout, isAdmin } = useAuth();
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('erp_theme') || 'light');
  const [settings, setSettings] = useState({ company_name: '', default_language: 'en', currency: 'DZD' });

  const navItems = useMemo(() => (isAdmin ? [...baseNav, ...adminNav] : baseNav), [isAdmin]);

  useEffect(() => {
    settingsApi.get().then((result) => {
      setSettings(result);
      if (result.theme_mode && result.theme_mode !== 'system') setTheme(result.theme_mode);
      if (!localStorage.getItem('erp_language') && result.default_language) {
        i18n.changeLanguage(result.default_language);
      }
    }).catch(() => {});
  }, [i18n]);

  useEffect(() => {
    document.title = settings.company_name || t('app.name');
    if (theme !== (localStorage.getItem('erp_theme') || 'light')) {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      localStorage.setItem('erp_theme', theme);
    }
  }, [theme, settings.company_name, t]);

  const sidebar = (
    <aside className="app-sidebar flex h-full w-72 flex-col border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-700 text-white">
            <ReceiptText size={20} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-950 dark:text-white">{settings.company_name || t('app.name')}</p>
            <p className="text-xs text-slate-500">{t('app.tagline')}</p>
          </div>
        </div>
        <button className="btn-secondary h-9 w-9 p-0 lg:hidden" type="button" onClick={() => setOpen(false)} aria-label={t('actions.close')}>
          <X size={18} />
        </button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold transition ${
                isActive
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            <span>{t(labelKey)}</span>
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800">
        <p className="font-semibold text-slate-700 dark:text-slate-200">{user?.full_name}</p>
        <p>{t(`roles.${user?.role}`, { defaultValue: user?.role })}</p>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="desktop-sidebar">{sidebar}</div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-slate-950/40" type="button" onClick={() => setOpen(false)} aria-label={t('actions.close')} />
          <div className="mobile-drawer">{sidebar}</div>
        </div>
      )}
      <div className="content-shell">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
          <button className="btn-secondary h-10 w-10 p-0 lg:hidden" type="button" onClick={() => setOpen(true)} aria-label={t('nav.dashboard')}>
            <Menu size={18} />
          </button>
          <div className="hidden text-sm text-slate-500 md:block">{t('app.statusLine')}</div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <button className="btn-secondary h-10 w-10 p-0" type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={t('theme.label')}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="btn-secondary"
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              {t('actions.logout')}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet context={{ settings }} />
        </main>
      </div>
    </div>
  );
}
