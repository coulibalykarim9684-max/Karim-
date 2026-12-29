import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { formatCurrency, formatDateFr, getGoalBarClass } from '../lib/constants';
import type { CurrencyCode, SavingsGoal } from '../types';

interface GoalsViewProps {
  currency: CurrencyCode;
  goals: SavingsGoal[];
  onOpenNewGoal: () => void;
  onEditGoal: (goal: SavingsGoal) => void;
  onDeleteGoal: (goal: SavingsGoal) => Promise<void>;
  onContribute: (goal: SavingsGoal, delta: number) => Promise<void>;
}

export function GoalsView({
  currency,
  goals,
  onOpenNewGoal,
  onEditGoal,
  onDeleteGoal,
  onContribute,
}: GoalsViewProps) {
  const [contributingId, setContributingId] = useState<string | null>(null);
  const [contributionValue, setContributionValue] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
  const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);

  async function handleContributionSubmit(e: FormEvent, goal: SavingsGoal) {
    e.preventDefault();
    const delta = Number(contributionValue.replace(',', '.'));
    if (!Number.isFinite(delta) || delta === 0) return;
    setBusyId(goal.id);
    try {
      await onContribute(goal, delta);
      setContributionValue('');
      setContributingId(null);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(goal: SavingsGoal) {
    setBusyId(goal.id);
    try {
      await onDeleteGoal(goal);
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">Épargne cumulée sur vos objectifs</p>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
              {formatCurrency(totalSaved, currency)}
            </span>
            {totalTarget > 0 && (
              <span className="text-sm text-slate-500 font-mono tabular-nums">
                objectif global {formatCurrency(totalTarget, currency)} (
                {Math.round((totalSaved / totalTarget) * 100)} %)
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenNewGoal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nouvel objectif
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-2">
            Aucun objectif d’épargne enregistré
          </h2>
          <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto">
            Créez une épargne dédiée pour un projet, un voyage ou un fonds de précaution et suivez
            vos versements étape par étape.
          </p>
          <button
            type="button"
            onClick={onOpenNewGoal}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Ajouter un objectif
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {goals.map((goal) => {
            const pct = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
            const barWidth = Math.min(100, Math.round(pct));
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const reached = goal.currentAmount >= goal.targetAmount;

            return (
              <article
                key={goal.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold text-slate-900 truncate">
                        {goal.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {reached
                          ? 'Objectif atteint'
                          : goal.targetDate
                            ? `Échéance : ${formatDateFr(goal.targetDate)}`
                            : 'Sans échéance fixe'}
                        {' · '}
                        <span className="font-mono tabular-nums">{Math.round(pct)} %</span>
                      </p>
                    </div>

                    {confirmDeleteId === goal.id ? (
                      <div className="inline-flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === goal.id}
                          onClick={() => void handleDelete(goal)}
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
                          onClick={() => onEditGoal(goal)}
                          aria-label={`Modifier ${goal.name}`}
                          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(goal.id)}
                          aria-label={`Supprimer ${goal.name}`}
                          className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden mb-3">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${getGoalBarClass(goal.colorKey)}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>

                  <div className="flex items-baseline justify-between gap-2 text-xs mb-5">
                    <span className="font-mono tabular-nums text-slate-600">
                      <strong className="text-slate-900 font-semibold">
                        {formatCurrency(goal.currentAmount, currency)}
                      </strong>{' '}
                      / {formatCurrency(goal.targetAmount, currency)}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {reached ? 'Complet' : `Reste ${formatCurrency(remaining, currency)}`}
                    </span>
                  </div>
                </div>

                {contributingId === goal.id ? (
                  <form
                    onSubmit={(e) => void handleContributionSubmit(e, goal)}
                    className="flex items-center gap-2 pt-3 border-t border-slate-100"
                  >
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      autoFocus
                      placeholder="Ex. 150 ou -50"
                      value={contributionValue}
                      onChange={(e) => setContributionValue(e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                    <button
                      type="submit"
                      disabled={busyId === goal.id}
                      className="px-3.5 py-2 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      Valider
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setContributingId(null);
                        setContributionValue('');
                      }}
                      className="px-2.5 py-2 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Annuler
                    </button>
                  </form>
                ) : (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setContributingId(goal.id);
                        setContributionValue('');
                      }}
                      className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
                    >
                      Ajouter ou retirer un montant
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
