import type {
  CurrencyCode,
  GoalColorKey,
  PaymentMethod,
  TransactionType,
} from '../types';

// Exact schema constraints synchronized with firebase-blueprint.json & firestore.rules
export const SCHEMA_LIMITS = {
  ID_MAX_LEN: 128,
  CATEGORY_MAX_LEN: 40,
  DESCRIPTION_MIN_LEN: 1,
  DESCRIPTION_MAX_LEN: 120,
  NOTES_MAX_LEN: 300,
  GOAL_NAME_MIN_LEN: 1,
  GOAL_NAME_MAX_LEN: 80,
  MAX_AMOUNT: 100000000,
} as const;

export const SCHEMA_PATTERNS = {
  ID: /^[a-zA-Z0-9_-]+$/,
  CATEGORY: /^[a-z0-9_]+$/,
  DATE: /^\d{4}-\d{2}-\d{2}$/,
  OPTIONAL_DATE: /^$|^\d{4}-\d{2}-\d{2}$/,
  MONTH_KEY: /^\d{4}-\d{2}$/,
} as const;

const ALLOWED_CURRENCIES: CurrencyCode[] = ['EUR', 'USD', 'CHF', 'CAD', 'GBP', 'XOF'];
const ALLOWED_METHODS: PaymentMethod[] = ['card', 'transfer', 'cash', 'direct_debit', 'other'];
const ALLOWED_TYPES: TransactionType[] = ['income', 'expense'];
const ALLOWED_COLORS: GoalColorKey[] = ['teal', 'slate', 'emerald', 'amber', 'indigo'];

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export function sanitizeTransactionInput(raw: TransactionInput): {
  valid: boolean;
  error?: string;
  data?: {
    type: TransactionType;
    amount: number;
    category: string;
    description: string;
    date: string;
    monthKey: string;
    paymentMethod: PaymentMethod;
    notes: string;
  };
} {
  if (!ALLOWED_TYPES.includes(raw.type)) {
    return { valid: false, error: 'Type d’opération invalide.' };
  }
  const amount = Math.round(Number(raw.amount) * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0 || amount > SCHEMA_LIMITS.MAX_AMOUNT) {
    return { valid: false, error: 'Veuillez saisir un montant valide supérieur à 0.' };
  }
  const category = raw.category.trim().toLowerCase();
  if (
    !category ||
    category.length > SCHEMA_LIMITS.CATEGORY_MAX_LEN ||
    !SCHEMA_PATTERNS.CATEGORY.test(category)
  ) {
    return { valid: false, error: 'Catégorie invalide.' };
  }
  const description = raw.description.trim().slice(0, SCHEMA_LIMITS.DESCRIPTION_MAX_LEN);
  if (description.length < SCHEMA_LIMITS.DESCRIPTION_MIN_LEN) {
    return { valid: false, error: 'Veuillez ajouter un libellé pour cette opération.' };
  }
  const date = raw.date.trim();
  if (!SCHEMA_PATTERNS.DATE.test(date)) {
    return { valid: false, error: 'Veuillez sélectionner une date valide.' };
  }
  if (!ALLOWED_METHODS.includes(raw.paymentMethod)) {
    return { valid: false, error: 'Moyen de paiement invalide.' };
  }
  const notes = (raw.notes ?? '').trim().slice(0, SCHEMA_LIMITS.NOTES_MAX_LEN);

  return {
    valid: true,
    data: {
      type: raw.type,
      amount,
      category,
      description,
      date,
      monthKey: date.slice(0, 7),
      paymentMethod: raw.paymentMethod,
      notes,
    },
  };
}

export function sanitizeBudgetInput(categoryRaw: string, limitRaw: number): {
  valid: boolean;
  error?: string;
  data?: { category: string; monthlyLimit: number };
} {
  const category = categoryRaw.trim().toLowerCase();
  if (
    !category ||
    category.length > SCHEMA_LIMITS.CATEGORY_MAX_LEN ||
    !SCHEMA_PATTERNS.CATEGORY.test(category)
  ) {
    return { valid: false, error: 'Catégorie invalide.' };
  }
  const monthlyLimit = Math.round(Number(limitRaw) * 100) / 100;
  if (
    !Number.isFinite(monthlyLimit) ||
    monthlyLimit <= 0 ||
    monthlyLimit > SCHEMA_LIMITS.MAX_AMOUNT
  ) {
    return { valid: false, error: 'Le plafond mensuel doit être supérieur à 0.' };
  }
  return { valid: true, data: { category, monthlyLimit } };
}

export function sanitizeGoalInput(raw: {
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  colorKey: GoalColorKey;
}): {
  valid: boolean;
  error?: string;
  data?: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    colorKey: GoalColorKey;
  };
} {
  const name = raw.name.trim().slice(0, SCHEMA_LIMITS.GOAL_NAME_MAX_LEN);
  if (name.length < SCHEMA_LIMITS.GOAL_NAME_MIN_LEN) {
    return { valid: false, error: 'Veuillez nommer votre objectif d’épargne.' };
  }
  const targetAmount = Math.round(Number(raw.targetAmount) * 100) / 100;
  if (
    !Number.isFinite(targetAmount) ||
    targetAmount <= 0 ||
    targetAmount > SCHEMA_LIMITS.MAX_AMOUNT
  ) {
    return { valid: false, error: 'Le montant cible doit être supérieur à 0.' };
  }
  const currentAmount = Math.round(Number(raw.currentAmount) * 100) / 100;
  if (
    !Number.isFinite(currentAmount) ||
    currentAmount < 0 ||
    currentAmount > SCHEMA_LIMITS.MAX_AMOUNT
  ) {
    return { valid: false, error: 'Le montant épargné ne peut pas être négatif.' };
  }
  const targetDate = raw.targetDate.trim();
  if (!SCHEMA_PATTERNS.OPTIONAL_DATE.test(targetDate)) {
    return { valid: false, error: 'La date cible est invalide.' };
  }
  if (!ALLOWED_COLORS.includes(raw.colorKey)) {
    return { valid: false, error: 'Couleur invalide.' };
  }
  return {
    valid: true,
    data: { name, targetAmount, currentAmount, targetDate, colorKey: raw.colorKey },
  };
}

export function sanitizePreferencesInput(currency: CurrencyCode, monthlyIncomeTarget: number): {
  valid: boolean;
  error?: string;
  data?: { currency: CurrencyCode; monthlyIncomeTarget: number };
} {
  if (!ALLOWED_CURRENCIES.includes(currency)) {
    return { valid: false, error: 'Devise non prise en charge.' };
  }
  const safeTarget = Math.round(Number(monthlyIncomeTarget) * 100) / 100;
  if (!Number.isFinite(safeTarget) || safeTarget < 0 || safeTarget > SCHEMA_LIMITS.MAX_AMOUNT) {
    return { valid: false, error: 'L’objectif de revenus mensuels est invalide.' };
  }
  return { valid: true, data: { currency, monthlyIncomeTarget: safeTarget } };
}
