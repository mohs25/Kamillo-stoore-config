import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Plus, Printer, RefreshCw, Save, Search, Send, Trash2, Truck } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import { Field, Input, Select, Textarea } from '../components/Field';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import { useToast } from '../context/ToastContext';
import { customersApi, ordersApi, productsApi, shippingApi } from '../services/erpApi';
import { useAsyncData } from '../hooks/useAsyncData';
import { dateTime, money, priceField } from '../utils/format';
import { getApiErrorMessage } from '../utils/errors';
import { algeriaWilayas } from '../data/algeria.js';

const statuses = ['pending', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled'];
const initialStatuses = ['pending', 'confirmed', 'shipped', 'delivered'];
const pricingOptions = ['retail', 'half_wholesale', 'wholesale'];
const shipmentStatuses = ['pending', 'in_transit', 'delivered', 'failed'];

const emptyOrder = {
  customer_id: '',
  status: 'pending',
  delivery_address: '',
  wilaya: '',
  municipality: '',
  delivery_type: 'home',
  shipping_cost: 0,
  delivery_company: '',
  tracking_number: '',
  shipment_status: 'pending',
  discount: 0,
  notes: '',
  items: []
};

export default function OrdersPage() {
  const { settings } = useOutletContext();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const [query, setQuery] = useState({ page: 1, status: '', search: '' });
  const [productSearch, setProductSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [deliveryCompanies, setDeliveryCompanies] = useState([]);
  const [wilayaSearch, setWilayaSearch] = useState('');
  const [municipalitySearch, setMunicipalitySearch] = useState('');
  const [form, setForm] = useState(emptyOrder);
  const { data, loading, reload } = useAsyncData(() => ordersApi.list({ ...query, status: query.status || undefined, limit: 12 }), [query.page, query.status, query.search]);

  useEffect(() => {
    ordersApi.deliveryCompanies().then((res) => setDeliveryCompanies(Array.isArray(res) ? res : [])).catch(() => {});
  }, []);

  useEffect(() => {
    productsApi.list({ search: productSearch, limit: 25 }).then((result) => setProducts(result.data)).catch(() => {});
  }, [productSearch]);

  useEffect(() => {
    customersApi.list({ search: customerSearch, limit: 25 }).then((result) => setCustomers(result.data)).catch(() => {});
  }, [customerSearch]);

  useEffect(() => {
    if (form.delivery_company && form.wilaya) {
      const company = deliveryCompanies.find((c) => c.name === form.delivery_company);
      if (company) {
        shippingApi.calculate({ delivery_company_id: company.id, wilaya: form.wilaya, delivery_type: form.delivery_type }).then((res) => {
          if (res.price !== null && res.price !== undefined) {
            setForm((prev) => ({ ...prev, shipping_cost: res.price }));
          }
        }).catch(() => {});
      }
    }
  }, [form.delivery_company, form.wilaya, form.delivery_type]);

  const selectedWilaya = algeriaWilayas.find((w) => w.name === form.wilaya);
  const filteredWilayas = wilayaSearch ? algeriaWilayas.filter((w) => w.name.includes(wilayaSearch)) : algeriaWilayas;
  const municipalities = selectedWilaya ? selectedWilaya.municipalities : [];
  const filteredMunicipalities = municipalitySearch ? municipalities.filter((m) => m.includes(municipalitySearch)) : municipalities;

  const totalWeight = useMemo(() => {
    let weight = 0;
    for (const item of form.items) {
      if (item.product?.pack_weight) {
        weight += Number(item.product.pack_weight) * Number(item.quantity);
      } else if (item.product?.piece_weight) {
        weight += Number(item.product.piece_weight) * Number(item.quantity);
      }
    }
    return weight || null;
  }, [form.items]);

  const totals = useMemo(() => {
    const subtotal = form.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_price), 0);
    const discount = Math.min(Number(form.discount || 0), subtotal);
    const shipping = Number(form.shipping_cost || 0);
    return { subtotal, discount, shipping, total: subtotal - discount + shipping };
  }, [form.discount, form.items, form.shipping_cost]);

  const addProduct = (product) => {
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
        ...form,
        customer_id: Number(form.customer_id),
        shipping_cost: Number(form.shipping_cost || 0),
        discount: Number(form.discount || 0),
        items: form.items.map((item) => ({
          product_id: item.product_id,
          quantity: Number(item.quantity),
          pricing_type: item.pricing_type
        }))
      };
      const order = await ordersApi.create(payload);
      showToast(t('messages.orderCreated', { order: order.order_number }));
      setForm(emptyOrder);
      reload();
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.orderFailed'), 'error');
    }
  };

  return (
    <>
      <PageHeader title={t('orders.title')} description={t('orders.description')} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_430px]">
        <form onSubmit={submit} className="surface rounded-lg p-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label={t('orders.customerSearch')}><Input value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)} placeholder={t('orders.customerSearchPlaceholder')} /></Field>
            <Field label={t('orders.customer')}>
              <Select required value={form.customer_id} onChange={(event) => setForm({ ...form, customer_id: event.target.value })}>
                <option value="">{t('orders.selectCustomer')}</option>
                {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.full_name} · {customer.phone1}</option>)}
              </Select>
            </Field>
            <Field label={t('orders.initialStatus')}>
              <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                {initialStatuses.map((status) => <option key={status} value={status}>{t(`status.${status}`)}</option>)}
              </Select>
            </Field>
            <Field label={t('orders.deliveryCompany')}>
              <Select value={form.delivery_company} onChange={(event) => setForm({ ...form, delivery_company: event.target.value })}>
                <option value="">{t('orders.selectDeliveryCompany')}</option>
                {deliveryCompanies.map((dc) => <option key={dc.id} value={dc.name}>{dc.name}</option>)}
              </Select>
            </Field>
            <Field label={t('orders.deliveryType')}>
              <Select value={form.delivery_type} onChange={(event) => setForm({ ...form, delivery_type: event.target.value })}>
                <option value="home">{t('orders.deliveryHome')}</option>
                <option value="office">{t('orders.deliveryOffice')}</option>
              </Select>
            </Field>
            <div className="md:col-span-2">
              <Field label={t('orders.trackingNumber')}>
                <Input value={form.tracking_number || ''} onChange={(event) => setForm({ ...form, tracking_number: event.target.value })} placeholder={t('orders.trackingNumberPlaceholder')} />
              </Field>
            </div>
            <Field label={t('orders.wilaya')}>
              <div>
                <Input value={wilayaSearch} onChange={(e) => setWilayaSearch(e.target.value)} placeholder={t('orders.searchWilaya')} className="mb-1" />
                <Select value={form.wilaya} onChange={(event) => { setForm({ ...form, wilaya: event.target.value, municipality: '' }); setMunicipalitySearch(''); }}>
                  <option value="">{t('orders.selectWilaya')}</option>
                  {filteredWilayas.map((w) => <option key={w.name} value={w.name}>{w.name}</option>)}
                </Select>
              </div>
            </Field>
            <Field label={t('orders.municipality')}>
              <div>
                <Input value={municipalitySearch} onChange={(e) => setMunicipalitySearch(e.target.value)} placeholder={t('orders.searchMunicipality')} className="mb-1" />
                <Select value={form.municipality} onChange={(event) => setForm({ ...form, municipality: event.target.value })} disabled={!form.wilaya}>
                  <option value="">{t('orders.selectMunicipality')}</option>
                  {filteredMunicipalities.map((m) => <option key={m} value={m}>{m}</option>)}
                </Select>
              </div>
            </Field>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-[1fr_220px]">
            <Field label={t('orders.deliveryAddress')}><Textarea value={form.delivery_address} onChange={(event) => setForm({ ...form, delivery_address: event.target.value })} /></Field>
            <div className="grid gap-3">
              <Field label={t('orders.shippingCost')}><Input type="number" min="0" step="0.01" value={form.shipping_cost} onChange={(event) => setForm({ ...form, shipping_cost: event.target.value })} /></Field>
              <Field label={t('orders.discount')}><Input type="number" min="0" step="0.01" value={form.discount} onChange={(event) => setForm({ ...form, discount: event.target.value })} /></Field>
            </div>
          </div>

          <div className="mt-4">
            <Field label={t('orders.productSearch')}><Input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder={t('orders.productSearchPlaceholder')} /></Field>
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
                  <th>{t('orders.headers.product')}</th>
                  <th>{t('orders.headers.price')}</th>
                  <th>{t('orders.headers.quantity')}</th>
                  <th>{t('orders.headers.total')}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {form.items.map((item, index) => (
                  <tr key={`${item.product_id}-${index}`}>
                    <td>{item.name}</td>
                    <td>
                      <Select value={item.pricing_type} onChange={(event) => updateItem(index, { pricing_type: event.target.value })}>
                        {pricingOptions.map((value) => <option key={value} value={value}>{t(`pricing.${value}`)}</option>)}
                      </Select>
                    </td>
                    <td><Input type="number" min="1" max={item.stock_quantity} value={item.quantity} onChange={(event) => updateItem(index, { quantity: event.target.value })} /></td>
                    <td>{money(Number(item.quantity) * Number(item.unit_price), settings.currency)}</td>
                    <td><button className="btn-danger h-9 w-9 p-0" type="button" onClick={() => setForm({ ...form, items: form.items.filter((_, itemIndex) => itemIndex !== index) })} aria-label={t('actions.delete')}><Trash2 size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-[1fr_260px]">
            <Field label={t('orders.notes')}><Textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
            <div className="rounded-lg border border-slate-200 p-4 text-sm dark:border-slate-800">
              <div className="flex justify-between py-1"><span>{t('orders.subtotal')}</span><strong>{money(totals.subtotal, settings.currency)}</strong></div>
              <div className="flex justify-between py-1"><span>{t('orders.shipping')}</span><strong>{money(totals.shipping, settings.currency)}</strong></div>
              {totalWeight !== null && <div className="flex justify-between py-1"><span>{t('orders.totalWeight')}</span><strong>{(totalWeight / 1000).toFixed(3)} kg</strong></div>}
              <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-bold dark:border-slate-800"><span>{t('orders.total')}</span><span>{money(totals.total, settings.currency)}</span></div>
              <button className="btn-primary mt-4 w-full" type="submit" disabled={!form.customer_id || !form.items.length}><Save size={18} /> {t('actions.createOrder')}</button>
            </div>
          </div>
        </form>

        <aside className="surface rounded-lg p-4">
          <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_150px]">
            <div className="flex items-center gap-2">
              <Search size={18} className="text-slate-400" />
              <Input placeholder={t('orders.searchOrders')} value={query.search} onChange={(event) => setQuery({ ...query, search: event.target.value, page: 1 })} />
            </div>
            <Select value={query.status} onChange={(event) => setQuery({ ...query, status: event.target.value, page: 1 })}>
              <option value="">{t('actions.all')}</option>
              {statuses.map((status) => <option key={status} value={status}>{t(`status.${status}`)}</option>)}
            </Select>
          </div>
          {loading ? <Loading /> : data?.data?.length ? (
            <>
              <div className="space-y-3">
                {data.data.map((order) => (
                  <div key={order.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-950 dark:text-white">{order.order_number}</p>
                        <p className="truncate text-sm text-slate-500">{order.customer_name} · {dateTime(order.created_at)}</p>
                        {order.delivery_company && <p className="mt-1 truncate text-sm text-slate-500"><Truck size={14} className="inline shrink-0" /> {order.delivery_company}{order.tracking_number ? ` · ${order.tracking_number}` : ''} · {order.delivery_type === 'office' ? t('orders.deliveryOffice') : t('orders.deliveryHome')}</p>}
                        {order.total_weight && <p className="text-xs text-slate-500">{(order.total_weight / 1000).toFixed(3)} kg</p>}
                        <p className="mt-1 font-bold">{money(order.total, settings.currency)}</p>
                      </div>
                      <div className="flex shrink-0 flex-col gap-1">
                        <Badge value={order.status} />
                        <Badge value={order.shipment_status || 'pending'} />
                      </div>
                    </div>
                    <div className="mt-3 space-y-2">
                      <Select
                        value={order.status}
                        onChange={async (event) => {
                          try {
                            await ordersApi.updateStatus(order.id, event.target.value);
                            showToast(t('messages.orderStatusUpdated'));
                            reload();
                          } catch (error) {
                            showToast(getApiErrorMessage(error, t, 'messages.orderStatusFailed'), 'error');
                          }
                        }}
                      >
                        {statuses.map((status) => <option key={status} value={status}>{t(`status.${status}`)}</option>)}
                      </Select>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <Select
                            value={order.shipment_status || 'pending'}
                            onChange={async (event) => {
                              try {
                                await ordersApi.update(order.id, { shipment_status: event.target.value });
                                showToast(t('messages.shipmentStatusUpdated'));
                                reload();
                              } catch (error) {
                                showToast(getApiErrorMessage(error, t, 'messages.shipmentStatusFailed'), 'error');
                              }
                            }}
                          >
                            {shipmentStatuses.map((status) => <option key={status} value={status}>{t(`status.${status}`)}</option>)}
                          </Select>
                        </div>
                        {order.sent_to_delivery ? (
                          <button
                            className="btn-secondary h-9 w-9 shrink-0 p-0"
                            type="button"
                            title={t('orders.syncStatus')}
                            onClick={async () => {
                              try {
                                await ordersApi.syncDeliveryStatus(order.id);
                                showToast(t('messages.shipmentStatusUpdated'));
                                reload();
                              } catch (error) {
                                showToast(getApiErrorMessage(error, t, 'messages.shipmentStatusFailed'), 'error');
                              }
                            }}
                          >
                            <RefreshCw size={14} />
                          </button>
                        ) : order.delivery_company ? (
                          <button
                            className="btn-primary h-9 w-9 shrink-0 p-0"
                            type="button"
                            title={t('orders.sendToDelivery')}
                            onClick={async () => {
                              try {
                                await ordersApi.sendToDelivery(order.id);
                                showToast(t('messages.sentToDelivery'));
                                reload();
                              } catch (error) {
                                showToast(getApiErrorMessage(error, t, 'messages.sendToDeliveryFailed'), 'error');
                              }
                            }}
                          >
                            <Send size={14} />
                          </button>
                        ) : null}
                      </div>
                      {order.delivery_barcode && (
                        <p className="text-xs text-slate-500 text-center font-mono tracking-wider">
                          {order.delivery_barcode}
                        </p>
                      )}
                      {order.tracking_number && (
                        <div className="flex gap-2">
                          <button
                            className="btn-secondary flex-1 text-xs"
                            type="button"
                            onClick={async () => {
                              try {
                                const label = await ordersApi.getDeliveryLabel(order.id, 'pdf');
                                if (label?.url) window.open(label.url, '_blank');
                              } catch (error) {
                                showToast(getApiErrorMessage(error, t, 'messages.labelFailed'), 'error');
                              }
                            }}
                          >
                            <Printer size={14} /> {t('orders.printLabel')}
                          </button>
                          <a
                            className="btn-secondary flex-1 text-xs"
                            href={`/tracking/${order.tracking_number}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink size={14} /> {t('orders.trackShipment')}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <Pagination pagination={data.pagination} onPage={(page) => setQuery({ ...query, page })} />
            </>
          ) : <EmptyState title={t('empty.noOrdersTitle')} message={t('empty.noOrdersMessage')} />}
        </aside>
      </div>
    </>
  );
}
