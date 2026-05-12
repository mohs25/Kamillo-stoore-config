import { useEffect, useState } from 'react';
import { Save, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import { Field, Input, Select } from '../components/Field';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { inventoryApi, productsApi } from '../services/erpApi';
import { useAsyncData } from '../hooks/useAsyncData';
import { dateTime } from '../utils/format';
import { getApiErrorMessage } from '../utils/errors';

const movementTypes = ['initial_stock', 'sale', 'sale_return', 'order', 'order_return', 'manual_adjustment', 'correction'];

export default function InventoryPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const [query, setQuery] = useState({ page: 1, type: '' });
  const [products, setProducts] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [adjustment, setAdjustment] = useState({ product_id: '', mode: 'delta', quantity: 0, reason: '' });
  const { data, loading, reload } = useAsyncData(() => inventoryApi.movements({ ...query, type: query.type || undefined, limit: 15 }), [query.page, query.type]);
  const { data: lowStock, reload: reloadLowStock } = useAsyncData(() => inventoryApi.lowStock(), []);

  useEffect(() => {
    productsApi.list({ search: productSearch, limit: 40 }).then((result) => setProducts(result.data)).catch(() => {});
  }, [productSearch]);

  const submit = async (event) => {
    event.preventDefault();
    try {
      await inventoryApi.adjust({
        ...adjustment,
        product_id: Number(adjustment.product_id),
        quantity: Number(adjustment.quantity)
      });
      showToast(t('messages.stockAdjusted'));
      setAdjustment({ product_id: '', mode: 'delta', quantity: 0, reason: '' });
      reload();
      reloadLowStock();
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.adjustmentFailed'), 'error');
    }
  };

  return (
    <>
      <PageHeader title={t('inventory.title')} description={t('inventory.description')} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <Select value={query.type} onChange={(event) => setQuery({ ...query, type: event.target.value, page: 1 })}>
              <option value="">{t('inventory.allTypes')}</option>
              {movementTypes.map((type) => <option key={type} value={type}>{t(`status.${type}`)}</option>)}
            </Select>
          </div>
          {loading ? <Loading /> : data?.data?.length ? (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('inventory.headers.date')}</th>
                      <th>{t('inventory.headers.product')}</th>
                      <th>{t('inventory.headers.type')}</th>
                      <th>{t('inventory.headers.quantity')}</th>
                      <th>{t('inventory.headers.before')}</th>
                      <th>{t('inventory.headers.after')}</th>
                      <th>{t('inventory.headers.user')}</th>
                      <th>{t('inventory.headers.reason')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {data.data.map((movement) => (
                      <tr key={movement.id}>
                        <td>{dateTime(movement.created_at)}</td>
                        <td>
                          <div className="font-semibold text-slate-950 dark:text-white">{movement.product_name}</div>
                          <div className="text-xs text-slate-500">{movement.sku}</div>
                        </td>
                        <td><Badge value={movement.type} /></td>
                        <td className={movement.quantity < 0 ? 'font-bold text-rose-600' : 'font-bold text-teal-700'}>{movement.quantity}</td>
                        <td>{movement.before_quantity}</td>
                        <td>{movement.after_quantity}</td>
                        <td>{movement.user_name || '-'}</td>
                        <td>{movement.reason || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={data.pagination} onPage={(page) => setQuery({ ...query, page })} />
            </>
          ) : <EmptyState title={t('empty.noInventoryTitle')} message={t('empty.noInventoryMessage')} />}
        </section>

        <aside className="grid gap-4">
          <div className="surface rounded-lg p-4">
            <h2 className="mb-3 text-base font-bold text-slate-950 dark:text-white">{t('inventory.lowStock')}</h2>
            {lowStock?.length ? (
              <div className="space-y-2">
                {lowStock.map((product) => (
                  <div key={product.id} className="flex justify-between gap-3 rounded-md bg-rose-50 p-3 text-sm text-rose-900 dark:bg-rose-950 dark:text-rose-100">
                    <span>{product.name}</span>
                    <strong>{product.stock_quantity} / {product.min_stock_alert}</strong>
                  </div>
                ))}
              </div>
            ) : <EmptyState title={t('empty.noLowStockTitle')} message={t('empty.noLowStockMessage')} />}
          </div>

          {isAdmin && (
            <form onSubmit={submit} className="surface rounded-lg p-4">
              <h2 className="mb-4 text-base font-bold text-slate-950 dark:text-white">{t('inventory.manualAdjustment')}</h2>
              <div className="grid gap-3">
                <Field label={t('inventory.searchProduct')}>
                  <div className="relative">
                    <Search className="absolute top-1/2 -translate-y-1/2 text-slate-400 icon-start" size={18} />
                    <Input className="input-with-icon" value={productSearch} onChange={(event) => setProductSearch(event.target.value)} />
                  </div>
                </Field>
                <Field label={t('inventory.product')}>
                  <Select required value={adjustment.product_id} onChange={(event) => setAdjustment({ ...adjustment, product_id: event.target.value })}>
                    <option value="">{t('inventory.selectProduct')}</option>
                    {products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.sku} · {product.stock_quantity}</option>)}
                  </Select>
                </Field>
                <Field label={t('inventory.mode')}>
                  <Select value={adjustment.mode} onChange={(event) => setAdjustment({ ...adjustment, mode: event.target.value })}>
                    <option value="delta">{t('inventory.modeDelta')}</option>
                    <option value="set">{t('inventory.modeSet')}</option>
                  </Select>
                </Field>
                <Field label={t('inventory.quantity')}>
                  <Input type="number" required value={adjustment.quantity} onChange={(event) => setAdjustment({ ...adjustment, quantity: event.target.value })} />
                </Field>
                <Field label={t('inventory.reason')}>
                  <Input required value={adjustment.reason} onChange={(event) => setAdjustment({ ...adjustment, reason: event.target.value })} />
                </Field>
                <button className="btn-primary" type="submit"><Save size={18} /> {t('actions.saveAdjustment')}</button>
              </div>
            </form>
          )}
        </aside>
      </div>
    </>
  );
}
