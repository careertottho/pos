import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Download,
  PackagePlus,
  X,
} from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import {
  adjustProductStock,
  createProduct,
  deleteProduct,
  importStarterCatalog,
  updateProduct,
} from '../services/posService';
import { PRODUCT_CATEGORIES, PRODUCT_UNITS, type Product } from '../types';
import { ProductThumbnail } from './ProductThumbnail';
import { PRESET_PRODUCT_IMAGES } from '../utils/productImages';
import { downloadCsv, formatMoney, formatNum, safeNumber } from '../utils/format';

interface ProductFormState {
  name: string;
  category: string;
  unit: string;
  sku: string;
  buyPrice: string;
  sellPrice: string;
  stock: string;
  lowStockAlert: string;
  imageUrl: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  category: PRODUCT_CATEGORIES[0],
  unit: PRODUCT_UNITS[0],
  sku: '',
  buyPrice: '',
  sellPrice: '',
  stock: '',
  lowStockAlert: '5',
  imageUrl: '',
};

export function ProductsView() {
  const { user, profile, products, useBanglaDigits, notify, refreshData } = useStore();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('সব');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid4' | 'grid6' | 'table'>(() => {
    try {
      const saved = window.localStorage.getItem('products_view_mode');
      if (saved === 'grid6' || saved === 'table') return saved;
      return 'grid4';
    } catch {
      return 'grid4';
    }
  });

  const handleSetViewMode = (mode: 'grid4' | 'grid6' | 'table') => {
    setViewMode(mode);
    try {
      window.localStorage.setItem('products_view_mode', mode);
    } catch {
      // ignore storage errors
    }
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [restockTarget, setRestockTarget] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'সব' && p.category !== categoryFilter) return false;
      if (lowStockOnly && p.stock > p.lowStockAlert) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, lowStockOnly]);

  const lowStockCount = products.filter((p) => p.stock <= p.lowStockAlert).length;
  const totalStockValue = products.reduce(
    (sum, p) => sum + Math.max(0, p.stock) * p.buyPrice,
    0
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      lowStockAlert: String(profile?.lowStockDefault ?? 5),
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      category: p.category,
      unit: p.unit,
      sku: p.sku,
      buyPrice: String(p.buyPrice),
      sellPrice: String(p.sellPrice),
      stock: String(p.stock),
      lowStockAlert: String(p.lowStockAlert),
      imageUrl: p.imageUrl || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;
    if (!form.name.trim()) {
      notify('পণ্যের নাম লিখুন', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        category: form.category,
        unit: form.unit,
        sku: form.sku,
        buyPrice: safeNumber(form.buyPrice, 0),
        sellPrice: safeNumber(form.sellPrice, 0),
        stock: safeNumber(form.stock, 0),
        lowStockAlert: safeNumber(form.lowStockAlert, 5),
        imageUrl: form.imageUrl.trim(),
      };
      if (editing) {
        await updateProduct(user.uid, editing.id, payload);
        notify('পণ্যের তথ্য হালনাগাদ হয়েছে');
      } else {
        await createProduct(user.uid, payload);
        notify('নতুন পণ্য যোগ হয়েছে');
      }
      setModalOpen(false);
      await refreshData();
    } catch {
      notify('পণ্য সংরক্ষণ করা যায়নি', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !restockTarget) return;
    const qty = safeNumber(restockQty, 0);
    if (qty === 0) {
      notify('সঠিক পরিমাণ লিখুন', 'error');
      return;
    }
    try {
      await adjustProductStock(user.uid, restockTarget.id, qty);
      setRestockTarget(null);
      setRestockQty('');
      await refreshData();
      notify(`${restockTarget.name}-এর স্টক হালনাগাদ হয়েছে`);
    } catch {
      notify('স্টক পরিবর্তন করা যায়নি', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteProduct(user.uid, id);
      setDeleteConfirmId(null);
      await refreshData();
      notify('পণ্য মুছে ফেলা হয়েছে');
    } catch {
      notify('পণ্য মুছে ফেলা যায়নি', 'error');
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['পণ্যের নাম', 'ক্যাটাগরি', 'একক', 'কোড/SKU', 'ক্রয় মূল্য', 'বিক্রয় মূল্য', 'স্টক', 'কম স্টক সতর্কতা'],
      ...products.map((p) => [
        p.name,
        p.category,
        p.unit,
        p.sku,
        p.buyPrice,
        p.sellPrice,
        p.stock,
        p.lowStockAlert,
      ]),
    ];
    downloadCsv('products-inventory.csv', rows);
    notify('পণ্যের তালিকা ডাউনলোড হয়েছে');
  };

  const handleImportStarter = async () => {
    if (!user) return;
    try {
      const count = await importStarterCatalog(user.uid);
      await refreshData();
      notify(`${formatNum(count, useBanglaDigits)}টি নমুনা পণ্য যোগ হয়েছে`);
    } catch {
      notify('নমুনা পণ্য আনা যায়নি', 'error');
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto w-full space-y-5 pb-24 lg:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-normal text-ink">পণ্য ও স্টক ব্যবস্থাপনা</h1>
          <p className="text-sm text-ink-muted mt-0.5 tabular-nums">
            মোট {formatNum(products.length, useBanglaDigits)}টি পণ্য · কম স্টক{' '}
            {formatNum(lowStockCount, useBanglaDigits)}টি · স্টক মূল্য{' '}
            {formatMoney(totalStockValue, useBanglaDigits)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {products.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[42px] px-3.5 py-2 rounded-lg border border-line bg-surface text-sm text-ink hover:bg-surface-muted transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন পণ্য</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="পণ্য বা কোড খুঁজুন..."
            className="w-full min-h-[42px] pl-10 pr-4 rounded-lg border border-line bg-surface text-sm text-ink focus:outline-none focus:border-brand"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-h-[42px] px-3 rounded-lg border border-line bg-surface text-sm text-ink focus:outline-none focus:border-brand"
        >
          <option value="সব">সব ক্যাটাগরি</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setLowStockOnly((v) => !v)}
          className={`min-h-[42px] px-3.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
            lowStockOnly
              ? 'bg-warn-soft border-warn text-warn'
              : 'bg-surface border-line text-ink-muted hover:text-ink'
          }`}
        >
          কম স্টক ({formatNum(lowStockCount, useBanglaDigits)})
        </button>

        <div
          className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-surface-muted border border-line shrink-0"
          role="group"
          aria-label="দেখার ধরন"
        >
          {(
            [
              ['grid4', '৪ কলাম'],
              ['grid6', '৬ কলাম'],
              ['table', 'তালিকা'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => handleSetViewMode(mode)}
              className={`px-2.5 py-1.5 min-h-[32px] rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                viewMode === mode
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {products.length === 0 ? (
        <div className="bg-surface border border-line rounded-xl p-10 text-center">
          <PackagePlus className="w-10 h-10 text-brand mx-auto mb-3" />
          <h2 className="text-lg font-medium text-ink mb-2">কোনো পণ্য সংরক্ষিত নেই</h2>
          <p className="text-sm text-ink-muted mb-5">
            প্রথম পণ্য যোগ করুন অথবা ১০টি সাধারণ মুদি পণ্য এক ক্লিকেই যুক্ত করুন।
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleImportStarter()}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover cursor-pointer"
            >
              ১০টি নমুনা পণ্য আনুন
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-line bg-surface text-sm text-ink hover:bg-surface-muted cursor-pointer"
            >
              + নতুন পণ্য
            </button>
          </div>
        </div>
      ) : (
        viewMode === 'table' ? (
          <div className="bg-surface border border-line rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas text-ink-muted text-xs">
                    <th className="text-left px-4 py-3 font-medium">পণ্যের নাম</th>
                    <th className="text-left px-4 py-3 font-medium">ক্যাটাগরি</th>
                    <th className="text-right px-4 py-3 font-medium">ক্রয়</th>
                    <th className="text-right px-4 py-3 font-medium">বিক্রয়</th>
                    <th className="text-right px-4 py-3 font-medium">লাভ/একক</th>
                    <th className="text-right px-4 py-3 font-medium">স্টক</th>
                    <th className="text-right px-4 py-3 font-medium">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((p) => {
                    const isOut = p.stock <= 0;
                    const isLow = !isOut && p.stock <= p.lowStockAlert;
                    const margin = p.sellPrice - p.buyPrice;
                    return (
                      <tr key={p.id} className="hover:bg-canvas/60 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <ProductThumbnail
                              name={p.name}
                              category={p.category}
                              imageUrl={p.imageUrl}
                              className="w-10 h-10 rounded-lg border border-line shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-ink truncate">{p.name}</p>
                              {p.sku && (
                                <p className="text-xs text-ink-soft font-mono">{p.sku}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-ink-muted">{p.category}</td>
                        <td className="px-4 py-3 text-right tabular-nums font-ui text-ink-muted">
                          {formatMoney(p.buyPrice, useBanglaDigits)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-ui font-medium text-ink">
                          {formatMoney(p.sellPrice, useBanglaDigits)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-ui text-accent">
                          {formatMoney(margin, useBanglaDigits)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              isOut ? 'text-danger' : isLow ? 'text-warn' : 'text-ink'
                            }`}
                          >
                            {formatNum(p.stock, useBanglaDigits)} {p.unit}
                          </span>
                          {isOut && (
                            <span className="block text-[11px] text-danger">স্টক শেষ</span>
                          )}
                          {isLow && (
                            <span className="block text-[11px] text-warn">কম স্টক</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setRestockTarget(p);
                                setRestockQty('');
                              }}
                              className="px-2.5 py-1.5 rounded-md text-xs border border-line bg-canvas hover:bg-brand-soft hover:text-brand hover:border-brand transition-colors cursor-pointer"
                            >
                              + স্টক
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              aria-label="সম্পাদনা"
                              className="p-2 rounded-md text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            {deleteConfirmId === p.id ? (
                              <button
                                type="button"
                                onClick={() => void handleDelete(p.id)}
                                className="px-2 py-1 rounded-md bg-danger text-white text-xs cursor-pointer"
                              >
                                নিশ্চিত?
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(p.id)}
                                aria-label="মুছুন"
                                className="p-2 rounded-md text-ink-soft hover:text-danger hover:bg-danger-soft cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filtered.length === 0 && (
              <p className="py-10 text-center text-sm text-ink-muted">
                ফিল্টার অনুযায়ী কোনো পণ্য পাওয়া যায়নি
              </p>
            )}
          </div>
        ) : (
          <div>
            {filtered.length === 0 ? (
              <div className="bg-surface border border-line rounded-xl py-12 text-center text-sm text-ink-muted">
                ফিল্টার অনুযায়ী কোনো পণ্য পাওয়া যায়নি
              </div>
            ) : (
              <div
                className={`grid gap-3 ${
                  viewMode === 'grid6'
                    ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                }`}
              >
                {filtered.map((p) => {
                  const isOut = p.stock <= 0;
                  const isLow = !isOut && p.stock <= p.lowStockAlert;
                  const isCompact = viewMode === 'grid6';
                  return (
                    <div
                      key={p.id}
                      className="group bg-surface border border-line hover:border-line-strong rounded-xl overflow-hidden flex flex-col transition-colors"
                    >
                      <ProductThumbnail
                        name={p.name}
                        category={p.category}
                        imageUrl={p.imageUrl}
                        aspectClass={isCompact ? 'aspect-square' : 'aspect-[4/3]'}
                      />

                      <div className={`flex-1 flex flex-col justify-between ${isCompact ? 'p-2.5' : 'p-3.5'}`}>
                        <div>
                          <p className="text-[11px] text-ink-soft truncate">
                            {p.category}
                            {!isCompact && p.sku ? ` · ${p.sku}` : ''}
                          </p>
                          <h3
                            className={`font-medium text-ink leading-snug line-clamp-2 mt-0.5 ${
                              isCompact ? 'text-xs sm:text-sm' : 'text-sm sm:text-[15px]'
                            }`}
                          >
                            {p.name}
                          </h3>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-line/80 space-y-2">
                          <div className="flex items-end justify-between gap-2">
                            <p
                              className={`font-semibold font-ui tabular-nums text-brand ${
                                isCompact ? 'text-sm' : 'text-base'
                              }`}
                            >
                              {formatMoney(p.sellPrice, useBanglaDigits)}
                            </p>
                            <p
                              className={`text-[11px] tabular-nums ${
                                isOut
                                  ? 'text-danger font-medium'
                                  : isLow
                                    ? 'text-warn'
                                    : 'text-ink-muted'
                              }`}
                            >
                              {isOut
                                ? 'স্টক শেষ'
                                : `${formatNum(p.stock, useBanglaDigits)} ${p.unit}`}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setRestockTarget(p);
                                setRestockQty('');
                              }}
                              className="flex-1 min-h-[32px] px-2 rounded-md border border-line bg-canvas hover:bg-brand-soft hover:text-brand hover:border-brand text-[11px] text-ink transition-colors cursor-pointer whitespace-nowrap"
                            >
                              + স্টক
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              aria-label="সম্পাদনা"
                              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-md border border-line text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer shrink-0"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {deleteConfirmId === p.id ? (
                              <button
                                type="button"
                                onClick={() => void handleDelete(p.id)}
                                className="min-h-[32px] px-2 rounded-md bg-danger text-white text-[11px] cursor-pointer shrink-0"
                              >
                                মুছুন
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(p.id)}
                                aria-label="মুছুন"
                                className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-md border border-line text-ink-soft hover:text-danger hover:bg-danger-soft cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="bg-surface border border-line rounded-xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h2 className="text-lg font-medium text-ink">
                {editing ? 'পণ্য সম্পাদনা' : 'নতুন পণ্য যোগ করুন'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs text-ink-muted mb-1">পণ্যের নাম *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="যেমন: মিনিকেট চাল"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs text-ink-muted mb-1">ক্যাটাগরি</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-ink-muted mb-1">একক</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                >
                  {PRODUCT_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-ink-muted mb-1">ক্রয় মূল্য (৳)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.buyPrice}
                  onChange={(e) => setForm({ ...form, buyPrice: e.target.value })}
                  placeholder="0"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs text-ink-muted mb-1">বিক্রয় মূল্য (৳) *</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={form.sellPrice}
                  onChange={(e) => setForm({ ...form, sellPrice: e.target.value })}
                  placeholder="0"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs text-ink-muted mb-1">বর্তমান স্টক</label>
                <input
                  type="number"
                  step="any"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  placeholder="0"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs text-ink-muted mb-1">কম স্টক সতর্কতা</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.lowStockAlert}
                  onChange={(e) => setForm({ ...form, lowStockAlert: e.target.value })}
                  placeholder="5"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-ink-muted mb-1">কোড / বারকোড (ঐচ্ছিক)</label>
                <input
                  type="text"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="যেমন: RC-101 বা বারকোড স্ক্যান করুন"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="sm:col-span-2 space-y-2.5 pt-1 border-t border-line">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs text-ink-muted">
                    পণ্যের ছবি (লিংক দিন অথবা নিচ থেকে নির্বাচন করুন)
                  </label>
                  {form.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, imageUrl: '' })}
                      className="text-[11px] text-ink-soft hover:text-danger cursor-pointer"
                    >
                      ডিফল্ট ছবি ব্যবহার
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <ProductThumbnail
                    name={form.name || 'পণ্য'}
                    category={form.category}
                    imageUrl={form.imageUrl}
                    className="w-12 h-12 rounded-lg border border-line shrink-0"
                  />
                  <input
                    type="url"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="https://example.com/product.jpg"
                    maxLength={500}
                    className="flex-1 min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-brand"
                  />
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {PRESET_PRODUCT_IMAGES.map((preset) => {
                    const selected = form.imageUrl === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        title={preset.label}
                        onClick={() => setForm({ ...form, imageUrl: preset.url })}
                        className={`rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                          selected
                            ? 'border-brand ring-1 ring-brand'
                            : 'border-line hover:border-line-strong'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-full aspect-square object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-line flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[42px] px-4 rounded-lg border border-line text-sm text-ink hover:bg-surface-muted cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] px-5 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover cursor-pointer disabled:opacity-60"
              >
                {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Restock Modal */}
      {restockTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleRestock(e)}
            className="bg-surface border border-line rounded-xl w-full max-w-sm p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium text-ink">স্টক সমন্বয়</h3>
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="p-1.5 text-ink-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-ink-muted">
              <span className="text-ink font-medium">{restockTarget.name}</span> · বর্তমান স্টক:{' '}
              <span className="tabular-nums font-medium text-ink">
                {formatNum(restockTarget.stock, useBanglaDigits)} {restockTarget.unit}
              </span>
            </p>
            <div>
              <label className="block text-xs text-ink-muted mb-1">
                কত {restockTarget.unit} যোগ করবেন? (কমাতে মাইনাস দিন, যেমন: -2)
              </label>
              <input
                type="number"
                step="any"
                required
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
                placeholder="যেমন: 20"
                className="w-full min-h-[44px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="flex-1 min-h-[42px] rounded-lg border border-line text-sm text-ink cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[42px] rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover cursor-pointer"
              >
                আপডেট করুন
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
