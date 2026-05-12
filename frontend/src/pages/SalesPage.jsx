import { useEffect, useMemo, useState } from 'react';
import { Plus, Printer, RotateCcw, Save, Search, Trash2 } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import { Field, Input, Select, Textarea } from '../components/Field';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { customersApi, productsApi, salesApi } from '../services/erpApi';
import { useAsyncData } from '../hooks/useAsyncData';
import { dateTime, money, priceField } from '../utils/format';
import { getApiErrorMessage } from '../utils/errors';
import { printInvoice } from '../components/PrintInvoice';

const pricingOptions = ['retail', 'half_wholesale', 'wholesale'];

export default function SalesPage() {
  const { settings } = useOutletContext();
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const { i18n, t } = useTranslation();
  const [saleQuery, setSaleQuery] = useState({ page: 1, search: '' });
  const [productSearch, setProductSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState({ customer_id: '', discount: 0, notes: '', items: [] });
  const { data: sales, loading, reload } = useAsyncData(() => salesApi.list({ ...saleQuery, limit: 12 }), [saleQuery.page, saleQuery.search]);

  useEffect(() => {
    productsApi.list({ search: productSearch, limit: 25 }).then((result) => setProducts(result.data)).catch(() => {});
  }, [productSearch]);

  useEffect(() => {
    customersApi.list({ search: customerSearch, limit: 25 }).then((result) => setCustomers(result.data)).catch(() => {});
  }, [customerSearch]);

  const totals = useMemo(() => {
    const subtotal = form.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_price), 0);
    const discount = Math.min(Number(form.discount || 0), subtotal);
    return { subtotal, discount, total: subtotal - discount };
  }, [form.discount, form.items]);

  const addProduct = (product) => {
    const existing = form.items.find((item) => item.product_id === product.id && item.pricing_type === 'retail');
    if (existing) {
      setForm({
        ...form,
        items: form.items.map((item) => item === existing ? { ...item, quantity: Number(item.quantity) + 1 } : item)
      });
      return;
    }
    setForm({
      ...form,
      items: [...form.items, {
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        stock_quantity: product.stock_quantity,
        pricing_type: 'retail',
        quantity: 1,
        unit_price: product.retail_price,
        product
      }]
    });
  };

  const updateItem = (index, patch) => {
    setForm({
      ...form,
      items: form.items.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        const next = { ...item, ...patch };
        if (patch.pricing_type) next.unit_price = next.product[priceField(patch.pricing_type)];
        return next;
      })
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        customer_id: form.customer_id ? Number(form.customer_id) : null,
        discount: Number(form.discount || 0),
        notes: form.notes,
        items: form.items.map((item) => ({
          product_id: item.product_id,
          quantity: Number(item.quantity),
          pricing_type: item.pricing_type
        }))
      };
      const sale = await salesApi.create(payload);
      showToast(t('messages.saleCreated', { invoice: sale.invoice_number }));
      setForm({ customer_id: '', discount: 0, notes: '', items: [] });
      reload();
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.saleFailed'), 'error');
    }
  };

  const handlePrint = async (id) => {
    try {
      const invoice = await salesApi.invoice(id);
      printInvoice(invoice, settings, i18n.language, i18n.dir());
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.invoiceFailed'), 'error');
    }
  };

  return (
    <>
      <PageHeader title={t('sales.title')} description={t('sales.description')} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
        <section className="grid gap-6">
          <form onSubmit={submit} className="surface rounded-lg p-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <Field label={t('sales.customerSearch')}>
                <Input placeholder={t('sales.customerSearchPlaceholder')} value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)} />
              </Field>
              <Field label={t('sales.customer')}>
                <Select value={form.customer_id} onChange={(event) => setForm({ ...form, customer_id: event.target.value })}>
                  <option value="">{t('sales.walkInCustomer')}</option>
                  {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.full_name} · {customer.phone1}</option>)}
                </Select>
              </Field>
            </div>

            <div className="mt-4">
              <Field label={t('sales.productSearch')}>
                <Input placeholder={t('sales.productSearchPlaceholder')} value={productSearch} onChange={(event) => setProductSearch(event.target.value)} />
              </Field>
              <div className="mt-3 grid gap-2 md:grid-cols-2">
                {products.map((product) => (
                  <button key={product.id} type="button" onClick={() => addProduct(product)} className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-white p-3 text-start text-sm hover:border-teal-600 dark:border-slate-800 dark:bg-slate-950">
                    <span>
                      <span className="block font-semibold text-slate-950 dark:text-white">{product.name}</span>
                      <span className="text-slate-500">{product.sku} · {t('sales.stockLabel', { count: product.stock_quantity })}</span>
                    </span>
                    <Plus size={18} className="text-teal-700" />
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('sales.headers.product')}</th>
                    <th>{t('sales.headers.priceType')}</th>
                    <th>{t('sales.headers.quantity')}</th>
                    <th>{t('sales.headers.unit')}</th>
                    <th>{t('sales.headers.total')}</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {form.items.map((item, index) => (
                    <tr key={`${item.product_id}-${index}`}>
                      <td>
                        <div className="font-semibold text-slate-950 dark:text-white">{item.name}</div>
                        <div className="text-xs text-slate-500">{item.sku} · {t('sales.stockLabel', { count: item.stock_quantity })}</div>
                      </td>
                      <td>
                        <Select value={item.pricing_type} onChange={(event) => updateItem(index, { pricing_type: event.target.value })}>
                          {pricingOptions.map((value) => <option key={value} value={value}>{t(`pricing.${value}`)}</option>)}
                        </Select>
                      </td>
                      <td><Input type="number" min="1" max={item.stock_quantity} value={item.quantity} onChange={(event) => updateItem(index, { quantity: event.target.value })} /></td>
                      <td>{money(item.unit_price, settings.currency)}</td>
                      <td>{money(Number(item.quantity) * Number(item.unit_price), settings.currency)}</td>
                      <td>
                        <button className="btn-danger h-9 w-9 p-0" type="button" onClick={() => setForm({ ...form, items: form.items.filter((_, itemIndex) => itemIndex !== index) })} aria-label={t('actions.delete')}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!form.items.length && <div className="mt-3"><EmptyState title={t('empty.noProductsInSaleTitle')} message={t('empty.noProductsInSaleMessage')} /></div>}

            <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_280px]">
              <Field label={t('sales.notes')}><Textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
              <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex justify-between py-1 text-sm"><span>{t('sales.subtotal')}</span><strong>{money(totals.subtotal, settings.currency)}</strong></div>
                <div className="py-2">
                  <Field label={t('sales.discount')}>
                    <Input type="number" min="0" step="0.01" value={form.discount} onChange={(event) => setForm({ ...form, discount: event.target.value })} />
                  </Field>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-bold dark:border-slate-800">
                  <span>{t('sales.total')}</span>
                  <span>{money(totals.total, settings.currency)}</span>
                </div>
                <button className="btn-primary mt-4 w-full" type="submit" disabled={!form.items.length}><Save size={18} /> {t('actions.completeSale')}</button>
              </div>
            </div>
          </form>
        </section>

        <aside className="surface rounded-lg p-4">
          <div className="mb-3 flex items-center gap-2">
            <Search size={18} className="text-slate-400" />
            <Input placeholder={t('sales.searchInvoices')} value={saleQuery.search} onChange={(event) => setSaleQuery({ ...saleQuery, search: event.target.value, page: 1 })} />
          </div>
          {loading ? <Loading /> : sales?.data?.length ? (
            <>
              <div className="space-y-3">
                {sales.data.map((sale) => (
                  <div key={sale.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-950 dark:text-white">{sale.invoice_number}</p>
                        <p className="text-sm text-slate-500">{sale.customer_name || t('dashboard.walkIn')} · {dateTime(sale.created_at)}</p>
                        <p className="mt-1 font-bold">{money(sale.total, settings.currency)}</p>
                      </div>
                      <Badge value={sale.status} />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button className="btn-secondary" type="button" onClick={() => handlePrint(sale.id)}><Printer size={16} /> {t('actions.print')}</button>
                      {isAdmin && sale.status === 'completed' && (
                        <button
                          className="btn-danger"
                          type="button"
                          onClick={async () => {
                            const reason = window.prompt(t('prompt.returnReason'));
                            if (!reason) return;
                            try {
                              await salesApi.returnSale(sale.id, reason);
                              showToast(t('messages.saleReturned'));
                              reload();
                            } catch (error) {
                              showToast(getApiErrorMessage(error, t, 'messages.saleFailed'), 'error');
                            }
                          }}
                        >
                          <RotateCcw size={16} /> {t('actions.return')}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <Pagination pagination={sales.pagination} onPage={(page) => setSaleQuery({ ...saleQuery, page })} />
            </>
          ) : <EmptyState title={t('empty.noSalesTitle')} message={t('empty.noSalesMessage')} />}
        </aside>
      </div>
    </>
  );
}
