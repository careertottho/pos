import type { Timestamp } from 'firebase/firestore';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function formatNum(
  value: number,
  useBangla = true,
  maxDecimals = 2
): string {
  const safe = Number.isFinite(value) ? value : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(safe);
  return useBangla ? toBanglaDigits(formatted) : formatted;
}

export function formatMoney(value: number, useBangla = true): string {
  const safe = Number.isFinite(value) ? value : 0;
  const rounded = Math.round(safe * 100) / 100;
  const hasDecimals = Math.abs(rounded % 1) > 0.001;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rounded);
  return `৳${useBangla ? toBanglaDigits(formatted) : formatted}`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toDateObj(value?: Timestamp | Date | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate();
  }
  return null;
}

export function formatDateTimeBn(
  value?: Timestamp | Date | null,
  useBangla = true
): string {
  const date = toDateObj(value);
  if (!date) return 'এইমাত্র';
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'অপরাহ্ন' : 'পূর্বাহ্ন';
  const h12 = String(hours % 12 || 12).padStart(2, '0');
  const raw = `${d}/${m}/${y} · ${h12}:${minutes} ${period}`;
  return useBangla ? toBanglaDigits(raw) : raw;
}

export function formatShortDate(dateKey: string, useBangla = true): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const months = [
    'জানু',
    'ফেব্রু',
    'মার্চ',
    'এপ্রিল',
    'মে',
    'জুন',
    'জুলাই',
    'আগস্ট',
    'সেপ্টে',
    'অক্টো',
    'নভে',
    'ডিসে',
  ];
  const day = Number(parts[2]);
  const monthIdx = Number(parts[1]) - 1;
  const label = `${day} ${months[monthIdx] || parts[1]}`;
  return useBangla ? toBanglaDigits(label) : label;
}

export function generateInvoiceNo(existingCount: number): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(Math.random() * 90) + 10);
  const seq = String(existingCount + 1).padStart(3, '0');
  return `MK-${yy}${mm}${dd}-${seq}${rand}`;
}

export function safeNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function downloadCsv(filename: string, rows: (string | number)[][]): void {
  const csvContent =
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((cell) => {
            const s = String(cell ?? '').replace(/"/g, '""');
            return `"${s}"`;
          })
          .join(',')
      )
      .join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
