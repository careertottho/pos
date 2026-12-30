import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { PAYMENT_METHOD_LABELS, type NavTab, type PaymentMethod } from '../types';
import {
  formatMoney,
  formatNum,
  formatShortDate,
  getTodayDateKey,
} from '../utils/format';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
}

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const { products, customers, sales, expenses, duePayments, useBanglaDigits } =
    useStore();

  const today = getTodayDateKey();

  const summary = useMemo(() => {
    const validSales = sales.filter((s) => s.status === 'completed');
    const todaySales = validSales.filter((s) => s.dateKey === today);
    const todayRevenue = todaySales.reduce((sum, s) => sum + s.total, 0);
    const todayGrossProfit = todaySales.reduce(
      (sum, s) => sum + (s.subtotal - s.discount - s.totalCost),
      0
    );
    const todayExpenses = expenses
      .filter((e) => e.dateKey === today && e.entryType === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);
    const todayDueCollection = duePayments
      .filter((p) => p.dateKey === today)
      .reduce((sum, p) => sum + p.amount, 0);
    const totalDueReceivable = customers.reduce((sum, c) => sum + c.dueAmount, 0);

    // Last 7 days bar chart data
    const chartData: { dateKey: string; label: string; sales: number; profit: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${day}`;
      const daySales = validSales.filter((s) => s.dateKey === key);
      chartData.push({
        dateKey: key,
        label: formatShortDate(key, useBanglaDigits),
        sales: Math.round(daySales.reduce((sum, s) => sum + s.total, 0)),
        profit: Math.round(
          daySales.reduce((sum, s) => sum + (s.subtotal - s.discount - s.totalCost), 0)
        ),
      });
    }

    // Payment method breakdown
    const methodTotals: Record<PaymentMethod, number> = {
      cash: 0,
      bkash: 0,
      nagad: 0,
      rocket: 0,
      baki: 0,
    };
    for (const s of validSales) {
      methodTotals[s.paymentMethod] += s.total;
    }

    // Top selling products
    const productStats = new Map<string, { name: string; qty: number; revenue: number; unit: string }>();
    for (const s of validSales) {
      for (const item of s.items) {
        const cur = productStats.get(item.productId) || {
          name: item.name,
          qty: 0,
          revenue: 0,
          unit: item.unit,
        };
        cur.qty += item.qty;
        cur.revenue += item.subtotal;
        productStats.set(item.productId, cur);
      }
    }
    const topProducts = Array.from(productStats.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const lowStockProducts = products
      .filter((p) => p.stock <= p.lowStockAlert)
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 6);

    return {
      todayInvoiceCount: todaySales.length,
      todayRevenue,
      todayNetProfit: todayGrossProfit - todayExpenses,
      todayExpenses,
      todayDueCollection,
      totalDueReceivable,
      totalRevenueAll: validSales.reduce((sum, s) => sum + s.total, 0),
      chartData,
      methodTotals,
      topProducts,
      lowStockProducts,
    };
  }, [sales, expenses, duePayments, customers, products, today, useBanglaDigits]);

  const maxMethodTotal = Math.max(1, ...Object.values(summary.methodTotals));

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto w-full space-y-6 pb-24 lg:pb-8">
      <div>
        <h1 className="text-2xl font-normal text-ink">ব্যবসার সারসংক্ষেপ ও রিপোর্ট</h1>
        <p className="text-sm text-ink-muted mt-0.5">
          আজকের হিসাব ({formatShortDate(today, useBanglaDigits)}) · সর্বমোট বিক্রি{' '}
          {formatMoney(summary.totalRevenueAll, useBanglaDigits)}
        </p>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-surface border border-line rounded-xl p-4 sm:p-5">
          <p className="text-xs text-ink-muted">আজকের বিক্রয়</p>
          <p className="text-2xl font-semibold font-ui tabular-nums text-brand mt-1.5">
            {formatMoney(summary.todayRevenue, useBanglaDigits)}
          </p>
          <p className="text-xs text-ink-soft mt-1 tabular-nums">
            {formatNum(summary.todayInvoiceCount, useBanglaDigits)}টি বিল সম্পন্ন
          </p>
        </div>

        <div className="bg-surface border border-line rounded-xl p-4 sm:p-5">
          <p className="text-xs text-ink-muted">আজকের নিট লাভ</p>
          <p
            className={`text-2xl font-semibold font-ui tabular-nums mt-1.5 ${
              summary.todayNetProfit >= 0 ? 'text-accent' : 'text-danger'
            }`}
          >
            {formatMoney(summary.todayNetProfit, useBanglaDigits)}
          </p>
          <p className="text-xs text-ink-soft mt-1 tabular-nums">
            খরচ বাদে ({formatMoney(summary.todayExpenses, useBanglaDigits)})
          </p>
        </div>

        <div className="bg-surface border border-line rounded-xl p-4 sm:p-5">
          <p className="text-xs text-ink-muted">মোট পাওনা বাকি</p>
          <p className="text-2xl font-semibold font-ui tabular-nums text-danger mt-1.5">
            {formatMoney(summary.totalDueReceivable, useBanglaDigits)}
          </p>
          <p className="text-xs text-ink-soft mt-1 tabular-nums">
            আজ আদায় {formatMoney(summary.todayDueCollection, useBanglaDigits)}
          </p>
        </div>

        <div className="bg-surface border border-line rounded-xl p-4 sm:p-5">
          <p className="text-xs text-ink-muted">কম স্টক পণ্য</p>
          <p
            className={`text-2xl font-semibold font-ui tabular-nums mt-1.5 ${
              summary.lowStockProducts.length > 0 ? 'text-warn' : 'text-ink'
            }`}
          >
            {formatNum(summary.lowStockProducts.length, useBanglaDigits)}টি
          </p>
          <p className="text-xs text-ink-soft mt-1 tabular-nums">
            মোট {formatNum(products.length, useBanglaDigits)}টি পণ্যের মধ্যে
          </p>
        </div>
      </div>

      {/* 7-Day Chart + Payment Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-surface border border-line rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-medium text-ink">গত ৭ দিনের বিক্রয় ও লাভ</h2>
            <span className="text-xs text-ink-soft">টাকায় (৳)</span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.chartData}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E2D9" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#5A605C', fontSize: 12 }}
                  axisLine={{ stroke: '#E5E2D9' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#5A605C', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatMoney(Number(value) || 0, useBanglaDigits),
                    name === 'sales' ? 'বিক্রয়' : 'মোট লাভ',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E2D9',
                    borderRadius: 8,
                    fontSize: 13,
                  }}
                />
                <Bar dataKey="sales" fill="#14532D" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Bar dataKey="profit" fill="#65A30D" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-surface border border-line rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-medium text-ink mb-4">পেমেন্ট মাধ্যম অনুযায়ী বিক্রি</h2>
            <div className="space-y-3.5">
              {(Object.entries(summary.methodTotals) as [PaymentMethod, number][]).map(
                ([method, amount]) => {
                  const pct = Math.min(100, Math.round((amount / maxMethodTotal) * 100));
                  return (
                    <div key={method} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-ink-muted">{PAYMENT_METHOD_LABELS[method]}</span>
                        <span className="font-semibold font-ui tabular-nums text-ink">
                          {formatMoney(amount, useBanglaDigits)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            method === 'baki' ? 'bg-danger' : 'bg-brand'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Top Selling + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-surface border border-line rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
            <h2 className="text-base font-medium text-ink">সর্বাধিক বিক্রিত পণ্য</h2>
            <button
              type="button"
              onClick={() => onNavigate('sales')}
              className="text-xs text-brand hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>সব বিল</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {summary.topProducts.length === 0 ? (
            <p className="p-6 text-sm text-ink-muted text-center">
              এখনো কোনো বিক্রয়ের তথ্য নেই
            </p>
          ) : (
            <div className="divide-y divide-line">
              {summary.topProducts.map((p, idx) => (
                <div
                  key={`${p.name}-${idx}`}
                  className="px-5 py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-ink truncate">
                      {formatNum(idx + 1, useBanglaDigits)}. {p.name}
                    </p>
                    <p className="text-xs text-ink-soft tabular-nums">
                      বিক্রিত: {formatNum(p.qty, useBanglaDigits)} {p.unit}
                    </p>
                  </div>
                  <span className="font-semibold font-ui tabular-nums text-brand shrink-0">
                    {formatMoney(p.revenue, useBanglaDigits)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-surface border border-line rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
            <h2 className="text-base font-medium text-ink">কম স্টক সতর্কতা</h2>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="text-xs text-brand hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>স্টক দেখুন</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {summary.lowStockProducts.length === 0 ? (
            <p className="p-6 text-sm text-ink-muted text-center">
              সব পণ্যের পর্যাপ্ত স্টক রয়েছে
            </p>
          ) : (
            <div className="divide-y divide-line">
              {summary.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-ink truncate">{p.name}</p>
                    <p className="text-xs text-ink-soft">{p.category}</p>
                  </div>
                  <span
                    className={`font-semibold tabular-nums shrink-0 ${
                      p.stock <= 0 ? 'text-danger' : 'text-warn'
                    }`}
                  >
                    {p.stock <= 0
                      ? 'স্টক শেষ'
                      : `${formatNum(p.stock, useBanglaDigits)} ${p.unit}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
