import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { STARTER_GROCERY_ITEMS } from '../data/starterCatalog';
import type {
  CartItem,
  Customer,
  DuePayment,
  DuePaymentMethod,
  Expense,
  ExpenseType,
  PaymentMethod,
  Product,
  Sale,
  SaleItem,
  StoreProfile,
} from '../types';
import { clampStr, getTodayDateKey, safeNumber } from '../utils/format';

function storeRef(uid: string) {
  return doc(db, 'stores', uid);
}

function productsCol(uid: string) {
  return collection(db, 'stores', uid, 'products');
}

function customersCol(uid: string) {
  return collection(db, 'stores', uid, 'customers');
}

function salesCol(uid: string) {
  return collection(db, 'stores', uid, 'sales');
}

function duePaymentsCol(uid: string) {
  return collection(db, 'stores', uid, 'duePayments');
}

function expensesCol(uid: string) {
  return collection(db, 'stores', uid, 'expenses');
}

// ---------------------------------------------------------------------------
// Store Profile
// ---------------------------------------------------------------------------
export async function fetchOrCreateStoreProfile(
  uid: string,
  defaultOwnerName: string
): Promise<StoreProfile> {
  const path = `stores/${uid}`;
  try {
    const snap = await getDoc(storeRef(uid));
    if (snap.exists()) {
      return snap.data() as StoreProfile;
    }
    const newProfile: StoreProfile = {
      ownerId: uid,
      storeName: 'আমার মুদি দোকান',
      ownerName: clampStr(defaultOwnerName || 'দোকানদার', 100),
      phone: '',
      address: '',
      receiptFooter: 'কেনাকাটার জন্য ধন্যবাদ! আবার আসবেন।',
      vatPercent: 0,
      useBanglaDigits: true,
      lowStockDefault: 5,
    };
    await setDoc(storeRef(uid), {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateStoreProfile(
  uid: string,
  patch: Partial<
    Pick<
      StoreProfile,
      | 'storeName'
      | 'ownerName'
      | 'phone'
      | 'address'
      | 'receiptFooter'
      | 'vatPercent'
      | 'useBanglaDigits'
      | 'lowStockDefault'
    >
  >
): Promise<void> {
  const path = `stores/${uid}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.storeName !== undefined) {
      clean.storeName = clampStr(patch.storeName, 120) || 'আমার মুদি দোকান';
    }
    if (patch.ownerName !== undefined) clean.ownerName = clampStr(patch.ownerName, 100);
    if (patch.phone !== undefined) clean.phone = clampStr(patch.phone, 30);
    if (patch.address !== undefined) clean.address = clampStr(patch.address, 240);
    if (patch.receiptFooter !== undefined) {
      clean.receiptFooter = clampStr(patch.receiptFooter, 240);
    }
    if (patch.vatPercent !== undefined) {
      clean.vatPercent = Math.min(50, Math.max(0, safeNumber(patch.vatPercent)));
    }
    if (patch.useBanglaDigits !== undefined) {
      clean.useBanglaDigits = Boolean(patch.useBanglaDigits);
    }
    if (patch.lowStockDefault !== undefined) {
      clean.lowStockDefault = Math.min(10000, Math.max(0, safeNumber(patch.lowStockDefault, 5)));
    }
    await updateDoc(storeRef(uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Bounded Fetchers (Quota-Efficient One-Time Reads)
// ---------------------------------------------------------------------------
export async function fetchStoreData(uid: string) {
  const basePath = `stores/${uid}`;
  try {
    const [prodSnap, custSnap, salesSnap, paySnap, expSnap] = await Promise.all([
      getDocs(query(productsCol(uid), where('ownerId', '==', uid), limit(300))),
      getDocs(query(customersCol(uid), where('ownerId', '==', uid), limit(250))),
      getDocs(
        query(
          salesCol(uid),
          where('ownerId', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(200)
        )
      ),
      getDocs(
        query(
          duePaymentsCol(uid),
          where('ownerId', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(150)
        )
      ),
      getDocs(
        query(
          expensesCol(uid),
          where('ownerId', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(150)
        )
      ),
    ]);

    const products: Product[] = prodSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'bn'));

    const customers: Customer[] = custSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Customer, 'id'>) }))
      .sort((a, b) => b.dueAmount - a.dueAmount || a.name.localeCompare(b.name, 'bn'));

    const sales: Sale[] = salesSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Sale, 'id'>),
    }));

    const duePayments: DuePayment[] = paySnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<DuePayment, 'id'>),
    }));

    const expenses: Expense[] = expSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Expense, 'id'>),
    }));

    return { products, customers, sales, duePayments, expenses };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, basePath);
  }
}

// ---------------------------------------------------------------------------
// Products CRUD & Starter Import
// ---------------------------------------------------------------------------
export interface ProductInput {
  name: string;
  category: string;
  unit: string;
  sku: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  lowStockAlert: number;
  imageUrl?: string;
}

export async function createProduct(uid: string, input: ProductInput): Promise<string> {
  const newRef = doc(productsCol(uid));
  const path = `stores/${uid}/products/${newRef.id}`;
  try {
    await setDoc(newRef, {
      ownerId: uid,
      name: clampStr(input.name, 120),
      category: clampStr(input.category, 60) || 'অন্যান্য',
      unit: clampStr(input.unit, 30) || 'পিস',
      sku: clampStr(input.sku, 60),
      buyPrice: Math.min(10000000, Math.max(0, safeNumber(input.buyPrice))),
      sellPrice: Math.min(10000000, Math.max(0, safeNumber(input.sellPrice))),
      stock: Math.min(10000000, Math.max(-100000, safeNumber(input.stock))),
      lowStockAlert: Math.min(1000000, Math.max(0, safeNumber(input.lowStockAlert, 5))),
      imageUrl: clampStr(input.imageUrl || '', 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(
  uid: string,
  productId: string,
  input: ProductInput
): Promise<void> {
  const path = `stores/${uid}/products/${productId}`;
  try {
    await updateDoc(doc(productsCol(uid), productId), {
      name: clampStr(input.name, 120),
      category: clampStr(input.category, 60) || 'অন্যান্য',
      unit: clampStr(input.unit, 30) || 'পিস',
      sku: clampStr(input.sku, 60),
      buyPrice: Math.min(10000000, Math.max(0, safeNumber(input.buyPrice))),
      sellPrice: Math.min(10000000, Math.max(0, safeNumber(input.sellPrice))),
      stock: Math.min(10000000, Math.max(-100000, safeNumber(input.stock))),
      lowStockAlert: Math.min(1000000, Math.max(0, safeNumber(input.lowStockAlert, 5))),
      imageUrl: clampStr(input.imageUrl || '', 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adjustProductStock(
  uid: string,
  productId: string,
  delta: number
): Promise<void> {
  const path = `stores/${uid}/products/${productId}`;
  try {
    await updateDoc(doc(productsCol(uid), productId), {
      stock: increment(safeNumber(delta)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(uid: string, productId: string): Promise<void> {
  const path = `stores/${uid}/products/${productId}`;
  try {
    await deleteDoc(doc(productsCol(uid), productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importStarterCatalog(uid: string): Promise<number> {
  const path = `stores/${uid}/products`;
  try {
    const batch = writeBatch(db);
    for (const item of STARTER_GROCERY_ITEMS) {
      const ref = doc(productsCol(uid));
      batch.set(ref, {
        ownerId: uid,
        name: clampStr(item.name, 120),
        category: clampStr(item.category, 60),
        unit: clampStr(item.unit, 30),
        sku: clampStr(item.sku, 60),
        buyPrice: item.buyPrice,
        sellPrice: item.sellPrice,
        stock: item.stock,
        lowStockAlert: item.lowStockAlert,
        imageUrl: clampStr(item.imageUrl || '', 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return STARTER_GROCERY_ITEMS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Customers CRUD & Due Payment Ledger
// ---------------------------------------------------------------------------
export interface CustomerInput {
  name: string;
  phone: string;
  address: string;
  note: string;
  dueAmount?: number;
}

export async function createCustomer(uid: string, input: CustomerInput): Promise<string> {
  const ref = doc(customersCol(uid));
  const path = `stores/${uid}/customers/${ref.id}`;
  try {
    await setDoc(ref, {
      ownerId: uid,
      name: clampStr(input.name, 120),
      phone: clampStr(input.phone, 30),
      address: clampStr(input.address, 240),
      dueAmount: Math.min(100000000, Math.max(0, safeNumber(input.dueAmount, 0))),
      totalPurchase: 0,
      note: clampStr(input.note, 240),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCustomer(
  uid: string,
  customerId: string,
  input: Pick<CustomerInput, 'name' | 'phone' | 'address' | 'note'>
): Promise<void> {
  const path = `stores/${uid}/customers/${customerId}`;
  try {
    await updateDoc(doc(customersCol(uid), customerId), {
      name: clampStr(input.name, 120),
      phone: clampStr(input.phone, 30),
      address: clampStr(input.address, 240),
      note: clampStr(input.note, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomer(uid: string, customerId: string): Promise<void> {
  const path = `stores/${uid}/customers/${customerId}`;
  try {
    await deleteDoc(doc(customersCol(uid), customerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordDuePayment(
  uid: string,
  params: {
    customer: Customer;
    amount: number;
    method: DuePaymentMethod;
    note: string;
  }
): Promise<void> {
  const payRef = doc(duePaymentsCol(uid));
  const custRef = doc(customersCol(uid), params.customer.id);
  const path = `stores/${uid}/duePayments/${payRef.id}`;
  const cleanAmount = Math.min(
    Math.max(0, params.customer.dueAmount),
    Math.max(0, safeNumber(params.amount))
  );
  if (cleanAmount <= 0) return;

  try {
    const batch = writeBatch(db);
    batch.set(payRef, {
      ownerId: uid,
      customerId: params.customer.id,
      customerName: clampStr(params.customer.name, 120),
      amount: cleanAmount,
      method: params.method,
      note: clampStr(params.note, 240),
      dateKey: getTodayDateKey(),
      createdAt: serverTimestamp(),
    });
    const newDue = Math.max(0, Math.round((params.customer.dueAmount - cleanAmount) * 100) / 100);
    batch.update(custRef, {
      dueAmount: newDue,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDuePayment(uid: string, paymentId: string): Promise<void> {
  const path = `stores/${uid}/duePayments/${paymentId}`;
  try {
    await deleteDoc(doc(duePaymentsCol(uid), paymentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Sales Checkout & Void (Atomic Batched Writes)
// ---------------------------------------------------------------------------
export interface CheckoutPayload {
  invoiceNo: string;
  cart: CartItem[];
  discount: number;
  vatPercent: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  customer: Customer | null;
  note: string;
}

export async function completeSale(
  uid: string,
  payload: CheckoutPayload
): Promise<Sale> {
  const saleRef = doc(salesCol(uid));
  const path = `stores/${uid}/sales/${saleRef.id}`;

  const boundedCart = payload.cart.slice(0, 50);
  const items: SaleItem[] = boundedCart.map((item) => {
    const unitSell = Math.max(0, safeNumber(item.customPrice ?? item.product.sellPrice));
    const unitBuy = Math.max(0, safeNumber(item.product.buyPrice));
    const qty = Math.max(0.01, safeNumber(item.qty));
    const subtotal = Math.round(unitSell * qty * 100) / 100;
    return {
      productId: item.product.id,
      name: clampStr(item.product.name, 120),
      unit: clampStr(item.product.unit, 30),
      qty,
      buyPrice: unitBuy,
      sellPrice: unitSell,
      subtotal,
    };
  });

  const subtotal = Math.round(items.reduce((sum, i) => sum + i.subtotal, 0) * 100) / 100;
  const totalCost =
    Math.round(items.reduce((sum, i) => sum + i.buyPrice * i.qty, 0) * 100) / 100;
  const discount = Math.min(subtotal, Math.max(0, safeNumber(payload.discount)));
  const afterDiscount = Math.max(0, subtotal - discount);
  const vatAmount =
    Math.round(afterDiscount * (Math.max(0, safeNumber(payload.vatPercent)) / 100) * 100) / 100;
  const total = Math.round((afterDiscount + vatAmount) * 100) / 100;

  const rawPaid = Math.max(0, safeNumber(payload.paidAmount));
  const paidAmount = payload.paymentMethod === 'baki' ? Math.min(rawPaid, total) : rawPaid;
  const changeAmount =
    paidAmount > total ? Math.round((paidAmount - total) * 100) / 100 : 0;
  const dueAmount =
    total > paidAmount ? Math.round((total - paidAmount) * 100) / 100 : 0;
  const dateKey = getTodayDateKey();

  const saleDocData = {
    ownerId: uid,
    invoiceNo: clampStr(payload.invoiceNo, 40),
    items,
    subtotal,
    discount,
    vatAmount,
    total,
    totalCost,
    paidAmount,
    changeAmount,
    dueAmount,
    paymentMethod: payload.paymentMethod,
    customerId: payload.customer?.id || '',
    customerName: clampStr(payload.customer?.name || 'সাধারণ ক্রেতা', 120),
    note: clampStr(payload.note, 240),
    status: 'completed' as const,
    dateKey,
  };

  try {
    const batch = writeBatch(db);
    batch.set(saleRef, {
      ...saleDocData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Decrement product stocks atomically
    for (const item of items) {
      batch.update(doc(productsCol(uid), item.productId), {
        stock: increment(-item.qty),
        updatedAt: serverTimestamp(),
      });
    }

    // Update customer purchase total & credit due atomically
    if (payload.customer) {
      const custRef = doc(customersCol(uid), payload.customer.id);
      batch.update(custRef, {
        dueAmount: Math.max(
          0,
          Math.round((payload.customer.dueAmount + dueAmount) * 100) / 100
        ),
        totalPurchase: Math.round((payload.customer.totalPurchase + total) * 100) / 100,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      id: saleRef.id,
      ...saleDocData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function voidSale(
  uid: string,
  sale: Sale,
  products: Product[],
  customers: Customer[]
): Promise<void> {
  if (sale.status === 'voided') return;
  const path = `stores/${uid}/sales/${sale.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(salesCol(uid), sale.id), {
      status: 'voided',
      updatedAt: serverTimestamp(),
    });

    // Restore stock for products that still exist
    const prodIds = new Set(products.map((p) => p.id));
    for (const item of sale.items) {
      if (prodIds.has(item.productId)) {
        batch.update(doc(productsCol(uid), item.productId), {
          stock: increment(item.qty),
          updatedAt: serverTimestamp(),
        });
      }
    }

    // Revert customer due/purchase if linked customer still exists
    if (sale.customerId) {
      const customer = customers.find((c) => c.id === sale.customerId);
      if (customer) {
        batch.update(doc(customersCol(uid), customer.id), {
          dueAmount: Math.max(0, Math.round((customer.dueAmount - sale.dueAmount) * 100) / 100),
          totalPurchase: Math.max(
            0,
            Math.round((customer.totalPurchase - sale.total) * 100) / 100
          ),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Expenses & Wholesale Purchases
// ---------------------------------------------------------------------------
export interface ExpenseInput {
  title: string;
  category: string;
  entryType: ExpenseType;
  amount: number;
  supplier: string;
  note: string;
  dateKey?: string;
}

export async function createExpense(uid: string, input: ExpenseInput): Promise<string> {
  const ref = doc(expensesCol(uid));
  const path = `stores/${uid}/expenses/${ref.id}`;
  try {
    await setDoc(ref, {
      ownerId: uid,
      title: clampStr(input.title, 140),
      category: clampStr(input.category, 60) || 'অন্যান্য খরচ',
      entryType: input.entryType,
      amount: Math.min(100000000, Math.max(0.01, safeNumber(input.amount))),
      supplier: clampStr(input.supplier, 120),
      note: clampStr(input.note, 240),
      dateKey: input.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(input.dateKey)
        ? input.dateKey
        : getTodayDateKey(),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteExpense(uid: string, expenseId: string): Promise<void> {
  const path = `stores/${uid}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(expensesCol(uid), expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
