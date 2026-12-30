import { Printer, Copy, X, Check } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../contexts/StoreContext';
import { PAYMENT_METHOD_LABELS, type Sale } from '../types';
import { formatDateTimeBn, formatMoney, formatNum } from '../utils/format';

interface ReceiptModalProps {
  sale: Sale | null;
  onClose: () => void;
}

export function ReceiptModal({ sale, onClose }: ReceiptModalProps) {
  const { profile, useBanglaDigits, notify } = useStore();
  const [copied, setCopied] = useState(false);

  if (!sale) return null;

  const storeName = profile?.storeName || 'আমার মুদি দোকান';
  const handlePrint = () => {
    window.print();
  };

  const handleCopyText = async () => {
    const lines = [
      storeName,
      profile?.address || '',
      profile?.phone ? `ফোন: ${profile.phone}` : '',
      `রসিদ নং: ${sale.invoiceNo}`,
      `তারিখ: ${formatDateTimeBn(sale.createdAt, useBanglaDigits)}`,
      `ক্রেতা: ${sale.customerName}`,
      '------------------------',
      ...sale.items.map(
        (i) =>
          `${i.name} (${formatNum(i.qty, useBanglaDigits)} ${i.unit}) = ${formatMoney(
            i.subtotal,
            useBanglaDigits
          )}`
      ),
      '------------------------',
      `সাবটোটাল: ${formatMoney(sale.subtotal, useBanglaDigits)}`,
      sale.discount > 0 ? `ছাড়: -${formatMoney(sale.discount, useBanglaDigits)}` : '',
      sale.vatAmount > 0 ? `ভ্যাট: ${formatMoney(sale.vatAmount, useBanglaDigits)}` : '',
      `সর্বমোট: ${formatMoney(sale.total, useBanglaDigits)}`,
      `পরিশোধিত (${PAYMENT_METHOD_LABELS[sale.paymentMethod]}): ${formatMoney(
        sale.paidAmount,
        useBanglaDigits
      )}`,
      sale.dueAmount > 0 ? `বাকি: ${formatMoney(sale.dueAmount, useBanglaDigits)}` : '',
      sale.changeAmount > 0 ? `ফেরত: ${formatMoney(sale.changeAmount, useBanglaDigits)}` : '',
      '',
      profile?.receiptFooter || 'কেনাকাটার জন্য ধন্যবাদ!',
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      notify('রসিদের বিবরণ কপি হয়েছে');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      notify('কপি করা যায়নি', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="বিক্রয় রসিদ"
    >
      <div className="bg-surface border border-line rounded-xl w-full max-w-sm max-h-[92vh] flex flex-col overflow-hidden shadow-xl animate-soft-reveal">
        <div className="flex items-center justify-between px-4 py-3 border-b border-line no-print">
          <h2 className="text-base font-medium text-ink">বিক্রয় রসিদ</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-surface-muted text-ink-muted cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 flex-1 bg-white">
          <div id="printable-receipt" className="text-[#111111] text-sm">
            <div className="text-center pb-3 border-b border-dashed border-neutral-400">
              <h3 className="text-lg font-semibold leading-snug">{storeName}</h3>
              {profile?.address && (
                <p className="text-xs text-neutral-600 mt-0.5">{profile.address}</p>
              )}
              {profile?.phone && (
                <p className="text-xs text-neutral-600 font-mono tabular-nums mt-0.5">
                  মোবাইল: {profile.phone}
                </p>
              )}
              {sale.status === 'voided' && (
                <p className="mt-2 text-xs font-semibold text-danger border border-danger inline-block px-2 py-0.5 rounded">
                  বাতিলকৃত রসিদ
                </p>
              )}
            </div>

            <div className="py-2.5 border-b border-dashed border-neutral-400 text-xs space-y-1">
              <div className="flex justify-between gap-2">
                <span className="text-neutral-600">রসিদ নং:</span>
                <span className="font-mono tabular-nums font-medium">{sale.invoiceNo}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-neutral-600">তারিখ:</span>
                <span className="tabular-nums">
                  {formatDateTimeBn(sale.createdAt, useBanglaDigits)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-neutral-600">ক্রেতা:</span>
                <span className="truncate max-w-[180px]">{sale.customerName}</span>
              </div>
            </div>

            <table className="w-full text-xs my-2.5">
              <thead>
                <tr className="border-b border-neutral-300 text-neutral-600">
                  <th className="text-left py-1 font-medium">পণ্য</th>
                  <th className="text-right py-1 font-medium">পরিমাণ</th>
                  <th className="text-right py-1 font-medium">দর</th>
                  <th className="text-right py-1 font-medium">মোট</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {sale.items.map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`}>
                    <td className="py-1.5 pr-2 leading-snug">{item.name}</td>
                    <td className="py-1.5 text-right whitespace-nowrap tabular-nums">
                      {formatNum(item.qty, useBanglaDigits)} {item.unit}
                    </td>
                    <td className="py-1.5 text-right whitespace-nowrap tabular-nums">
                      {formatNum(item.sellPrice, useBanglaDigits)}
                    </td>
                    <td className="py-1.5 text-right whitespace-nowrap tabular-nums font-medium">
                      {formatNum(item.subtotal, useBanglaDigits)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="pt-2.5 border-t border-dashed border-neutral-400 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-neutral-600">সাবটোটাল</span>
                <span className="tabular-nums">
                  {formatMoney(sale.subtotal, useBanglaDigits)}
                </span>
              </div>
              {sale.discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-neutral-600">ছাড়</span>
                  <span className="tabular-nums">
                    -{formatMoney(sale.discount, useBanglaDigits)}
                  </span>
                </div>
              )}
              {sale.vatAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-neutral-600">ভ্যাট</span>
                  <span className="tabular-nums">
                    {formatMoney(sale.vatAmount, useBanglaDigits)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm font-semibold pt-1.5 border-t border-neutral-300">
                <span>সর্বমোট বিল</span>
                <span className="tabular-nums">{formatMoney(sale.total, useBanglaDigits)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-neutral-600">
                  পরিশোধ ({PAYMENT_METHOD_LABELS[sale.paymentMethod]})
                </span>
                <span className="tabular-nums">
                  {formatMoney(sale.paidAmount, useBanglaDigits)}
                </span>
              </div>
              {sale.changeAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-neutral-600">ফেরত টাকা</span>
                  <span className="tabular-nums">
                    {formatMoney(sale.changeAmount, useBanglaDigits)}
                  </span>
                </div>
              )}
              {sale.dueAmount > 0 && (
                <div className="flex justify-between font-semibold">
                  <span>বাকি টাকা</span>
                  <span className="tabular-nums">
                    {formatMoney(sale.dueAmount, useBanglaDigits)}
                  </span>
                </div>
              )}
            </div>

            {sale.note && (
              <p className="text-xs text-neutral-600 mt-2.5 pt-2 border-t border-neutral-200">
                নোট: {sale.note}
              </p>
            )}

            <p className="text-center text-xs text-neutral-600 mt-4 pt-3 border-t border-dashed border-neutral-400">
              {profile?.receiptFooter || 'কেনাকাটার জন্য ধন্যবাদ! আবার আসবেন।'}
            </p>
          </div>
        </div>

        <div className="p-3.5 border-t border-line bg-surface flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => void handleCopyText()}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-line text-ink text-sm font-medium hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4 text-accent" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'কপি হয়েছে' : 'টেক্সট কপি'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>প্রিন্ট করুন</span>
          </button>
        </div>
      </div>
    </div>
  );
}
