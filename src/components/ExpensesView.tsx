import { useMemo, useState } from 'react';
import { Plus, Trash2, Download, Wallet, X } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { createExpense, deleteExpense } from '../services/posService';
import { EXPENSE_CATEGORIES, type ExpenseType } from '../types';
import {
  downloadCsv,
  formatMoney,
  formatNum,
  formatShortDate,
  getTodayDateKey,
  safeNumber,
} from '../utils/format';

export function ExpensesView() {
  const { user, expenses, useBanglaDigits, notify, refreshData } = useStore();
  const [typeFilter, setTypeFilter] = useState<'all' | ExpenseType>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [entryType, setEntryType] = useState<ExpenseType>('expense');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[1]);
  const [amount, setAmount] = useState('');
  const [supplier, setSupplier] = useState('');
  const [note, setNote] = useState('');
  const [dateKey, setDateKey] = useState(getTodayDateKey());
  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      expenses.filter((e) => (typeFilter === 'all' ? true : e.entryType === typeFilter)),
    [expenses, typeFilter]
  );

  const totalExpense = useMemo(
    () =>
      expenses
        .filter((e) => e.entryType === 'expense')
        .reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const totalPurchase = useMemo(
    () =>
      expenses
        .filter((e) => e.entryType === 'purchase')
        .reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const openModal = (defaultType: ExpenseType) => {
    setEntryType(defaultType);
    setCategory(
      defaultType === 'purchase' ? EXPENSE_CATEGORIES[0] : EXPENSE_CATEGORIES[1]
    );
    setTitle('');
    setAmount('');
    setSupplier('');
    setNote('');
    setDateKey(getTodayDateKey());
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;
    const amt = safeNumber(amount, 0);
    if (!title.trim() || amt <= 0) {
      notify('বিবরণ এবং সঠিক টাকার পরিমাণ দিন', 'error');
      return;
    }
    setSaving(true);
    try {
      await createExpense(user.uid, {
        title,
        category,
        entryType,
        amount: amt,
        supplier,
        note,
        dateKey,
      });
      setModalOpen(false);
      await refreshData();
      notify(entryType === 'purchase' ? 'পাইকারি ক্রয় সংরক্ষিত হয়েছে' : 'খরচ সংরক্ষিত হয়েছে');
    } catch {
      notify('সংরক্ষণ করা যায়নি', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteExpense(user.uid, id);
      setDeleteConfirmId(null);
      await refreshData();
      notify('এন্ট্রি মুছে ফেলা হয়েছে');
    } catch {
      notify('মুছে ফেলা যায়নি', 'error');
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['তারিখ', 'ধরন', 'বিবরণ', 'ক্যাটাগরি', 'সরবরাহকারী', 'টাকা', 'নোট'],
      ...filtered.map((e) => [
        e.dateKey,
        e.entryType === 'purchase' ? 'পাইকারি ক্রয়' : 'দোকানের খরচ',
        e.title,
        e.category,
        e.supplier,
        e.amount,
        e.note,
      ]),
    ];
    downloadCsv('expenses-and-purchases.csv', rows);
    notify('খরচ ও ক্রয়ের তালিকা ডাউনলোড হয়েছে');
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto w-full space-y-5 pb-24 lg:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-normal text-ink">খরচ ও পাইকারি ক্রয়</h1>
          <p className="text-sm text-ink-muted mt-0.5 tabular-nums">
            দোকানের খরচ {formatMoney(totalExpense, useBanglaDigits)} · পাইকারি ক্রয়{' '}
            {formatMoney(totalPurchase, useBanglaDigits)}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[42px] px-3.5 py-2 rounded-lg border border-line bg-surface text-sm text-ink hover:bg-surface-muted inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openModal('purchase')}
            className="min-h-[42px] px-3.5 py-2 rounded-lg border border-brand text-brand bg-brand-soft text-sm font-medium hover:bg-brand hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            + পাইকারি ক্রয়
          </button>
          <button
            type="button"
            onClick={() => openModal('expense')}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন খরচ</span>
          </button>
        </div>
      </div>

      {/* Segmented filter */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-surface-muted border border-line">
        {(
          [
            ['all', 'সব হিসাব'],
            ['expense', 'দোকানের খরচ'],
            ['purchase', 'পাইকারি ক্রয়'],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setTypeFilter(val)}
            className={`px-3.5 py-1.5 min-h-[34px] rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
              typeFilter === val ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {expenses.length === 0 ? (
        <div className="bg-surface border border-line rounded-xl p-10 text-center">
          <Wallet className="w-10 h-10 text-brand mx-auto mb-3" />
          <h2 className="text-lg font-medium text-ink mb-2">কোনো খরচ বা ক্রয়ের হিসাব নেই</h2>
          <p className="text-sm text-ink-muted mb-5">
            ভাড়া, বিদ্যুৎ বিল, পরিবহন কিংবা পাইকারি মাল কেনার হিসাব এখানে লিখুন।
          </p>
          <button
            type="button"
            onClick={() => openModal('expense')}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover cursor-pointer"
          >
            + প্রথম খরচ যোগ করুন
          </button>
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-xl divide-y divide-line overflow-hidden">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-medium text-ink text-sm sm:text-base truncate">
                  {item.title}
                </p>
                <p className="text-xs text-ink-muted mt-0.5">
                  {formatShortDate(item.dateKey, useBanglaDigits)} ·{' '}
                  {item.entryType === 'purchase' ? 'পাইকারি ক্রয়' : 'দোকানের খরচ'} ·{' '}
                  {item.category}
                  {item.supplier ? ` · ${item.supplier}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-semibold font-ui tabular-nums text-danger text-sm sm:text-base">
                  -{formatMoney(item.amount, useBanglaDigits)}
                </span>
                {deleteConfirmId === item.id ? (
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    className="min-h-[34px] px-2.5 rounded-md bg-danger text-white text-xs cursor-pointer"
                  >
                    নিশ্চিত?
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmId(item.id)}
                    aria-label="মুছুন"
                    className="p-2 text-ink-soft hover:text-danger rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-muted">
              কোনো এন্ট্রি পাওয়া যায়নি ({formatNum(0, useBanglaDigits)})
            </p>
          )}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="bg-surface border border-line rounded-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h2 className="text-lg font-medium text-ink">
                {entryType === 'purchase' ? 'নতুন পাইকারি ক্রয়' : 'নতুন খরচ যোগ'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-ink-muted cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs text-ink-muted mb-1">বিবরণ *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    entryType === 'purchase'
                      ? 'যেমন: ৫ বস্তা মিনিকেট চাল'
                      : 'যেমন: বিদ্যুৎ বিল'
                  }
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-ink-muted mb-1">টাকা (৳) *</label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs text-ink-muted mb-1">তারিখ</label>
                  <input
                    type="date"
                    value={dateKey}
                    onChange={(e) => setDateKey(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1">ক্যাটাগরি</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1">
                  {entryType === 'purchase' ? 'পাইকারি সরবরাহকারীর নাম' : 'সরবরাহকারী / প্রাপক (ঐচ্ছিক)'}
                </label>
                <input
                  type="text"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  placeholder="যেমন: হাজী এন্টারপ্রাইজ"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1">নোট (ঐচ্ছিক)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="অতিরিক্ত বিবরণ"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-line flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[42px] px-4 rounded-lg border border-line text-sm text-ink cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] px-5 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover cursor-pointer disabled:opacity-60"
              >
                {saving ? 'সংরক্ষণ...' : 'সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
