import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { formatCurrency, formatMonthLabel, getCategoryLabel } from '../lib/constants';
import type { CategoryBudget, CurrencyCode, Transaction } from '../types';

interface BudgetsViewProps {
  currency: CurrencyCode;
  selectedMonth: string;
  budgets: CategoryBudget[];
  transactions: Transaction[];
  onOpenNewBudget: () => void;
  onEditBudget: (budget: CategoryBudget) => void;
  onDeleteBudget: (budget: CategoryBudget) => Promise<void>;
}

export function BudgetsView({
  currency,
  selectedMonth,
  budgets,
  transactions,
  onOpenNewBudget,
  onEditBudget,
  onDeleteBudget,
}: BudgetsViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const spentByCategory = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.monthKey === selectedMonth && tx.type === 'expense') {
      spentByCategory.set(tx.category, (spentByCategory.get(tx.category) ?? 0) + tx.amount);
    }
  }

  const totalLimit = budgets.reduce((sum, b) => sum + b.monthlyLimit, 0);
  const totalSpentTracked = budgets.reduce(
    (sum, b) => sum + (spentByCategory.get(b.category) ?? 0),
    0,
  );
  const globalPct = totalLimit > 0 ? (totalSpentTracked / totalLimit) * 100 : 0;

  async function handleDelete(budget: CategoryBudget) {
    setDeletingId(budget.id);
    try {
      await onDeleteBudget(budget);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">
            Enveloppe totale suivie · {formatMonthLabel(selectedMonth)}
          </p>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
              {formatCurrency(totalSpentTracked, currency)}
            </span>
            <span className="text-sm text-slate-500 font-mono tabular-nums">
              sur {formatCurrency(totalLimit, currency)}
              {totalLimit > 0 ? ` (${Math.round(globalPct)} %)` : ''}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenNewBudget}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nouveau plafond
        </button>
      </div>

      {budgets.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-2">
            Aucun plafond budgétaire défini
          </h2>
          <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto">
            Fixez une limite mensuelle par catégorie (alimentation, loisirs, logement...) pour être
            alerté avant de dépasser votre budget.
          </p>
          <button
            type="button"
            onClick={onOpenNewBudget}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Créer mon premier plafond
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {budgets
            .slice()
            .sort((a, b) => {
              const pa = (spentByCategory.get(a.category) ?? 0) / a.monthlyLimit;
              const pb = (spentByCategory.get(b.category) ?? 0) / b.monthlyLimit;
              return pb - pa;
            })
            .map((budget) => {
              const spent = spentByCategory.get(budget.category) ?? 0;
              const pct = budget.monthlyLimit > 0 ? (spent / budget.monthlyLimit) * 100 : 0;
              const over = pct > 100;
              const warn = !over && pct >= 80;
              const barWidth = Math.min(100, Math.round(pct));
              const remaining = budget.monthlyLimit - spent;

              return (
                <article
                  key={budget.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-semibold text-slate-900 truncate">
                          {getCategoryLabel(budget.category)}
                        </h3>
                        <p
                          className={`text-xs mt-1 ${
                            over
                              ? 'text-red-700 font-medium'
                              : warn
                                ? 'text-amber-700 font-medium'
                                : 'text-emerald-700'
                          }`}
                        >
                          {over
                            ? `Dépassé · ${Math.round(pct)} %`
                            : warn
                              ? `Vigilance · ${Math.round(pct)} %`
                              : `Conforme · ${Math.round(pct)} %`}
                        </p>
                      </div>

                      {confirmDeleteId === budget.id ? (
                        <div className="inline-flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={deletingId === budget.id}
                            onClick={() => void handleDelete(budget)}
                            className="text-xs font-medium text-red-700 hover:text-red-800 cursor-pointer"
                          >
                            Supprimer
                          </button>
                          <span className="text-slate-300">·</span>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onEditBudget(budget)}
                            aria-label={`Modifier le budget ${getCategoryLabel(budget.category)}`}
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(budget.id)}
                            aria-label={`Supprimer le budget ${getCategoryLabel(budget.category)}`}
                            className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden mb-3">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          over ? 'bg-red-600' : warn ? 'bg-amber-600' : 'bg-teal-700'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between gap-4 pt-2 border-t border-slate-100 text-xs">
                    <span className="font-mono tabular-nums text-slate-600">
                      <strong className="text-slate-900 font-semibold">
                        {formatCurrency(spent, currency)}
                      </strong>{' '}
                      / {formatCurrency(budget.monthlyLimit, currency)}
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        remaining < 0 ? 'text-red-700 font-medium' : 'text-slate-500'
                      }`}
                    >
                      {remaining < 0
                        ? `−${formatCurrency(Math.abs(remaining), currency)}`
                        : `${formatCurrency(remaining, currency)} restants`}
                    </span>
                  </div>
                </article>
              );
            })}
        </div>
      )}
    </div>
  );
}
