import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Banknote,
  Copy,
  X,
  Users,
} from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import {
  createCustomer,
  deleteCustomer,
  recordDuePayment,
  updateCustomer,
} from '../services/posService';
import {
  DUE_PAYMENT_LABELS,
  type Customer,
  type DuePaymentMethod,
} from '../types';
import { formatDateTimeBn, formatMoney, formatNum, safeNumber } from '../utils/format';

export function CustomersView() {
  const {
    user,
    profile,
    customers,
    duePayments,
    useBanglaDigits,
    notify,
    refreshData,
  } = useStore();

  const [search, setSearch] = useState('');
  const [onlyDue, setOnlyDue] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [initialDue, setInitialDue] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [payTarget, setPayTarget] = useState<Customer | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<DuePaymentMethod>('cash');
  const [payNote, setPayNote] = useState('');
  const [paying, setPaying] = useState(false);

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);

  const totalDue = useMemo(
    () => customers.reduce((sum, c) => sum + c.dueAmount, 0),
    [customers]
  );
  const dueCustomerCount = customers.filter((c) => c.dueAmount > 0).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (onlyDue && c.dueAmount <= 0) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
      );
    });
  }, [customers, search, onlyDue]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setAddress('');
    setInitialDue('');
    setNote('');
    setFormOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setName(c.name);
    setPhone(c.phone);
    setAddress(c.address);
    setInitialDue('');
    setNote(c.note);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;
    if (!name.trim()) {
      notify('ক্রেতার নাম লিখুন', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateCustomer(user.uid, editing.id, { name, phone, address, note });
        notify('ক্রেতার তথ্য হালনাগাদ হয়েছে');
      } else {
        await createCustomer(user.uid, {
          name,
          phone,
          address,
          note,
          dueAmount: safeNumber(initialDue, 0),
        });
        notify('নতুন ক্রেতা যোগ হয়েছে');
      }
      setFormOpen(false);
      await refreshData();
    } catch {
      notify('ক্রেতার তথ্য সংরক্ষণ করা যায়নি', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePayDue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !payTarget || paying) return;
    const amt = safeNumber(payAmount, 0);
    if (amt <= 0) {
      notify('সঠিক টাকার পরিমাণ লিখুন', 'error');
      return;
    }
    setPaying(true);
    try {
      await recordDuePayment(user.uid, {
        customer: payTarget,
        amount: amt,
        method: payMethod,
        note: payNote,
      });
      setPayTarget(null);
      setPayAmount('');
      setPayNote('');
      await refreshData();
      notify(`${payTarget.name}-এর বাকি আদায় সম্পন্ন হয়েছে`);
    } catch {
      notify('বাকি আদায় রেকর্ড করা যায়নি', 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleCopyReminder = async (c: Customer) => {
    const storeName = profile?.storeName || 'আমার মুদি দোকান';
    const text = `আসসালামু আলাইকুম ${c.name}, ${storeName}-এ আপনার মোট বাকি রয়েছে ${formatMoney(
      c.dueAmount,
      useBanglaDigits
    )}। সুবিধামতো পরিশোধ করার জন্য অনুরোধ রইল। ধন্যবাদ।${
      profile?.phone ? `\nযোগাযোগ: ${profile.phone}` : ''
    }`;
    try {
      await navigator.clipboard.writeText(text);
      notify('তাগাদা বার্তা কপি হয়েছে');
    } catch {
      notify('কপি করা যায়নি', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteCustomer(user.uid, id);
      setDeleteConfirmId(null);
      await refreshData();
      notify('ক্রেতা মুছে ফেলা হয়েছে');
    } catch {
      notify('ক্রেতা মুছে ফেলা যায়নি', 'error');
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto w-full space-y-5 pb-24 lg:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-normal text-ink">বাকি খাতা ও ক্রেতা</h1>
          <p className="text-sm text-ink-muted mt-0.5 tabular-nums">
            মোট আদায়যোগ্য বাকি{' '}
            <span className="font-semibold text-danger">
              {formatMoney(totalDue, useBanglaDigits)}
            </span>{' '}
            · {formatNum(dueCustomerCount, useBanglaDigits)} জন বাকি · মোট{' '}
            {formatNum(customers.length, useBanglaDigits)} জন ক্রেতা
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[42px] px-4 py-2 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>নতুন ক্রেতা</span>
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ক্রেতার নাম বা মোবাইল নম্বর খুঁজুন..."
            className="w-full min-h-[42px] pl-10 pr-4 rounded-lg border border-line bg-surface text-sm text-ink focus:outline-none focus:border-brand"
          />
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-surface-muted border border-line shrink-0">
          <button
            type="button"
            onClick={() => setOnlyDue(false)}
            className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-medium cursor-pointer ${
              !onlyDue ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
            }`}
          >
            সব ক্রেতা
          </button>
          <button
            type="button"
            onClick={() => setOnlyDue(true)}
            className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-medium cursor-pointer ${
              onlyDue ? 'bg-surface text-danger shadow-xs' : 'text-ink-muted'
            }`}
          >
            শুধু বাকি ({formatNum(dueCustomerCount, useBanglaDigits)})
          </button>
        </div>
      </div>

      {/* Customer List */}
      {customers.length === 0 ? (
        <div className="bg-surface border border-line rounded-xl p-10 text-center">
          <Users className="w-10 h-10 text-brand mx-auto mb-3" />
          <h2 className="text-lg font-medium text-ink mb-2">এখনো কোনো ক্রেতা যোগ করা হয়নি</h2>
          <p className="text-sm text-ink-muted mb-5">
            বাকির হিসাব ও নিয়মিত ক্রেতাদের তথ্য সংরক্ষণ করতে নতুন ক্রেতা যোগ করুন।
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover cursor-pointer"
          >
            + প্রথম ক্রেতা যোগ করুন
          </button>
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-xl divide-y divide-line overflow-hidden">
          {filtered.map((c) => {
            const custPayments = duePayments.filter((p) => p.customerId === c.id);
            const isExpanded = selectedHistoryId === c.id;

            return (
              <div key={c.id} className="p-4 sm:px-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedHistoryId(isExpanded ? null : c.id)}
                      className="text-left group cursor-pointer"
                    >
                      <h3 className="text-base font-medium text-ink group-hover:text-brand transition-colors">
                        {c.name}
                      </h3>
                    </button>
                    <p className="text-xs text-ink-muted mt-0.5 flex flex-wrap items-center gap-x-2">
                      {c.phone && <span className="font-mono">{c.phone}</span>}
                      {c.phone && c.address && <span aria-hidden="true">·</span>}
                      {c.address && <span>{c.address}</span>}
                      {(c.phone || c.address) && <span aria-hidden="true">·</span>}
                      <span className="tabular-nums">
                        মোট ক্রয়: {formatMoney(c.totalPurchase, useBanglaDigits)}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="sm:text-right">
                      <p
                        className={`text-base font-semibold font-ui tabular-nums ${
                          c.dueAmount > 0 ? 'text-danger' : 'text-accent'
                        }`}
                      >
                        {c.dueAmount > 0
                          ? formatMoney(c.dueAmount, useBanglaDigits)
                          : 'পরিশোধিত'}
                      </p>
                      <p className="text-[11px] text-ink-soft">
                        {c.dueAmount > 0 ? 'বাকি পাওনা' : 'কোনো বাকি নেই'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {c.dueAmount > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setPayTarget(c);
                              setPayAmount(String(c.dueAmount));
                              setPayMethod('cash');
                              setPayNote('');
                            }}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-medium hover:bg-brand-hover inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            <span>আদায়</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyReminder(c)}
                            title="বাকির তাগাদা বার্তা কপি করুন"
                            aria-label="তাগাদা বার্তা কপি"
                            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg border border-line text-ink-muted hover:text-brand hover:bg-brand-soft cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        aria-label="সম্পাদনা"
                        className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg border border-line text-ink-muted hover:text-ink cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {deleteConfirmId === c.id ? (
                        <button
                          type="button"
                          onClick={() => void handleDelete(c.id)}
                          className="min-h-[38px] px-2.5 rounded-lg bg-danger text-white text-xs cursor-pointer"
                        >
                          নিশ্চিত?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(c.id)}
                          aria-label="মুছুন"
                          className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg border border-line text-ink-soft hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-line/70 text-xs">
                    <p className="font-medium text-ink-muted mb-2">বাকি আদায়ের ইতিহাস</p>
                    {custPayments.length === 0 ? (
                      <p className="text-ink-soft">এখনো কোনো আদায় রেকর্ড হয়নি</p>
                    ) : (
                      <div className="space-y-1.5">
                        {custPayments.map((pay) => (
                          <div
                            key={pay.id}
                            className="flex items-center justify-between gap-2 py-1 text-ink-muted"
                          >
                            <span>
                              {formatDateTimeBn(pay.createdAt, useBanglaDigits)} ·{' '}
                              {DUE_PAYMENT_LABELS[pay.method]}
                              {pay.note ? ` (${pay.note})` : ''}
                            </span>
                            <span className="font-semibold font-ui tabular-nums text-accent">
                              +{formatMoney(pay.amount, useBanglaDigits)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-muted">
              কোনো ক্রেতা পাওয়া যায়নি
            </p>
          )}
        </div>
      )}

      {/* Recent Due Collections */}
      {duePayments.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-lg font-normal text-ink">সাম্প্রতিক বাকি আদায়</h2>
          <div className="bg-surface border border-line rounded-xl divide-y divide-line">
            {duePayments.slice(0, 8).map((p) => (
              <div
                key={p.id}
                className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-ink truncate">{p.customerName}</p>
                  <p className="text-xs text-ink-muted">
                    {formatDateTimeBn(p.createdAt, useBanglaDigits)} ·{' '}
                    {DUE_PAYMENT_LABELS[p.method]}
                    {p.note ? ` · ${p.note}` : ''}
                  </p>
                </div>
                <span className="font-semibold font-ui tabular-nums text-accent shrink-0">
                  +{formatMoney(p.amount, useBanglaDigits)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Add / Edit Customer Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSave(e)}
            className="bg-surface border border-line rounded-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h2 className="text-lg font-medium text-ink">
                {editing ? 'ক্রেতার তথ্য সম্পাদনা' : 'নতুন ক্রেতা যোগ করুন'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 text-ink-muted cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs text-ink-muted mb-1">ক্রেতার নাম *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: রহিম উদ্দিন"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1">মোবাইল নম্বর</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono text-ink focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1">ঠিকানা</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="এলাকা / বাড়ির নাম"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
              {!editing && (
                <div>
                  <label className="block text-xs text-ink-muted mb-1">
                    পূর্বের বাকি থাকলে লিখুন (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={initialDue}
                    onChange={(e) => setInitialDue(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs text-ink-muted mb-1">নোট (ঐচ্ছিক)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="অতিরিক্ত তথ্য"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-line flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[42px] px-4 rounded-lg border border-line text-sm text-ink cursor-pointer"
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

      {/* Record Due Payment Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handlePayDue(e)}
            className="bg-surface border border-line rounded-xl w-full max-w-sm p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium text-ink">বাকি আদায়</h3>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="p-1.5 text-ink-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-ink-muted">
              <span className="text-ink font-medium">{payTarget.name}</span> · বর্তমান বাকি:{' '}
              <span className="font-semibold font-ui tabular-nums text-danger">
                {formatMoney(payTarget.dueAmount, useBanglaDigits)}
              </span>
            </p>
            <div>
              <label className="block text-xs text-ink-muted mb-1">আদায়ের পরিমাণ (৳)</label>
              <input
                type="number"
                required
                min="1"
                max={payTarget.dueAmount}
                step="any"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
              />
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['cash', 'bkash', 'nagad', 'rocket'] as DuePaymentMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPayMethod(m)}
                  className={`min-h-[36px] rounded-md text-[11px] font-medium border cursor-pointer ${
                    payMethod === m
                      ? 'bg-brand text-white border-brand'
                      : 'bg-canvas text-ink-muted border-line'
                  }`}
                >
                  {m === 'nagad' ? 'নগদ অ্যাপ' : DUE_PAYMENT_LABELS[m]}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="মন্তব্য (ঐচ্ছিক)"
              className="w-full min-h-[40px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="flex-1 min-h-[42px] rounded-lg border border-line text-sm text-ink cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={paying}
                className="flex-1 min-h-[42px] rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover cursor-pointer disabled:opacity-60"
              >
                {paying ? 'সংরক্ষণ...' : 'আদায় নিশ্চিত করুন'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
