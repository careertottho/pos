import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../firebase';
import { fetchOrCreateStoreProfile, fetchStoreData } from '../services/posService';
import type { Customer, DuePayment, Expense, Product, Sale, StoreProfile } from '../types';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  user: User | null;
  authReady: boolean;
  dataLoading: boolean;
  profile: StoreProfile | null;
  products: Product[];
  customers: Customer[];
  sales: Sale[];
  duePayments: DuePayment[];
  expenses: Expense[];
  useBanglaDigits: boolean;
  toasts: ToastMessage[];
  signInError: string;
  signingIn: boolean;
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: number) => void;
  handleSignIn: () => Promise<void>;
  handleSignOut: () => Promise<void>;
  refreshData: () => Promise<void>;
  setProfileLocal: (next: StoreProfile) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState('');

  const [profile, setProfile] = useState<StoreProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [duePayments, setDuePayments] = useState<DuePayment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (text: string, tone: 'success' | 'error' | 'info' = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadAllForUser = useCallback(
    async (activeUser: User) => {
      setDataLoading(true);
      try {
        const [storeProfile, bundle] = await Promise.all([
          fetchOrCreateStoreProfile(activeUser.uid, activeUser.displayName || 'দোকানদার'),
          fetchStoreData(activeUser.uid),
        ]);
        setProfile(storeProfile);
        setProducts(bundle.products);
        setCustomers(bundle.customers);
        setSales(bundle.sales);
        setDuePayments(bundle.duePayments);
        setExpenses(bundle.expenses);
      } catch (err) {
        console.error('Failed to load store data:', err);
        notify('তথ্য লোড করতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।', 'error');
      } finally {
        setDataLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadAllForUser(nextUser);
      } else {
        setProfile(null);
        setProducts([]);
        setCustomers([]);
        setSales([]);
        setDuePayments([]);
        setExpenses([]);
      }
    });
    return unsub;
  }, [loadAllForUser]);

  const handleSignIn = useCallback(async () => {
    setSignInError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setSignInError('সাইন-ইন উইন্ডো বন্ধ করা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
      } else if (msg.includes('unauthorized-domain')) {
        setSignInError(
          'এই ডোমেইনটি Firebase Console → Authentication → Authorized domains-এ যুক্ত করুন।'
        );
      } else {
        setSignInError('গুগল দিয়ে লগইন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const refreshData = useCallback(async () => {
    if (!user) return;
    await loadAllForUser(user);
  }, [user, loadAllForUser]);

  return (
    <StoreContext.Provider
      value={{
        user,
        authReady,
        dataLoading,
        profile,
        products,
        customers,
        sales,
        duePayments,
        expenses,
        useBanglaDigits: profile?.useBanglaDigits ?? true,
        toasts,
        signInError,
        signingIn,
        notify,
        dismissToast,
        handleSignIn,
        handleSignOut,
        refreshData,
        setProfileLocal: setProfile,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
