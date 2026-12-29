export type CurrencyCode = 'EUR' | 'USD' | 'CHF' | 'CAD' | 'GBP' | 'XOF';
export type TransactionType = 'income' | 'expense';
export type PaymentMethod = 'card' | 'transfer' | 'cash' | 'direct_debit' | 'other';
export type GoalColorKey = 'teal' | 'slate' | 'emerald' | 'amber' | 'indigo';
export type NavTab = 'overview' | 'transactions' | 'budgets' | 'goals' | 'settings';

export interface FirestoreTimestampLike {
  toDate: () => Date;
  seconds: number;
  nanoseconds: number;
}

export interface UserPreferences {
  ownerId: string;
  currency: CurrencyCode;
  monthlyIncomeTarget: number;
  demoSeeded: boolean;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface Transaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface CategoryBudget {
  id: string;
  ownerId: string;
  category: string;
  monthlyLimit: number;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface SavingsGoal {
  id: string;
  ownerId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD or ''
  colorKey: GoalColorKey;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface CategoryMeta {
  id: string;
  label: string;
  type: TransactionType;
  chartColor: string;
}
