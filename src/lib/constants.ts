import type {
  CategoryMeta,
  CurrencyCode,
  GoalColorKey,
  PaymentMethod,
} from '../types';

export const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'EUR', label: 'Euro (EUR)', symbol: '€' },
  { code: 'USD', label: 'Dollar américain (USD)', symbol: '$' },
  { code: 'CHF', label: 'Franc suisse (CHF)', symbol: 'CHF' },
  { code: 'CAD', label: 'Dollar canadien (CAD)', symbol: '$ CA' },
  { code: 'GBP', label: 'Livre sterling (GBP)', symbol: '£' },
  { code: 'XOF', label: 'Franc CFA (XOF)', symbol: 'FCFA' },
];

export const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'card', label: 'Carte bancaire' },
  { id: 'transfer', label: 'Virement' },
  { id: 'direct_debit', label: 'Prélèvement' },
  { id: 'cash', label: 'Espèces' },
  { id: 'other', label: 'Autre' },
];

export const EXPENSE_CATEGORIES: CategoryMeta[] = [
  { id: 'logement', label: 'Logement', type: 'expense', chartColor: '#0F766E' },
  { id: 'alimentation', label: 'Alimentation', type: 'expense', chartColor: '#1E293B' },
  { id: 'transport', label: 'Transport', type: 'expense', chartColor: '#334155' },
  { id: 'factures', label: 'Énergie & factures', type: 'expense', chartColor: '#0D9488' },
  { id: 'sante', label: 'Santé', type: 'expense', chartColor: '#0284C7' },
  { id: 'loisirs', label: 'Loisirs & sorties', type: 'expense', chartColor: '#B45309' },
  { id: 'shopping', label: 'Achats & équipement', type: 'expense', chartColor: '#4F46E5' },
  { id: 'abonnements', label: 'Abonnements', type: 'expense', chartColor: '#64748B' },
  { id: 'voyages', label: 'Voyages', type: 'expense', chartColor: '#047857' },
  { id: 'autres_depenses', label: 'Autres dépenses', type: 'expense', chartColor: '#94A3B8' },
];

export const INCOME_CATEGORIES: CategoryMeta[] = [
  { id: 'salaire', label: 'Salaire', type: 'income', chartColor: '#15803D' },
  { id: 'freelance', label: 'Revenus indépendants', type: 'income', chartColor: '#0F766E' },
  { id: 'primes', label: 'Primes & bonus', type: 'income', chartColor: '#0D9488' },
  { id: 'investissements', label: 'Placements & dividendes', type: 'income', chartColor: '#0284C7' },
  { id: 'remboursement', label: 'Remboursement', type: 'income', chartColor: '#475569' },
  { id: 'autres_revenus', label: 'Autres revenus', type: 'income', chartColor: '#64748B' },
];

export const ALL_CATEGORIES: CategoryMeta[] = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export function getCategoryLabel(categoryId: string): string {
  return ALL_CATEGORIES.find((c) => c.id === categoryId)?.label ?? categoryId;
}

export function getCategoryColor(categoryId: string): string {
  return ALL_CATEGORIES.find((c) => c.id === categoryId)?.chartColor ?? '#64748B';
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  return PAYMENT_METHODS.find((m) => m.id === method)?.label ?? method;
}

export const GOAL_COLORS: {
  key: GoalColorKey;
  label: string;
  barClass: string;
  swatchHex: string;
}[] = [
  { key: 'teal', label: 'Sarcelle', barClass: 'bg-teal-700', swatchHex: '#0F766E' },
  { key: 'slate', label: 'Ardoise', barClass: 'bg-slate-800', swatchHex: '#1E293B' },
  { key: 'emerald', label: 'Émeraude', barClass: 'bg-emerald-700', swatchHex: '#047857' },
  { key: 'amber', label: 'Ambre', barClass: 'bg-amber-600', swatchHex: '#D97706' },
  { key: 'indigo', label: 'Indigo', barClass: 'bg-indigo-700', swatchHex: '#4338CA' },
];

export function getGoalBarClass(colorKey: GoalColorKey): string {
  return GOAL_COLORS.find((c) => c.key === colorKey)?.barClass ?? 'bg-teal-700';
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      minimumFractionDigits: currency === 'XOF' ? 0 : 2,
      maximumFractionDigits: currency === 'XOF' ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${safeAmount.toFixed(2)} ${currency}`;
  }
}

export function formatShortCurrency(amount: number, currency: CurrencyCode): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    return `${Math.round(safeAmount)} ${currency}`;
  }
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1 + deltaMonths, 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1, 1);
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    month: 'long',
    year: 'numeric',
  }).format(d);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatShortMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1, 1);
  const formatted = new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(d);
  return formatted.replace('.', '');
}

export function formatDateFr(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

export function getLastNMonthKeys(anchorMonthKey: string, count: number): string[] {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    keys.push(shiftMonthKey(anchorMonthKey, -i));
  }
  return keys;
}
