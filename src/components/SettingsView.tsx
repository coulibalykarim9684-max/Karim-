import { useEffect, useState, type FormEvent } from 'react';
import { FileSpreadsheet, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';
import { CURRENCIES } from '../lib/constants';
import { sanitizePreferencesInput } from '../lib/validation';
import type { CurrencyCode, UserPreferences } from '../types';

interface SettingsViewProps {
  user: User;
  preferences: UserPreferences | null;
  seeding: boolean;
  onSavePreferences: (currency: CurrencyCode, monthlyIncomeTarget: number) => Promise<void>;
  onSeedDemo: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function SettingsView({
  user,
  preferences,
  seeding,
  onSavePreferences,
  onSeedDemo,
  onSignOut,
}: SettingsViewProps) {
  const [currency, setCurrency] = useState<CurrencyCode>(preferences?.currency ?? 'EUR');
  const [incomeTarget, setIncomeTarget] = useState(
    String(preferences?.monthlyIncomeTarget ?? 2800),
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!preferences) return;
    setCurrency(preferences.currency);
    setIncomeTarget(String(preferences.monthlyIncomeTarget));
  }, [preferences]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);
    const numTarget = Number((incomeTarget || '0').replace(',', '.'));
    const check = sanitizePreferencesInput(currency, numTarget);
    if (!check.valid || !check.data) {
      setError(check.error ?? 'Paramètres invalides.');
      return;
    }
    setSaving(true);
    try {
      await onSavePreferences(check.data.currency, check.data.monthlyIncomeTarget);
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <h2 className="font-display text-lg font-semibold text-slate-900 mb-1">
          Préférences budgétaires
        </h2>
        <p className="text-xs text-slate-500 mb-6">
          Choisissez votre devise d’affichage et votre revenu mensuel de référence.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="pref-currency" className="block text-xs font-medium text-slate-700 mb-1.5">
              Devise principale
            </label>
            <select
              id="pref-currency"
              value={currency}
              onChange={(e) => {
                setCurrency(e.target.value as CurrencyCode);
                setSavedNotice(false);
              }}
              className="w-full sm:max-w-xs px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label} — {c.symbol}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pref-income" className="block text-xs font-medium text-slate-700 mb-1.5">
              Revenu mensuel de référence ({currency})
            </label>
            <input
              id="pref-income"
              type="text"
              inputMode="decimal"
              value={incomeTarget}
              onChange={(e) => {
                setIncomeTarget(e.target.value);
                setSavedNotice(false);
              }}
              className="w-full sm:max-w-xs px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          {error && (
            <div role="alert" className="px-3.5 py-2.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          {savedNotice && (
            <p className="text-xs font-medium text-emerald-700">Préférences enregistrées.</p>
          )}

          <div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'Enregistrement...' : 'Enregistrer les préférences'}
            </button>
          </div>
        </form>
      </section>

      {!preferences?.demoSeeded && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 mb-1">
              Données d’exemple
            </h2>
            <p className="text-xs text-slate-500">
              Ajoutez 6 opérations, 2 plafonds et 1 objectif d’épargne pour tester l’interface.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void onSeedDemo()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-teal-700" />
            {seeding ? 'Chargement...' : 'Charger un exemple'}
          </button>
        </section>
      )}

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-1">Compte connecté</h2>
          <p className="text-sm text-slate-700 truncate">{user.displayName || 'Utilisateur'}</p>
          <p className="text-xs text-slate-500 truncate">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Se déconnecter
        </button>
      </section>
    </div>
  );
}
