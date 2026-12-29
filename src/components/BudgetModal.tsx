import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { EXPENSE_CATEGORIES, getCategoryLabel } from '../lib/constants';
import { sanitizeBudgetInput } from '../lib/validation';
import type { CategoryBudget, CurrencyCode } from '../types';

interface BudgetModalProps {
  open: boolean;
  currency: CurrencyCode;
  existingBudgets: CategoryBudget[];
  editing: CategoryBudget | null;
  onClose: () => void;
  onSave: (category: string, monthlyLimit: number, existsAlready: boolean) => Promise<void>;
}

export function BudgetModal({
  open,
  currency,
  existingBudgets,
  editing,
  onClose,
  onSave,
}: BudgetModalProps) {
  const usedIds = new Set(existingBudgets.map((b) => b.category));
  const availableCategories = editing
    ? EXPENSE_CATEGORIES.filter((c) => c.id === editing.category)
    : EXPENSE_CATEGORIES.filter((c) => !usedIds.has(c.id));

  const [category, setCategory] = useState(availableCategories[0]?.id ?? EXPENSE_CATEGORIES[0].id);
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setCategory(editing.category);
      setMonthlyLimit(String(editing.monthlyLimit));
    } else {
      const next = EXPENSE_CATEGORIES.find((c) => !existingBudgets.some((b) => b.category === c.id));
      setCategory(next?.id ?? EXPENSE_CATEGORIES[0].id);
      setMonthlyLimit('');
    }
    setError(null);
  }, [open, editing, existingBudgets]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const numericLimit = Number(monthlyLimit.replace(',', '.'));
    const check = sanitizeBudgetInput(category, numericLimit);
    if (!check.valid || !check.data) {
      setError(check.error ?? 'Plafond invalide.');
      return;
    }
    setSubmitting(true);
    try {
      const alreadyExists = existingBudgets.some((b) => b.category === check.data!.category);
      await onSave(check.data.category, check.data.monthlyLimit, alreadyExists);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <h2 id="budget-modal-title" className="font-display text-lg font-semibold text-slate-900">
            {editing ? `Modifier · ${getCategoryLabel(editing.category)}` : 'Nouveau plafond budgétaire'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label htmlFor="budget-category" className="block text-xs font-medium text-slate-700 mb-1.5">
              Catégorie de dépenses
            </label>
            <select
              id="budget-category"
              value={category}
              disabled={Boolean(editing)}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            >
              {(editing ? EXPENSE_CATEGORIES.filter((c) => c.id === editing.category) : availableCategories).map(
                (c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ),
              )}
            </select>
          </div>

          <div>
            <label htmlFor="budget-limit" className="block text-xs font-medium text-slate-700 mb-1.5">
              Plafond mensuel ({currency})
            </label>
            <input
              id="budget-limit"
              type="text"
              inputMode="decimal"
              required
              placeholder="450,00"
              value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          {error && (
            <div role="alert" className="px-3.5 py-2.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting || (!editing && availableCategories.length === 0)}
              className="px-5 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
