import { useMemo, useState } from 'react';
import { Search, Download, Printer, RotateCcw, Receipt } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { voidSale } from '../services/posService';
import { PAYMENT_METHOD_LABELS, type PaymentMethod, type Sale } from '../types';
import { downloadCsv, formatDateTimeBn, formatMoney, formatNum } from '../utils/format';

interface SalesHistoryViewProps {
  onViewReceipt: (sale: Sale) => void;
}

export function SalesHistoryView({ onViewReceipt }: SalesHistoryViewProps) {
  const { user, sales, products, customers, useBanglaDigits, notify, refreshData } =
    useStore();

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [voidConfirmId, setVoidConfirmId] = useState<string | null>(null);
  const [voiding, setVoiding] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (dateFilter && s.dateKey !== dateFilter) return false;
      if (methodFilter !== 'all' && s.paymentMethod !== methodFilter) return false;
      if (!q) return true;
      return (
        s.invoiceNo.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [sales, search, dateFilter, methodFilter]);

  const activeSales = filtered.filter((s) => s.status === 'completed');
  const totalSalesAmount = activeSales.reduce((sum, s) => sum + s.total, 0);
  const totalDueAmount = activeSales.reduce((sum, s) => sum + s.dueAmount, 0);

  const handleVoid = async (sale: Sale) => {
    if (!user || voiding) return;
    setVoiding(true);
    try {
      await voidSale(user.uid, sale, products, customers);
      setVoidConfirmId(null);
      await refreshData();
      notify(`রসিদ ${sale.invoiceNo} বাতিল ও স্টক ফেরত দেওয়া হয়েছে`);
    } catch {
      notify('রসিদ বাতিল করা যায়নি', 'error');
    } finally {
      setVoiding(false);
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['রসিদ নং', 'তারিখ', 'ক্রেতা', 'মাধ্যম', 'মোট বিল', 'পরিশোধ', 'বাকি', 'অবস্থা'],
      ...filtered.map((s) => [
        s.invoiceNo,
        s.dateKey,
        s.customerName,
        PAYMENT_METHOD_LABELS[s.paymentMethod],
        s.total,
        s.paidAmount,
        s.dueAmount,
        s.status === 'completed' ? 'সম্পন্ন' : 'বাতিল',
      ]),
    ];
    downloadCsv('sales-history.csv', rows);
    notify('বিক্রয়ের ইতিহাস ডাউনলোড হয়েছে');
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto w-full space-y-5 pb-24 lg:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-normal text-ink">বিক্রয়ের ইতিহাস ও রসিদ</h1>
          <p className="text-sm text-ink-muted mt-0.5 tabular-nums">
            {formatNum(activeSales.length, useBanglaDigits)}টি কার্যকর বিল · মোট বিক্রি{' '}
            {formatMoney(totalSalesAmount, useBanglaDigits)} · বাকি{' '}
            {formatMoney(totalDueAmount, useBanglaDigits)}
          </p>
        </div>

        {filtered.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-line bg-surface text-sm text-ink hover:bg-surface-muted inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>CSV ডাউনলোড</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="relative sm:col-span-6">
          <Search className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="রসিদ নং, ক্রেতা বা পণ্যের নাম লিখুন..."
            className="w-full min-h-[42px] pl-10 pr-4 rounded-lg border border-line bg-surface text-sm text-ink focus:outline-none focus:border-brand"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="sm:col-span-3 min-h-[42px] px-3 rounded-lg border border-line bg-surface text-sm text-ink focus:outline-none focus:border-brand"
        />
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value as 'all' | PaymentMethod)}
          className="sm:col-span-3 min-h-[42px] px-3 rounded-lg border border-line bg-surface text-sm text-ink focus:outline-none focus:border-brand"
        >
          <option value="all">সব মাধ্যম</option>
          {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {sales.length === 0 ? (
        <div className="bg-surface border border-line rounded-xl p-10 text-center">
          <Receipt className="w-10 h-10 text-brand mx-auto mb-3" />
          <h2 className="text-lg font-medium text-ink mb-2">এখনো কোনো বিক্রয় হয়নি</h2>
          <p className="text-sm text-ink-muted">
            বিক্রয় পাতা থেকে প্রথম বিল সম্পন্ন করলে এখানে সব রসিদ দেখা যাবে।
          </p>
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-xl divide-y divide-line overflow-hidden">
          {filtered.map((sale) => {
            const isVoid = sale.status === 'voided';
            return (
              <div
                key={sale.id}
                className={`p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isVoid ? 'opacity-65 bg-canvas/50' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-medium text-ink">
                      {sale.invoiceNo}
                    </span>
                    <span className="text-ink-soft" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-sm text-ink truncate">{sale.customerName}</span>
                    {isVoid && (
                      <span className="text-xs text-danger font-medium">· বাতিলকৃত</span>
                    )}
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                    {formatDateTimeBn(sale.createdAt, useBanglaDigits)} ·{' '}
                    {PAYMENT_METHOD_LABELS[sale.paymentMethod]} ·{' '}
                    {formatNum(sale.items.length, useBanglaDigits)}টি আইটেম
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="sm:text-right">
                    <p
                      className={`text-base font-semibold font-ui tabular-nums ${
                        isVoid ? 'line-through text-ink-soft' : 'text-ink'
                      }`}
                    >
                      {formatMoney(sale.total, useBanglaDigits)}
                    </p>
                    {!isVoid && sale.dueAmount > 0 && (
                      <p className="text-xs text-danger tabular-nums">
                        বাকি {formatMoney(sale.dueAmount, useBanglaDigits)}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onViewReceipt(sale)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-line bg-canvas text-xs text-ink hover:bg-surface-muted inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>রসিদ</span>
                    </button>

                    {!isVoid &&
                      (voidConfirmId === sale.id ? (
                        <button
                          type="button"
                          onClick={() => void handleVoid(sale)}
                          disabled={voiding}
                          className="min-h-[38px] px-3 rounded-lg bg-danger text-white text-xs font-medium cursor-pointer"
                        >
                          বাতিল নিশ্চিত
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setVoidConfirmId(sale.id)}
                          title="বিক্রয় বাতিল করে স্টক ফেরত দিন"
                          aria-label="বাতিল ও স্টক ফেরত"
                          className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg border border-line text-ink-soft hover:text-danger hover:bg-danger-soft cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-muted">
              এই ফিল্টারে কোনো রসিদ পাওয়া যায়নি
            </p>
          )}
        </div>
      )}
    </div>
  );
}
