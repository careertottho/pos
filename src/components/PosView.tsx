import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  X,
  UserPlus,
  PackagePlus,
  ArrowRight,
} from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import {
  completeSale,
  createCustomer,
  importStarterCatalog,
} from '../services/posService';
import {
  PAYMENT_METHOD_LABELS,
  type CartItem,
  type NavTab,
  type PaymentMethod,
  type Product,
  type Sale,
} from '../types';
import { ProductThumbnail } from './ProductThumbnail';
import { formatMoney, formatNum, generateInvoiceNo, safeNumber } from '../utils/format';

interface PosViewProps {
  onNavigate: (tab: NavTab) => void;
  onSaleComplete: (sale: Sale) => void;
}

const PAYMENT_OPTIONS: PaymentMethod[] = ['cash', 'bkash', 'nagad', 'rocket', 'baki'];

export function PosView({ onNavigate, onSaleComplete }: PosViewProps) {
  const {
    user,
    profile,
    products,
    customers,
    sales,
    useBanglaDigits,
    notify,
    refreshData,
  } = useStore();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('সব');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountInput, setDiscountInput] = useState('');
  const [discountMode, setDiscountMode] = useState<'flat' | 'percent'>('flat');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paidInput, setPaidInput] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [importingStarter, setImportingStarter] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [gridCols, setGridCols] = useState<4 | 6>(() => {
    try {
      return window.localStorage.getItem('pos_grid_cols') === '6' ? 6 : 4;
    } catch {
      return 4;
    }
  });

  const handleSetGridCols = (cols: 4 | 6) => {
    setGridCols(cols);
    try {
      window.localStorage.setItem('pos_grid_cols', String(cols));
    } catch {
      // ignore storage errors
    }
  };

  // Quick customer add modal
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ['সব', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'সব' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, selectedCategory]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      map.set(item.product.id, item.qty);
    }
    return map;
  }, [cart]);

  const subtotal = useMemo(
    () =>
      Math.round(
        cart.reduce(
          (sum, item) => sum + (item.customPrice ?? item.product.sellPrice) * item.qty,
          0
        ) * 100
      ) / 100,
    [cart]
  );

  const rawDiscount = Math.max(0, safeNumber(discountInput, 0));
  const discountAmount =
    discountMode === 'percent'
      ? Math.min(subtotal, Math.round(subtotal * (Math.min(100, rawDiscount) / 100) * 100) / 100)
      : Math.min(subtotal, rawDiscount);

  const vatPercent = profile?.vatPercent ?? 0;
  const vatAmount =
    Math.round(Math.max(0, subtotal - discountAmount) * (vatPercent / 100) * 100) / 100;
  const grandTotal = Math.round((Math.max(0, subtotal - discountAmount) + vatAmount) * 100) / 100;

  const paidAmount =
    paidInput.trim() === ''
      ? paymentMethod === 'baki'
        ? 0
        : grandTotal
      : Math.max(0, safeNumber(paidInput, 0));
  const changeAmount = paidAmount > grandTotal ? Math.round((paidAmount - grandTotal) * 100) / 100 : 0;
  const dueAmount = grandTotal > paidAmount ? Math.round((grandTotal - paidAmount) * 100) / 100 : 0;

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || null;
  const totalCartItems = cart.reduce((sum, i) => sum + 1, 0);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: Math.round((next[idx].qty + 1) * 100) / 100 };
        return next;
      }
      if (prev.length >= 50) {
        notify('একটি বিলে সর্বোচ্চ ৫০টি পণ্য যোগ করা যাবে', 'error');
        return prev;
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const updateQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, qty: Math.min(9999, Math.round(qty * 100) / 100) } : i
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountInput('');
    setPaidInput('');
    setNote('');
    setPaymentMethod('cash');
    setSelectedCustomerId('');
  };

  const handleQuickAddCustomer = async () => {
    if (!user) return;
    if (!newCustName.trim()) {
      notify('ক্রেতার নাম লিখুন', 'error');
      return;
    }
    try {
      const id = await createCustomer(user.uid, {
        name: newCustName,
        phone: newCustPhone,
        address: '',
        note: '',
      });
      await refreshData();
      setSelectedCustomerId(id);
      setAddingCustomer(false);
      setNewCustName('');
      setNewCustPhone('');
      notify('নতুন ক্রেতা যোগ হয়েছে');
    } catch {
      notify('ক্রেতা যোগ করা যায়নি', 'error');
    }
  };

  const handleImportStarter = async () => {
    if (!user || importingStarter) return;
    setImportingStarter(true);
    try {
      const count = await importStarterCatalog(user.uid);
      await refreshData();
      notify(`${formatNum(count, useBanglaDigits)}টি নমুনা মুদি পণ্য যোগ হয়েছে`);
    } catch {
      notify('পণ্য যোগ করতে সমস্যা হয়েছে', 'error');
    } finally {
      setImportingStarter(false);
    }
  };

  const handleCheckout = async () => {
    if (!user || cart.length === 0 || submitting) return;
    if (dueAmount > 0 && !selectedCustomer) {
      notify('বাকি রাখতে হলে অনুগ্রহ করে একজন ক্রেতা নির্বাচন করুন', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const invoiceNo = generateInvoiceNo(sales.length);
      const createdSale = await completeSale(user.uid, {
        invoiceNo,
        cart,
        discount: discountAmount,
        vatPercent,
        paidAmount,
        paymentMethod,
        customer: selectedCustomer,
        note,
      });
      clearCart();
      setMobileCartOpen(false);
      await refreshData();
      notify(`বিল সম্পন্ন হয়েছে (${invoiceNo})`);
      onSaleComplete(createdSale);
    } catch {
      notify('বিল সম্পন্ন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && search.trim()) {
      const q = search.trim().toLowerCase();
      const exactSku = products.find((p) => p.sku.toLowerCase() === q);
      if (exactSku) {
        addToCart(exactSku);
        setSearch('');
        notify(`${exactSku.name} ঝুড়িতে যোগ হয়েছে`, 'info');
      } else if (filteredProducts.length === 1) {
        addToCart(filteredProducts[0]);
        setSearch('');
        notify(`${filteredProducts[0].name} ঝুড়িতে যোগ হয়েছে`, 'info');
      }
    }
  };

  // Reusable Cart Panel body for desktop right rail & mobile bottom sheet
  const cartPanelContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3.5 border-b border-line flex items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-base font-medium text-ink">বর্তমান বিল</h2>
          <p className="text-xs text-ink-muted tabular-nums">
            {formatNum(totalCartItems, useBanglaDigits)}টি পণ্য নির্বাচিত
          </p>
        </div>
        <div className="flex items-center gap-1">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="px-2.5 py-1.5 min-h-[36px] text-xs text-danger hover:bg-danger-soft rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              মুছুন
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileCartOpen(false)}
            aria-label="ঝুড়ি বন্ধ করুন"
            className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-surface-muted text-ink-muted cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto px-4 py-2 divide-y divide-line">
        {cart.length === 0 ? (
          <div className="py-14 text-center text-ink-muted">
            <ShoppingBag className="w-9 h-9 mx-auto mb-3 opacity-35" />
            <p className="text-sm">ঝুড়ি এখনো খালি</p>
            <p className="text-xs text-ink-soft mt-1">
              বাম পাশ থেকে পণ্যের উপর চাপ দিয়ে বিলে যোগ করুন
            </p>
          </div>
        ) : (
          cart.map((item) => {
            const unitPrice = item.customPrice ?? item.product.sellPrice;
            const lineTotal = Math.round(unitPrice * item.qty * 100) / 100;
            return (
              <div key={item.product.id} className="py-3 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink leading-snug truncate">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {formatMoney(unitPrice, useBanglaDigits)} / {item.product.unit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.product.id)}
                    aria-label={`${item.product.name} সরান`}
                    className="p-1.5 text-ink-soft hover:text-danger rounded-md cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center border border-line rounded-lg bg-canvas">
                    <button
                      type="button"
                      onClick={() => updateQty(item.product.id, item.qty - 1)}
                      aria-label="কমান"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-ink hover:bg-surface-muted rounded-l-lg cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      value={item.qty}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v > 0) updateQty(item.product.id, v);
                      }}
                      aria-label="পরিমাণ"
                      className="w-14 text-center text-sm font-mono tabular-nums bg-transparent text-ink focus:outline-none py-1"
                    />
                    <button
                      type="button"
                      onClick={() => updateQty(item.product.id, item.qty + 1)}
                      aria-label="বাড়ান"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-ink hover:bg-surface-muted rounded-r-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="text-sm font-semibold font-ui tabular-nums text-ink">
                    {formatMoney(lineTotal, useBanglaDigits)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Totals & Payment Controls */}
      <div className="px-4 py-3.5 border-t border-line bg-canvas/70 space-y-3 shrink-0">
        {/* Customer Select */}
        <div className="flex items-center gap-2">
          <select
            value={selectedCustomerId}
            onChange={(e) => setSelectedCustomerId(e.target.value)}
            aria-label="ক্রেতা নির্বাচন"
            className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-line bg-surface text-sm text-ink focus:outline-none focus:border-brand"
          >
            <option value="">সাধারণ ক্রেতা (নগদ)</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.dueAmount > 0 ? ` (বাকি ${formatMoney(c.dueAmount, useBanglaDigits)})` : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setAddingCustomer(true)}
            title="নতুন ক্রেতা যোগ করুন"
            aria-label="নতুন ক্রেতা যোগ করুন"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-line bg-surface text-brand hover:bg-brand-soft transition-colors cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" />
          </button>
        </div>

        {/* Discount */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-ink-muted shrink-0 w-12">ছাড়</span>
          <input
            type="number"
            min="0"
            step="any"
            value={discountInput}
            onChange={(e) => setDiscountInput(e.target.value)}
            placeholder="০"
            className="flex-1 min-h-[36px] px-2.5 py-1 rounded-lg border border-line bg-surface text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
          />
          <div className="flex items-center border border-line rounded-lg overflow-hidden bg-surface shrink-0">
            <button
              type="button"
              onClick={() => setDiscountMode('flat')}
              className={`px-2.5 py-1.5 text-xs cursor-pointer ${
                discountMode === 'flat' ? 'bg-brand text-white' : 'text-ink-muted'
              }`}
            >
              ৳
            </button>
            <button
              type="button"
              onClick={() => setDiscountMode('percent')}
              className={`px-2.5 py-1.5 text-xs cursor-pointer ${
                discountMode === 'percent' ? 'bg-brand text-white' : 'text-ink-muted'
              }`}
            >
              %
            </button>
          </div>
        </div>

        {/* Payment Method Segmented Buttons */}
        <div className="grid grid-cols-5 gap-1">
          {PAYMENT_OPTIONS.map((method) => (
            <button
              key={method}
              type="button"
              onClick={() => {
                setPaymentMethod(method);
                if (method === 'baki') setPaidInput('0');
                else if (paidInput === '0') setPaidInput('');
              }}
              className={`min-h-[36px] px-1 py-1.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap truncate ${
                paymentMethod === method
                  ? 'bg-brand text-white border-brand'
                  : 'bg-surface text-ink-muted border-line hover:text-ink'
              }`}
            >
              {method === 'nagad' ? 'নগদ অ্যাপ' : PAYMENT_METHOD_LABELS[method]}
            </button>
          ))}
        </div>

        {/* Paid Amount & Quick Presets */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="pos-paid-input" className="text-xs text-ink-muted shrink-0">
              জমা টাকা
            </label>
            <input
              id="pos-paid-input"
              type="number"
              min="0"
              step="any"
              value={paidInput}
              onChange={(e) => setPaidInput(e.target.value)}
              placeholder={String(grandTotal || 0)}
              className="w-32 min-h-[38px] px-2.5 py-1 text-right rounded-lg border border-line bg-surface text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
            />
          </div>
          {cart.length > 0 && (
            <div className="flex items-center justify-end gap-1.5 flex-wrap">
              {[grandTotal, 100, 500, 1000].map((val, idx) => (
                <button
                  key={`${val}-${idx}`}
                  type="button"
                  onClick={() => setPaidInput(String(val))}
                  className="px-2 py-1 text-[11px] font-ui tabular-nums rounded border border-line bg-surface text-ink-muted hover:text-ink hover:border-line-strong cursor-pointer whitespace-nowrap"
                >
                  {idx === 0 ? 'সমান' : formatMoney(val, useBanglaDigits)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Optional Note */}
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="বিলে কোনো নোট (ঐচ্ছিক)"
          maxLength={200}
          className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-line bg-surface text-xs text-ink focus:outline-none focus:border-brand"
        />

        {/* Summary Lines */}
        <div className="pt-2 border-t border-line space-y-1 text-xs">
          <div className="flex justify-between text-ink-muted">
            <span>সাবটোটাল</span>
            <span className="tabular-nums font-ui">{formatMoney(subtotal, useBanglaDigits)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-ink-muted">
              <span>ছাড়</span>
              <span className="tabular-nums font-ui">
                -{formatMoney(discountAmount, useBanglaDigits)}
              </span>
            </div>
          )}
          {vatAmount > 0 && (
            <div className="flex justify-between text-ink-muted">
              <span>ভ্যাট ({formatNum(vatPercent, useBanglaDigits)}%)</span>
              <span className="tabular-nums font-ui">{formatMoney(vatAmount, useBanglaDigits)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-semibold text-ink pt-1">
            <span>সর্বমোট বিল</span>
            <span className="tabular-nums font-ui">{formatMoney(grandTotal, useBanglaDigits)}</span>
          </div>
          {changeAmount > 0 && (
            <div className="flex justify-between text-accent font-medium">
              <span>ক্রেতাকে ফেরত</span>
              <span className="tabular-nums font-ui">
                {formatMoney(changeAmount, useBanglaDigits)}
              </span>
            </div>
          )}
          {dueAmount > 0 && (
            <div className="flex justify-between text-danger font-medium">
              <span>বাকি থাকবে</span>
              <span className="tabular-nums font-ui">{formatMoney(dueAmount, useBanglaDigits)}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => void handleCheckout()}
          disabled={cart.length === 0 || submitting}
          className="w-full min-h-[48px] px-4 py-3 rounded-lg bg-brand text-white text-base font-medium hover:bg-brand-hover active:scale-[0.99] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          <span>{submitting ? 'বিল হচ্ছে...' : 'বিল সম্পন্ন ও রসিদ'}</span>
          {!submitting && <ArrowRight className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 h-full overflow-hidden">
      {/* Left Catalog Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        {/* Search & Category Controls */}
        <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-line bg-canvas shrink-0 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="পণ্যের নাম বা বারকোড/কোড লিখুন (Enter চাপলে যোগ হবে)"
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-lg border border-line bg-surface text-sm text-ink placeholder:text-ink-soft focus:outline-none focus:border-brand"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 flex-1 min-w-0">
              {categories.length > 1 &&
                categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      selectedCategory === cat
                        ? 'bg-brand text-white border-brand'
                        : 'bg-surface text-ink-muted border-line hover:text-ink'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
            </div>

            <div
              className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-surface-muted border border-line shrink-0"
              role="group"
              aria-label="গ্রিড কলাম সংখ্যা"
            >
              <button
                type="button"
                onClick={() => handleSetGridCols(4)}
                className={`px-2.5 py-1.5 min-h-[32px] rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  gridCols === 4
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                ৪ কলাম
              </button>
              <button
                type="button"
                onClick={() => handleSetGridCols(6)}
                className={`px-2.5 py-1.5 min-h-[32px] rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  gridCols === 6
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                ৬ কলাম
              </button>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 pb-28 lg:pb-6">
          {products.length === 0 ? (
            <div className="max-w-md mx-auto my-12 bg-surface border border-line rounded-xl p-8 text-center">
              <PackagePlus className="w-10 h-10 text-brand mx-auto mb-3" />
              <h2 className="text-xl font-medium text-ink mb-2">আপনার দোকানে এখনো কোনো পণ্য নেই</h2>
              <p className="text-sm text-ink-muted leading-relaxed mb-6">
                শুরু করতে নিজের পণ্য যোগ করুন অথবা এক ক্লিকেই ১০টি জনপ্রিয় মুদি পণ্যের নমুনা
                তালিকা নিয়ে আসুন।
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleImportStarter()}
                  disabled={importingStarter}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover transition-colors cursor-pointer disabled:opacity-60"
                >
                  {importingStarter ? 'যোগ হচ্ছে...' : '১০টি নমুনা পণ্য আনুন'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('products')}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg border border-line bg-surface text-ink text-sm font-medium hover:bg-surface-muted transition-colors cursor-pointer"
                >
                  নিজে পণ্য যোগ করুন
                </button>
              </div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 text-center text-ink-muted">
              <p className="text-base">এই নামে কোনো পণ্য পাওয়া যায়নি</p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedCategory('সব');
                }}
                className="mt-3 text-sm text-brand underline underline-offset-4 cursor-pointer"
              >
                সব পণ্য দেখুন
              </button>
            </div>
          ) : (
            <div
              className={`grid gap-3 ${
                gridCols === 6
                  ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6'
                  : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
              }`}
            >
              {filteredProducts.map((product) => {
                const inCartQty = cartQtyMap.get(product.id) || 0;
                const isOut = product.stock <= 0;
                const isLow = !isOut && product.stock <= product.lowStockAlert;
                const isCompact = gridCols === 6;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addToCart(product)}
                    className={`group text-left rounded-xl border overflow-hidden transition-all cursor-pointer flex flex-col active:scale-[0.98] ${
                      inCartQty > 0
                        ? 'bg-brand-soft border-brand'
                        : 'bg-surface border-line hover:border-line-strong'
                    }`}
                  >
                    <ProductThumbnail
                      name={product.name}
                      category={product.category}
                      imageUrl={product.imageUrl}
                      aspectClass={isCompact ? 'aspect-square' : 'aspect-[4/3]'}
                    />

                    <div className={`flex-1 flex flex-col justify-between ${isCompact ? 'p-2.5' : 'p-3'}`}>
                      <div>
                        {!isCompact && (
                          <p className="text-[11px] text-ink-soft truncate mb-0.5">
                            {product.category}
                          </p>
                        )}
                        <h3
                          className={`font-medium text-ink leading-snug line-clamp-2 ${
                            isCompact ? 'text-xs sm:text-sm' : 'text-sm sm:text-[15px]'
                          }`}
                        >
                          {product.name}
                        </h3>
                      </div>

                      <div className="mt-2 pt-2 border-t border-line/80 flex items-end justify-between gap-1.5">
                        <div className="min-w-0">
                          <p
                            className={`font-semibold font-ui tabular-nums text-brand truncate ${
                              isCompact ? 'text-sm' : 'text-base'
                            }`}
                          >
                            {formatMoney(product.sellPrice, useBanglaDigits)}
                          </p>
                          <p
                            className={`text-[11px] tabular-nums truncate ${
                              isOut
                                ? 'text-danger font-medium'
                                : isLow
                                  ? 'text-warn'
                                  : 'text-ink-soft'
                            }`}
                          >
                            {isOut
                              ? 'স্টক শেষ'
                              : `${formatNum(product.stock, useBanglaDigits)} ${product.unit}`}
                          </p>
                        </div>

                        {inCartQty > 0 ? (
                          <span className="text-xs font-semibold font-ui tabular-nums text-brand shrink-0">
                            ×{formatNum(inCartQty, useBanglaDigits)}
                          </span>
                        ) : (
                          <span
                            className={`rounded-md bg-canvas group-hover:bg-brand group-hover:text-white text-ink-muted flex items-center justify-center transition-colors shrink-0 ${
                              isCompact ? 'w-6 h-6' : 'w-7 h-7'
                            }`}
                          >
                            <Plus className={isCompact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Desktop Right Cart Rail */}
      <aside className="hidden lg:flex w-[380px] xl:w-[400px] border-l border-line bg-surface shrink-0 flex-col min-h-0">
        {cartPanelContent}
      </aside>

      {/* Mobile / Tablet Floating Cart Trigger above bottom nav */}
      {!mobileCartOpen && cart.length > 0 && (
        <div className="lg:hidden fixed bottom-[68px] left-3 right-3 z-30 no-print">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-brand text-white shadow-lg flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99]"
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <ShoppingBag className="w-4 h-4" />
              <span>ঝুড়ি দেখুন ({formatNum(totalCartItems, useBanglaDigits)})</span>
            </span>
            <span className="text-base font-semibold font-ui tabular-nums">
              {formatMoney(grandTotal, useBanglaDigits)}
            </span>
          </button>
        </div>
      )}

      {/* Mobile / Tablet Cart Bottom Sheet */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex flex-col justify-end no-print">
          <div className="bg-surface rounded-t-2xl max-h-[90vh] h-[85vh] flex flex-col overflow-hidden animate-soft-reveal">
            <div className="w-10 h-1 rounded-full bg-line-strong mx-auto mt-2.5 shrink-0" />
            <div className="flex-1 min-h-0 overflow-hidden">{cartPanelContent}</div>
          </div>
        </div>
      )}

      {/* Quick Customer Modal */}
      {addingCustomer && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface border border-line rounded-xl w-full max-w-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium text-ink">দ্রুত নতুন ক্রেতা যোগ</h3>
              <button
                type="button"
                onClick={() => setAddingCustomer(false)}
                className="p-1.5 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-ink-muted mb-1">ক্রেতার নাম *</label>
                <input
                  type="text"
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="যেমন: করিম মিয়া"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1">মোবাইল নম্বর</label>
                <input
                  type="tel"
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono text-ink focus:outline-none focus:border-brand"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAddingCustomer(false)}
                className="flex-1 min-h-[42px] rounded-lg border border-line text-sm text-ink hover:bg-surface-muted cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => void handleQuickAddCustomer()}
                className="flex-1 min-h-[42px] rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover cursor-pointer"
              >
                সংরক্ষণ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
