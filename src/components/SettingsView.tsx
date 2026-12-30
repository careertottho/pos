import { useEffect, useState } from 'react';
import { Download, LogOut, PackagePlus, Save } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { importStarterCatalog, updateStoreProfile } from '../services/posService';
import { formatNum, safeNumber } from '../utils/format';

export function SettingsView() {
  const {
    user,
    profile,
    products,
    customers,
    sales,
    duePayments,
    expenses,
    useBanglaDigits,
    notify,
    refreshData,
    handleSignOut,
    setProfileLocal,
  } = useStore();

  const [storeName, setStoreName] = useState(profile?.storeName || '');
  const [ownerName, setOwnerName] = useState(profile?.ownerName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [receiptFooter, setReceiptFooter] = useState(profile?.receiptFooter || '');
  const [vatPercent, setVatPercent] = useState(String(profile?.vatPercent ?? 0));
  const [lowStockDefault, setLowStockDefault] = useState(
    String(profile?.lowStockDefault ?? 5)
  );
  const [banglaDigits, setBanglaDigits] = useState(profile?.useBanglaDigits ?? true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setStoreName(profile.storeName);
    setOwnerName(profile.ownerName);
    setPhone(profile.phone);
    setAddress(profile.address);
    setReceiptFooter(profile.receiptFooter);
    setVatPercent(String(profile.vatPercent));
    setLowStockDefault(String(profile.lowStockDefault));
    setBanglaDigits(profile.useBanglaDigits);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;
    setSaving(true);
    try {
      const patch = {
        storeName: storeName.trim() || 'আমার মুদি দোকান',
        ownerName,
        phone,
        address,
        receiptFooter,
        vatPercent: safeNumber(vatPercent, 0),
        lowStockDefault: safeNumber(lowStockDefault, 5),
        useBanglaDigits: banglaDigits,
      };
      await updateStoreProfile(user.uid, patch);
      if (profile) {
        setProfileLocal({ ...profile, ...patch });
      }
      notify('দোকানের সেটিংস সংরক্ষিত হয়েছে');
    } catch {
      notify('সেটিংস সংরক্ষণ করা যায়নি', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      store: profile,
      products,
      customers,
      sales,
      duePayments,
      expenses,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mudikhata-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('সম্পূর্ণ ব্যাকআপ ফাইল ডাউনলোড হয়েছে');
  };

  const handleImportStarter = async () => {
    if (!user || importing) return;
    setImporting(true);
    try {
      const count = await importStarterCatalog(user.uid);
      await refreshData();
      notify(`${formatNum(count, useBanglaDigits)}টি নমুনা পণ্য যোগ হয়েছে`);
    } catch {
      notify('নমুনা পণ্য যোগ করা যায়নি', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto w-full space-y-6 pb-24 lg:pb-8">
      <div>
        <h1 className="text-2xl font-normal text-ink">দোকানের সেটিংস ও ব্যাকআপ</h1>
        <p className="text-sm text-ink-muted mt-0.5">
          রসিদের তথ্য, সংখ্যার ধরন এবং আপনার অ্যাকাউন্ট পরিচালনা করুন।
        </p>
      </div>

      {/* Store Profile Form */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-4"
      >
        <h2 className="text-base font-medium text-ink pb-2 border-b border-line">
          দোকান ও রসিদের তথ্য
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs text-ink-muted mb-1">দোকানের নাম</label>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-xs text-ink-muted mb-1">মালিকের নাম</label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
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
          <div className="sm:col-span-2">
            <label className="block text-xs text-ink-muted mb-1">দোকানের ঠিকানা</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="বাজার / রোড / এলাকা"
              className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-ink-muted mb-1">রসিদের নিচের বার্তা</label>
            <input
              type="text"
              value={receiptFooter}
              onChange={(e) => setReceiptFooter(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-xs text-ink-muted mb-1">ডিফল্ট ভ্যাট (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              step="any"
              value={vatPercent}
              onChange={(e) => setVatPercent(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-xs text-ink-muted mb-1">কম স্টক সীমা</label>
            <input
              type="number"
              min="0"
              step="any"
              value={lowStockDefault}
              onChange={(e) => setLowStockDefault(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        {/* Bangla / English numerals toggle */}
        <div className="pt-2 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-ink">সংখ্যার ফরম্যাট</p>
            <p className="text-xs text-ink-muted">
              বাংলা সংখ্যা (১২৩) নাকি ইংরেজি সংখ্যা (123) দেখাবেন
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-surface-muted border border-line shrink-0">
            <button
              type="button"
              onClick={() => setBanglaDigits(true)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                banglaDigits ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
              }`}
            >
              ১২৩ (বাংলা)
            </button>
            <button
              type="button"
              onClick={() => setBanglaDigits(false)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                !banglaDigits ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
              }`}
            >
              123 (EN)
            </button>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[42px] px-5 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সেটিংস সংরক্ষণ করুন'}</span>
          </button>
        </div>
      </form>

      {/* Data Tools */}
      <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-medium text-ink pb-2 border-b border-line">
          ডাটা ব্যাকআপ ও নমুনা পণ্য
        </h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg border border-line bg-canvas text-sm text-ink hover:bg-surface-muted inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>JSON ব্যাকআপ ডাউনলোড</span>
          </button>
          <button
            type="button"
            onClick={() => void handleImportStarter()}
            disabled={importing}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg border border-brand text-brand bg-brand-soft text-sm font-medium hover:bg-brand hover:text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <PackagePlus className="w-4 h-4" />
            <span>{importing ? 'যোগ হচ্ছে...' : '১০টি নমুনা পণ্য যোগ করুন'}</span>
          </button>
        </div>
      </div>

      {/* Account & Sign Out */}
      <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">লগইন করা অ্যাকাউন্ট</p>
          <p className="text-xs text-ink-muted truncate mt-0.5">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="min-h-[42px] px-4 py-2 rounded-lg border border-danger text-danger bg-danger-soft text-sm font-medium hover:bg-danger hover:text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
          <span>লগআউট</span>
        </button>
      </div>
    </div>
  );
}
