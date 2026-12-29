import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getCurrentMonthKey, shiftMonthKey } from './constants';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  sanitizeBudgetInput,
  sanitizeGoalInput,
  sanitizePreferencesInput,
  sanitizeTransactionInput,
  type TransactionInput,
} from './validation';
import type {
  CategoryBudget,
  CurrencyCode,
  GoalColorKey,
  SavingsGoal,
  Transaction,
  UserPreferences,
} from '../types';

function userPath(uid: string, sub: string): string {
  return `users/${uid}/${sub}`;
}

// -----------------------------------------------------------------------------
// Subscriptions (bounded & auth-scoped for zero-trust rules + quota efficiency)
// -----------------------------------------------------------------------------
export function subscribeTransactions(
  uid: string,
  onData: (items: Transaction[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = userPath(uid, 'transactions');
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    orderBy('date', 'desc'),
    limit(500),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Transaction[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Transaction, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribeBudgets(
  uid: string,
  onData: (items: CategoryBudget[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = userPath(uid, 'budgets');
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: CategoryBudget[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CategoryBudget, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribeGoals(
  uid: string,
  onData: (items: SavingsGoal[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = userPath(uid, 'goals');
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: SavingsGoal[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SavingsGoal, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribePreferences(
  uid: string,
  onData: (prefs: UserPreferences | null) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = userPath(uid, 'settings/preferences');
  const ref = doc(db, path);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
      } else {
        onData(snapshot.data() as UserPreferences);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

// -----------------------------------------------------------------------------
// Preferences
// -----------------------------------------------------------------------------
export async function ensurePreferencesDoc(uid: string): Promise<void> {
  const path = userPath(uid, 'settings/preferences');
  const ref = doc(db, path);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        currency: 'EUR',
        monthlyIncomeTarget: 2800,
        demoSeeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePreferences(
  uid: string,
  currency: CurrencyCode,
  monthlyIncomeTarget: number,
): Promise<void> {
  const validated = sanitizePreferencesInput(currency, monthlyIncomeTarget);
  if (!validated.valid || !validated.data) {
    throw new Error(validated.error ?? 'Préférences invalides.');
  }
  const path = userPath(uid, 'settings/preferences');
  const ref = doc(db, path);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        currency: validated.data.currency,
        monthlyIncomeTarget: validated.data.monthlyIncomeTarget,
        demoSeeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        currency: validated.data.currency,
        monthlyIncomeTarget: validated.data.monthlyIncomeTarget,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// -----------------------------------------------------------------------------
// Transactions CRUD
// -----------------------------------------------------------------------------
export async function createTransaction(uid: string, input: TransactionInput): Promise<void> {
  const validated = sanitizeTransactionInput(input);
  if (!validated.valid || !validated.data) {
    throw new Error(validated.error ?? 'Opération invalide.');
  }
  const colPath = userPath(uid, 'transactions');
  const ref = doc(collection(db, colPath));
  try {
    await setDoc(ref, {
      ownerId: uid,
      ...validated.data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${colPath}/${ref.id}`);
  }
}

export async function updateTransaction(
  uid: string,
  transactionId: string,
  input: TransactionInput,
): Promise<void> {
  const validated = sanitizeTransactionInput(input);
  if (!validated.valid || !validated.data) {
    throw new Error(validated.error ?? 'Opération invalide.');
  }
  const path = userPath(uid, `transactions/${transactionId}`);
  try {
    await updateDoc(doc(db, path), {
      ...validated.data,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransaction(uid: string, transactionId: string): Promise<void> {
  const path = userPath(uid, `transactions/${transactionId}`);
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// Category Budgets CRUD (doc ID = category key for uniqueness per user)
// -----------------------------------------------------------------------------
export async function upsertCategoryBudget(
  uid: string,
  category: string,
  monthlyLimit: number,
  existsAlready: boolean,
): Promise<void> {
  const validated = sanitizeBudgetInput(category, monthlyLimit);
  if (!validated.valid || !validated.data) {
    throw new Error(validated.error ?? 'Budget invalide.');
  }
  const path = userPath(uid, `budgets/${validated.data.category}`);
  const ref = doc(db, path);
  try {
    if (existsAlready) {
      await updateDoc(ref, {
        monthlyLimit: validated.data.monthlyLimit,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        category: validated.data.category,
        monthlyLimit: validated.data.monthlyLimit,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCategoryBudget(uid: string, budgetId: string): Promise<void> {
  const path = userPath(uid, `budgets/${budgetId}`);
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// Savings Goals CRUD
// -----------------------------------------------------------------------------
export async function createSavingsGoal(
  uid: string,
  input: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    colorKey: GoalColorKey;
  },
): Promise<void> {
  const validated = sanitizeGoalInput(input);
  if (!validated.valid || !validated.data) {
    throw new Error(validated.error ?? 'Objectif invalide.');
  }
  const colPath = userPath(uid, 'goals');
  const ref = doc(collection(db, colPath));
  try {
    await setDoc(ref, {
      ownerId: uid,
      ...validated.data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${colPath}/${ref.id}`);
  }
}

export async function updateSavingsGoal(
  uid: string,
  goalId: string,
  input: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    colorKey: GoalColorKey;
  },
): Promise<void> {
  const validated = sanitizeGoalInput(input);
  if (!validated.valid || !validated.data) {
    throw new Error(validated.error ?? 'Objectif invalide.');
  }
  const path = userPath(uid, `goals/${goalId}`);
  try {
    await updateDoc(doc(db, path), {
      ...validated.data,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addContributionToGoal(
  uid: string,
  goal: SavingsGoal,
  delta: number,
): Promise<void> {
  const nextAmount = Math.max(0, Math.round((goal.currentAmount + delta) * 100) / 100);
  if (!Number.isFinite(nextAmount) || nextAmount > 100000000) {
    throw new Error('Montant de versement invalide.');
  }
  const path = userPath(uid, `goals/${goal.id}`);
  try {
    await updateDoc(doc(db, path), {
      currentAmount: nextAmount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSavingsGoal(uid: string, goalId: string): Promise<void> {
  const path = userPath(uid, `goals/${goalId}`);
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// Explicit user-triggered demo seeding (strictly <= 10 docs, guarded by demoSeeded)
// -----------------------------------------------------------------------------
export async function seedSampleBudgetData(uid: string): Promise<void> {
  const prefPath = userPath(uid, 'settings/preferences');
  const prefRef = doc(db, prefPath);
  const currentMonth = getCurrentMonthKey();
  const prevMonth = shiftMonthKey(currentMonth, -1);

  try {
    const snap = await getDoc(prefRef);
    if (snap.exists() && snap.data().demoSeeded === true) {
      return;
    }

    const batch = writeBatch(db);

    if (!snap.exists()) {
      batch.set(prefRef, {
        ownerId: uid,
        currency: 'EUR',
        monthlyIncomeTarget: 3100,
        demoSeeded: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(prefRef, {
        demoSeeded: true,
        updatedAt: serverTimestamp(),
      });
    }

    // 6 sample transactions across current and previous month
    const sampleTx: Array<Omit<Transaction, 'id' | 'ownerId'>> = [
      {
        type: 'income',
        amount: 2850,
        category: 'salaire',
        description: 'Salaire mensuel net',
        date: `${currentMonth}-02`,
        monthKey: currentMonth,
        paymentMethod: 'transfer',
        notes: 'Virement employeur',
      },
      {
        type: 'expense',
        amount: 890,
        category: 'logement',
        description: 'Loyer appartement',
        date: `${currentMonth}-04`,
        monthKey: currentMonth,
        paymentMethod: 'direct_debit',
        notes: 'Charges comprises',
      },
      {
        type: 'expense',
        amount: 312.4,
        category: 'alimentation',
        description: 'Courses supermarché & marché',
        date: `${currentMonth}-11`,
        monthKey: currentMonth,
        paymentMethod: 'card',
        notes: '',
      },
      {
        type: 'expense',
        amount: 145,
        category: 'factures',
        description: 'Électricité et fibre internet',
        date: `${currentMonth}-14`,
        monthKey: currentMonth,
        paymentMethod: 'direct_debit',
        notes: '',
      },
      {
        type: 'expense',
        amount: 185,
        category: 'loisirs',
        description: 'Restaurant et concert',
        date: `${currentMonth}-19`,
        monthKey: currentMonth,
        paymentMethod: 'card',
        notes: 'Sortie week-end',
      },
      {
        type: 'income',
        amount: 2850,
        category: 'salaire',
        description: 'Salaire mois précédent',
        date: `${prevMonth}-03`,
        monthKey: prevMonth,
        paymentMethod: 'transfer',
        notes: '',
      },
    ];

    for (const tx of sampleTx) {
      const ref = doc(collection(db, userPath(uid, 'transactions')));
      batch.set(ref, {
        ownerId: uid,
        ...tx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // 2 category budgets
    const sampleBudgets = [
      { category: 'alimentation', monthlyLimit: 450 },
      { category: 'loisirs', monthlyLimit: 180 },
    ];
    for (const b of sampleBudgets) {
      const ref = doc(db, userPath(uid, `budgets/${b.category}`));
      batch.set(ref, {
        ownerId: uid,
        category: b.category,
        monthlyLimit: b.monthlyLimit,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // 1 savings goal (total written = 1 pref + 6 tx + 2 budgets + 1 goal = 10 docs)
    const goalRef = doc(collection(db, userPath(uid, 'goals')));
    const nextYear = new Date().getFullYear() + 1;
    batch.set(goalRef, {
      ownerId: uid,
      name: 'Fonds de précaution',
      targetAmount: 6000,
      currentAmount: 2450,
      targetDate: `${nextYear}-06-30`,
      colorKey: 'teal',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, prefPath);
  }
}
