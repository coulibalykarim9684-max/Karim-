import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { GOAL_COLORS } from '../lib/constants';
import { SCHEMA_LIMITS, sanitizeGoalInput } from '../lib/validation';
import type { CurrencyCode, GoalColorKey, SavingsGoal } from '../types';

interface GoalModalProps {
  open: boolean;
  currency: CurrencyCode;
  editing: SavingsGoal | null;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    colorKey: GoalColorKey;
  }) => Promise<void>;
}

export function GoalModal({ open, currency, editing, onClose, onSave }: GoalModalProps) {
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [colorKey, setColorKey] = useState<GoalColorKey>('teal');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setTargetAmount(String(editing.targetAmount));
      setCurrentAmount(String(editing.currentAmount));
      setTargetDate(editing.targetDate);
      setColorKey(editing.colorKey);
    } else {
      setName('');
      setTargetAmount('');
      setCurrentAmount('0');
      setTargetDate('');
      setColorKey('teal');
    }
    setError(null);
  }, [open, editing]);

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
    const check = sanitizeGoalInput({
      name,
      targetAmount: Number(targetAmount.replace(',', '.')),
      currentAmount: Number((currentAmount || '0').replace(',', '.')),
      targetDate,
      colorKey,
    });
    if (!check.valid || !check.data) {
      setError(check.error ?? 'Veuillez vérifier vos informations.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(check.data);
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
      aria-labelledby="goal-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <h2 id="goal-modal-title" className="font-display text-lg font-semibold text-slate-900">
            {editing ? 'Modifier l’objectif' : 'Nouvel objectif d’épargne'}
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
            <label htmlFor="goal-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Nom de l’objectif
            </label>
            <input
              id="goal-name"
              type="text"
              required
              maxLength={SCHEMA_LIMITS.GOAL_NAME_MAX_LEN}
              placeholder="Ex. Fonds de précaution, voyage d’été"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="goal-target" className="block text-xs font-medium text-slate-700 mb-1.5">
                Montant cible ({currency})
              </label>
              <input
                id="goal-target"
                type="text"
                inputMode="decimal"
                required
                placeholder="5000"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
            </div>

            <div>
              <label htmlFor="goal-current" className="block text-xs font-medium text-slate-700 mb-1.5">
                Déjà épargné ({currency})
              </label>
              <input
                id="goal-current"
                type="text"
                inputMode="decimal"
                placeholder="0"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
            </div>
          </div>

          <div>
            <label htmlFor="goal-date" className="block text-xs font-medium text-slate-700 mb-1.5">
              Échéance souhaitée (facultatif)
            </label>
            <input
              id="goal-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">Couleur de jauge</span>
            <div className="flex items-center gap-2.5">
              {GOAL_COLORS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  title={c.label}
                  aria-label={c.label}
                  onClick={() => setColorKey(c.key)}
                  className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                    colorKey === c.key ? 'ring-2 ring-offset-2 ring-slate-900 scale-105' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.swatchHex }}
                />
              ))}
            </div>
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
              disabled={submitting}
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
