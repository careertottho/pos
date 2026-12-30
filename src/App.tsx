import { useState } from 'react';
import {
  ShoppingCart,
  Package,
  Users,
  Receipt,
  Wallet,
  BarChart3,
  Settings,
  Store,
  RefreshCw,
  Menu,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './contexts/StoreContext';
import { LoginView } from './components/LoginView';
import { PosView } from './components/PosView';
import { ProductsView } from './components/ProductsView';
import { CustomersView } from './components/CustomersView';
import { SalesHistoryView } from './components/SalesHistoryView';
import { ExpensesView } from './components/ExpensesView';
import { DashboardView } from './components/DashboardView';
import { SettingsView } from './components/SettingsView';
import { ReceiptModal } from './components/ReceiptModal';
import { ToastContainer } from './components/Toast';
import type { NavTab, Sale } from './types';

interface NavItem {
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: typeof ShoppingCart;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'pos', label: 'বিক্রয় (পিওএস)', shortLabel: 'বিক্রি', icon: ShoppingCart },
  { id: 'products', label: 'পণ্য ও স্টক', shortLabel: 'পণ্য', icon: Package },
  { id: 'customers', label: 'বাকি খাতা', shortLabel: 'বাকি', icon: Users },
  { id: 'sales', label: 'বিক্রয়ের ইতিহাস', shortLabel: 'রসিদ', icon: Receipt },
  { id: 'expenses', label: 'খরচ ও ক্রয়', shortLabel: 'খরচ', icon: Wallet },
  { id: 'dashboard', label: 'রিপোর্ট', shortLabel: 'রিপোর্ট', icon: BarChart3 },
  { id: 'settings', label: 'সেটিংস', shortLabel: 'সেটিংস', icon: Settings },
];

const MOBILE_PRIMARY_TABS: NavTab[] = ['pos', 'products', 'customers', 'sales'];

function PosShell() {
  const { user, authReady, dataLoading, profile, refreshData } = useStore();
  const [activeTab, setActiveTab] = useState<NavTab>('pos');
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-6 text-ink-muted">
        <Store className="w-8 h-8 text-brand mb-3" />
        <p className="text-sm">মুদি খাতা লোড হচ্ছে...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const storeTitle = profile?.storeName || 'মুদি খাতা';
  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab);

  const navigateTo = (tab: NavTab) => {
    setActiveTab(tab);
    setMoreMenuOpen(false);
  };

  const secondaryTabs = NAV_ITEMS.filter(
    (n) => !MOBILE_PRIMARY_TABS.includes(n.id)
  );
  const isSecondaryActive = secondaryTabs.some((n) => n.id === activeTab);

  return (
    <div className="min-h-screen h-[100dvh] bg-canvas text-ink flex flex-col md:flex-row overflow-hidden">
      {/* Desktop / Tablet Sidebar */}
      <aside className="hidden md:flex w-[76px] lg:w-[232px] bg-surface border-r border-line flex-col shrink-0 no-print">
        <div className="h-16 px-4 lg:px-5 border-b border-line flex items-center gap-2.5 shrink-0">
          <Store className="w-5 h-5 text-brand shrink-0 mx-auto lg:mx-0" />
          <span className="hidden lg:block text-lg font-semibold text-brand truncate">
            {storeTitle}
          </span>
        </div>

        <nav className="flex-1 p-2.5 lg:p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                title={item.label}
                className={`w-full min-h-[44px] px-3 py-2.5 rounded-lg flex items-center justify-center lg:justify-start gap-3 text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-brand text-white font-medium'
                    : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="hidden lg:inline truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-line shrink-0">
          <button
            type="button"
            onClick={() => void refreshData()}
            disabled={dataLoading}
            title="তথ্য রিফ্রেশ করুন"
            className="w-full min-h-[40px] px-3 rounded-lg border border-line bg-canvas text-xs text-ink-muted hover:text-ink hover:bg-surface-muted flex items-center justify-center lg:justify-start gap-2 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${dataLoading ? 'animate-spin' : ''}`} />
            <span className="hidden lg:inline">
              {dataLoading ? 'সিঙ্ক হচ্ছে...' : 'রিফ্রেশ করুন'}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        {/* Compact Mobile Top Header (52px) */}
        <header className="md:hidden h-[52px] px-4 bg-surface border-b border-line flex items-center justify-between gap-3 shrink-0 no-print">
          <span className="text-base font-semibold text-brand truncate">
            {currentNav?.id === 'pos' ? storeTitle : currentNav?.label}
          </span>
          <button
            type="button"
            onClick={() => void refreshData()}
            disabled={dataLoading}
            aria-label="রিফ্রেশ করুন"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${dataLoading ? 'animate-spin' : ''}`} />
          </button>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 min-h-0 overflow-y-auto flex flex-col">
          {activeTab === 'pos' && (
            <PosView
              onNavigate={navigateTo}
              onSaleComplete={(sale) => setReceiptSale(sale)}
            />
          )}
          {activeTab === 'products' && <ProductsView />}
          {activeTab === 'customers' && <CustomersView />}
          {activeTab === 'sales' && (
            <SalesHistoryView onViewReceipt={(sale) => setReceiptSale(sale)} />
          )}
          {activeTab === 'expenses' && <ExpensesView />}
          {activeTab === 'dashboard' && <DashboardView onNavigate={navigateTo} />}
          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (60px) */}
      <nav
        aria-label="প্রধান মেনু"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-line grid grid-cols-5 h-[60px] pb-safe no-print"
      >
        {MOBILE_PRIMARY_TABS.map((tabId) => {
          const item = NAV_ITEMS.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const active = activeTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => navigateTo(tabId)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
                active ? 'text-brand font-medium' : 'text-ink-muted'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] leading-none">{item.shortLabel}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreMenuOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
            isSecondaryActive ? 'text-brand font-medium' : 'text-ink-muted'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[11px] leading-none">আরও</span>
        </button>
      </nav>

      {/* Mobile "More" Drawer */}
      {moreMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/45 flex flex-col justify-end no-print"
          onClick={() => setMoreMenuOpen(false)}
        >
          <div
            className="bg-surface rounded-t-2xl p-4 pb-8 space-y-2 animate-soft-reveal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-line">
              <span className="text-base font-medium text-ink">আরও অপশন</span>
              <button
                type="button"
                onClick={() => setMoreMenuOpen(false)}
                className="p-2 text-ink-muted cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {secondaryTabs.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full min-h-[48px] px-4 rounded-xl flex items-center gap-3 text-base cursor-pointer ${
                    active ? 'bg-brand-soft text-brand font-medium' : 'text-ink hover:bg-canvas'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <ReceiptModal sale={receiptSale} onClose={() => setReceiptSale(null)} />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <PosShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
