import { AlertTriangle, Banknote, CalendarDays, PackageSearch, ShoppingBag, Truck, Users } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import { dashboardApi } from '../services/erpApi';
import { useAsyncData } from '../hooks/useAsyncData';
import { dateTime, money } from '../utils/format';

export default function DashboardPage() {
  const { settings } = useOutletContext();
  const { t } = useTranslation();
  const { data, loading } = useAsyncData(() => dashboardApi.get(), []);

  if (loading) return <Loading label={t('loading.dashboard')} />;
  const stats = data?.stats || {};

  return (
    <>
      <PageHeader title={t('dashboard.title')} description={t('dashboard.description')} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('dashboard.stats.totalSales')} value={money(stats.totalSales, settings.currency)} icon={Banknote} />
        <StatCard label={t('dashboard.stats.today')} value={money(stats.dailySales, settings.currency)} icon={CalendarDays} accent="bg-cyan-50 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-200" />
        <StatCard label={t('dashboard.stats.thisMonth')} value={money(stats.monthlySales, settings.currency)} icon={ShoppingBag} accent="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200" />
        <StatCard label={t('dashboard.stats.customers')} value={stats.totalCustomers || 0} icon={Users} accent="bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-200" />
        <StatCard label={t('dashboard.stats.orders')} value={stats.totalOrders || 0} icon={Truck} />
        <StatCard label={t('dashboard.stats.pendingOrders')} value={stats.pendingOrders || 0} icon={Truck} accent="bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-200" />
        <StatCard label={t('dashboard.stats.delivered')} value={stats.deliveredOrders || 0} icon={PackageSearch} accent="bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200" />
        <StatCard label={t('dashboard.stats.lowStock')} value={stats.lowStockProducts || 0} icon={AlertTriangle} accent="bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-200" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(360px,0.8fr)]">
        <section className="surface rounded-lg p-4">
          <h2 className="mb-4 text-base font-bold text-slate-950 dark:text-white">{t('dashboard.salesTrend')}</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.salesTrend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => money(value, settings.currency)} />
                <Area type="monotone" dataKey="total" stroke="#0f766e" fill="#99f6e4" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface rounded-lg p-4">
          <h2 className="mb-4 text-base font-bold text-slate-950 dark:text-white">{t('dashboard.lowStockAlerts')}</h2>
          {data?.lowStockAlerts?.length ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.lowStockAlerts.map((product) => (
                <div key={product.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{product.name}</p>
                    <p className="text-slate-500">{product.sku}</p>
                  </div>
                  <span className="font-bold text-rose-600">{product.stock_quantity}</span>
                </div>
              ))}
            </div>
          ) : <EmptyState title={t('empty.healthyStockTitle')} message={t('empty.healthyStockMessage')} />}
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="surface rounded-lg p-4">
          <h2 className="mb-3 text-base font-bold text-slate-950 dark:text-white">{t('dashboard.latestSales')}</h2>
          <div className="space-y-3">
            {(data?.latestSales || []).map((sale) => (
              <div key={sale.id} className="flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{sale.invoice_number}</p>
                  <p className="text-slate-500">{sale.customer_name || t('dashboard.walkIn')} · {dateTime(sale.created_at)}</p>
                </div>
                <Badge value={sale.status} />
              </div>
            ))}
          </div>
        </section>

        <section className="surface rounded-lg p-4">
          <h2 className="mb-3 text-base font-bold text-slate-950 dark:text-white">{t('dashboard.latestOrders')}</h2>
          <div className="space-y-3">
            {(data?.latestOrders || []).map((order) => (
              <div key={order.id} className="flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{order.order_number}</p>
                  <p className="text-slate-500">{order.customer_name} · {dateTime(order.created_at)}</p>
                </div>
                <Badge value={order.status} />
              </div>
            ))}
          </div>
        </section>

        <section className="surface rounded-lg p-4">
          <h2 className="mb-3 text-base font-bold text-slate-950 dark:text-white">{t('dashboard.topProducts')}</h2>
          <div className="space-y-3">
            {(data?.topProducts || []).map((product) => (
              <div key={product.product_id} className="flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{product.name}</p>
                  <p className="text-slate-500">{t('dashboard.sold', { count: product.quantity_sold })}</p>
                </div>
                <span className="font-semibold text-slate-800 dark:text-slate-100">{money(product.revenue, settings.currency)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
