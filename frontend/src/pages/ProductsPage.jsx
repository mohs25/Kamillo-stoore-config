import { useEffect, useState } from 'react';
import { Plus, Save, Search, Upload, X } from 'lucide-react';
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
import { productsApi } from '../services/erpApi';
import { useAsyncData } from '../hooks/useAsyncData';
import { money } from '../utils/format';
import { getApiErrorMessage } from '../utils/errors';

const emptyProduct = {
  name: '',
  sku: '',
  barcode: '',
  category: '',
  description: '',
  stock_quantity: 0,
  min_stock_alert: 0,
  infinite_stock: false,
  retail_price: 0,
  half_wholesale_price: 0,
  wholesale_price: 0,
  status: 'active',
  pieces_per_pack: '',
  piece_weight: '',
  pack_weight: '',
  box_weight: ''
};

export default function ProductsPage() {
  const { settings } = useOutletContext();
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const [query, setQuery] = useState({ page: 1, search: '' });
  const [form, setForm] = useState(emptyProduct);
  const [editingId, setEditingId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [categories, setCategories] = useState([]);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    productsApi.categories().then((res) => {
      const cats = Array.isArray(res) ? res : [];
      setCategories(cats);
    }).catch(() => {});
  }, []);

  const { data, loading, reload } = useAsyncData(
    () => productsApi.list({ ...query, limit: 15, status: isAdmin ? undefined : 'active' }),
    [query.page, query.search, query.category, isAdmin]
  );

  useEffect(() => {
    setQuery((current) => ({ ...current, page: 1 }));
  }, [query.search]);

  const products = data?.data || [];

  const addCategory = () => {
    const trimmed = newCategoryName.trim();
    if (trimmed && !categories.some((c) => c.name === trimmed)) {
      productsApi.createCategory(trimmed).then((cat) => {
        setCategories((prev) => [...prev, cat]);
        setForm((prev) => ({ ...prev, category: cat.name }));
      }).catch(() => {});
    } else if (trimmed) {
      setForm((prev) => ({ ...prev, category: trimmed }));
    }
    setNewCategoryName('');
    setShowNewCategory(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        ...form,
        sku: undefined,
        min_stock_alert: Number(form.min_stock_alert),
        retail_price: Number(form.retail_price),
        half_wholesale_price: Number(form.half_wholesale_price),
        wholesale_price: Number(form.wholesale_price)
      };
      if (form.infinite_stock) {
        delete payload.stock_quantity;
      } else {
        payload.stock_quantity = Number(form.stock_quantity);
      }
      if (!editingId) {
        delete payload.sku;
      }
      const saved = editingId
        ? await productsApi.update(editingId, payload)
        : await productsApi.create(payload);
      if (imageFile) await productsApi.uploadImage(saved.id, imageFile);
      showToast(t(editingId ? 'messages.productUpdated' : 'messages.productCreated'));
      setForm(emptyProduct);
      setEditingId(null);
      setImageFile(null);
      reload();
    } catch (error) {
      showToast(getApiErrorMessage(error, t, 'messages.productSaveFailed'), 'error');
    }
  };

  return (
    <>
      <PageHeader title={t('products.title')} description={t('products.description')} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute top-1/2 -translate-y-1/2 text-slate-400 icon-start" size={18} />
              <Input
                className="field input-with-icon"
                placeholder={t('products.search')}
                value={query.search}
                onChange={(e) => setQuery({ ...query, search: e.target.value })}
              />
            </div>
            <Select onChange={(e) => setQuery({ ...query, category: e.target.value, page: 1 })} defaultValue="">
              <option value="">{t('products.allCategories')}</option>
                        {categories.map((cat) => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
            </Select>
          </div>
          {loading ? <Loading /> : products.length ? (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('products.headers.product')}</th>
                      <th>{t('products.headers.code')}</th>
                      <th>{t('products.headers.stock')}</th>
                      <th>{t('products.headers.retail')}</th>
                      <th>{t('products.headers.halfWholesale')}</th>
                      <th>{t('products.headers.wholesale')}</th>
                      <th>{t('products.headers.status')}</th>
                      {isAdmin && <th>{t('products.headers.actions')}</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <div className="font-semibold text-slate-950 dark:text-white">{product.name}</div>
                          <div className="text-xs text-slate-500">{product.category || t('products.uncategorized')}</div>
                        </td>
                        <td>{product.barcode}</td>
                        <td className={!product.infinite_stock && product.stock_quantity <= product.min_stock_alert ? 'font-bold text-rose-600' : ''}>
                          {product.infinite_stock ? '\u221e' : product.stock_quantity}
                        </td>
                        <td>{money(product.retail_price, settings.currency)}</td>
                        <td>{money(product.half_wholesale_price, settings.currency)}</td>
                        <td>{money(product.wholesale_price, settings.currency)}</td>
                        <td><Badge value={product.status} /></td>
                        {isAdmin && (
                          <td>
                            <button
                              className="btn-secondary"
                              type="button"
                              onClick={() => {
                                setEditingId(product.id);
                                setForm({ ...emptyProduct, ...product });
                              }}
                            >
                              {t('actions.edit')}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={data.pagination} onPage={(page) => setQuery({ ...query, page })} />
            </>
          ) : <EmptyState />}
        </section>

        {isAdmin && (
          <form onSubmit={submit} className="surface rounded-lg p-4">
            <h2 className="mb-4 text-base font-bold text-slate-950 dark:text-white">{editingId ? t('products.edit') : t('products.new')}</h2>
            <div className="grid gap-3">
              <Field label={t('products.productName')}>
                <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label={t('products.barcode')}>
                <Input value={form.barcode || ''} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
              </Field>
              <Field label={t('products.category')}>
                <div className="flex gap-2">
                  <div className="flex-1">
                    {showNewCategory ? (
                      <Input
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCategory())}
                      />
                    ) : (
                      <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                        <option value="">{t('products.selectCategory')}</option>
              {categories.map((cat) => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                      </Select>
                    )}
                  </div>
                  {showNewCategory ? (
                    <div className="flex gap-1">
                      <button type="button" className="btn-primary !px-2" onClick={addCategory}>
                        <Plus size={16} />
                      </button>
                      <button type="button" className="btn-secondary !px-2" onClick={() => { setShowNewCategory(false); setNewCategoryName(''); }}>
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="btn-secondary !px-2" onClick={() => setShowNewCategory(true)} title={t('products.addCategory')}>
                      <Plus size={16} />
                    </button>
                  )}
                </div>
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t('products.stock')}>
                  <Input
                    type="number"
                    min="0"
                    value={form.stock_quantity}
                    disabled={Boolean(editingId) || form.infinite_stock}
                    onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })}
                  />
                </Field>
                <Field label={t('products.minAlert')}>
                  <Input
                    type="number"
                    min="0"
                    value={form.min_stock_alert}
                    disabled={form.infinite_stock}
                    onChange={(e) => setForm({ ...form, min_stock_alert: e.target.value })}
                  />
                </Field>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.infinite_stock}
                  onChange={(e) => setForm({ ...form, infinite_stock: e.target.checked })}
                  className="rounded border-slate-300 dark:border-slate-600"
                />
                {t('products.infiniteStock')}
              </label>
              <details className="rounded-lg border border-slate-200 dark:border-slate-800">
                <summary className="cursor-pointer px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 select-none">{t('products.packaging')}</summary>
                <div className="grid gap-3 border-t border-slate-200 p-3 dark:border-slate-800">
                  <Field label={t('products.piecesPerPack')}>
                    <Input type="number" min="1" step="1" value={form.pieces_per_pack} onChange={(e) => setForm({ ...form, pieces_per_pack: e.target.value })} />
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label={t('products.pieceWeight')}>
                      <Input type="number" min="0" step="0.001" value={form.piece_weight} onChange={(e) => setForm({ ...form, piece_weight: e.target.value })} />
                    </Field>
                    <Field label={t('products.packWeight')}>
                      <Input type="number" min="0" step="0.001" value={form.pack_weight} onChange={(e) => setForm({ ...form, pack_weight: e.target.value })} />
                    </Field>
                    <Field label={t('products.boxWeight')}>
                      <Input type="number" min="0" step="0.001" value={form.box_weight} onChange={(e) => setForm({ ...form, box_weight: e.target.value })} />
                    </Field>
                  </div>
                </div>
              </details>
              <div className="grid gap-3">
                <Field label={t('products.retailPrice')}>
                  <Input type="number" min="0" step="0.01" value={form.retail_price} onChange={(e) => setForm({ ...form, retail_price: e.target.value })} />
                </Field>
                <Field label={t('products.halfWholesalePrice')}>
                  <Input type="number" min="0" step="0.01" value={form.half_wholesale_price} onChange={(e) => setForm({ ...form, half_wholesale_price: e.target.value })} />
                </Field>
                <Field label={t('products.wholesalePrice')}>
                  <Input type="number" min="0" step="0.01" value={form.wholesale_price} onChange={(e) => setForm({ ...form, wholesale_price: e.target.value })} />
                </Field>
              </div>
              <Field label={t('products.status')}>
                <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">{t('status.active')}</option>
                  <option value="disabled">{t('status.disabled')}</option>
                </Select>
              </Field>
              <Field label={t('products.descriptionField')}>
                <Textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </Field>
              <label className="btn-secondary cursor-pointer">
                <Upload size={18} />
                <span>{imageFile ? imageFile.name : t('products.productImage')}</span>
                <input className="hidden" type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
              </label>
              <div className="flex gap-2">
                <button className="btn-primary flex-1" type="submit"><Save size={18} /> {t('actions.save')}</button>
                {editingId && (
                  <button className="btn-secondary" type="button" onClick={() => { setEditingId(null); setForm(emptyProduct); }}>
                    {t('actions.cancel')}
                  </button>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
