import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, FileSpreadsheet, Plus } from 'lucide-react';
import {
  formatCurrency,
  formatDateFr,
  formatMonthLabel,
  formatShortCurrency,
  formatShortMonthLabel,
  getCategoryColor,
  getCategoryLabel,
  getLastNMonthKeys,
  getPaymentMethodLabel,
} from '../lib/constants';
import type { CategoryBudget, CurrencyCode, NavTab, SavingsGoal, Transaction } from '../types';

interface OverviewViewProps {
  currency: CurrencyCode;
  selectedMonth: string;
  transactions: Transaction[];
  budgets: CategoryBudget[];
  goals: SavingsGoal[];
  demoSeeded: boolean;
  seeding: boolean;
  onSeedDemo: () => Promise<void>;
  onOpenNewTransaction: (defaultType?: 'income' | 'expense') => void;
  onNavigate: (tab: NavTab) => void;
  onEditTransaction: (tx: Transaction) => void;
}

export function OverviewView({
  currency,
  selectedMonth,
  transactions,
  budgets,
  goals,
  demoSeeded,
  seeding,
  onSeedDemo,
  onOpenNewTransaction,
  onNavigate,
  onEditTransaction,
}: OverviewViewProps) {
  const monthTx = transactions.filter((t) => t.monthKey === selectedMonth);
  const totalIncome = monthTx
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpenses = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
  const netBalance = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : null;

  // 6-month trend data
  const lastSixMonths = getLastNMonthKeys(selectedMonth, 6);
  const trendData = lastSixMonths.map((mk) => {
    const txs = transactions.filter((t) => t.monthKey === mk);
    const revenus = Math.round(
      txs.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
    );
    const depenses = Math.round(
      txs.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
    );
    return {
      monthKey: mk,
      label: formatShortMonthLabel(mk),
      Revenus: revenus,
      Dépenses: depenses,
    };
  });

  // Expense breakdown by category for the selected month
  const expenseMap = new Map<string, number>();
  for (const tx of monthTx) {
    if (tx.type === 'expense') {
      expenseMap.set(tx.category, (expenseMap.get(tx.category) ?? 0) + tx.amount);
    }
  }
  const categoryBreakdown = Array.from(expenseMap.entries())
    .map(([category, amount]) => ({
      category,
      name: getCategoryLabel(category),
      value: Math.round(amount * 100) / 100,
      color: getCategoryColor(category),
      share: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);

  // Budget status summary
  const budgetRows = budgets
    .map((b) => {
      const spent = expenseMap.get(b.category) ?? 0;
      const pct = b.monthlyLimit > 0 ? (spent / b.monthlyLimit) * 100 : 0;
      return { budget: b, spent, pct };
    })
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 4);

  const recentTx = monthTx.slice(0, 6);
  const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);

  if (transactions.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center max-w-2xl mx-auto mt-6">
        <h2 className="font-display text-2xl font-semibold text-slate-900 mb-3">
          Votre tableau de bord est prêt
        </h2>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-8">
          Ajoutez votre première opération pour visualiser instantanément votre solde, la
          répartition de vos dépenses et la progression de vos budgets.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onOpenNewTransaction('expense')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Ajouter une opération
          </button>
          {!demoSeeded && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void onSeedDemo()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-teal-700" />
              {seeding ? 'Chargement...' : 'Charger un exemple'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4-column KPI Strip */}
      <section
        aria-label="Indicateurs du mois"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-slate-200 rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-6">
          <p className="text-xs font-medium text-slate-500 mb-2">Solde net · {formatMonthLabel(selectedMonth)}</p>
          <p
            className={`font-mono text-2xl font-semibold tabular-nums tracking-tight ${
              netBalance >= 0 ? 'text-slate-900' : 'text-red-700'
            }`}
          >
            {netBalance > 0 ? '+' : ''}
            {formatCurrency(netBalance, currency)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {netBalance >= 0 ? 'Excédent disponible' : 'Déficit mensuel'}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-slate-500 mb-2">Revenus</p>
          <p className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-emerald-700">
            +{formatCurrency(totalIncome, currency)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {monthTx.filter((t) => t.type === 'income').length} opération(s)
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-slate-500 mb-2">Dépenses</p>
          <p className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
            −{formatCurrency(totalExpenses, currency)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {monthTx.filter((t) => t.type === 'expense').length} opération(s)
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-slate-500 mb-2">Taux d’épargne</p>
          <p className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
            {savingsRate === null ? '—' : `${Math.round(savingsRate)} %`}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {goals.length > 0
              ? `Cumul objectifs : ${formatShortCurrency(totalSaved, currency)}`
              : 'Aucun objectif défini'}
          </p>
        </div>
      </section>

      {/* Main Analytics Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* 6-month BarChart */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Évolution mensuelle
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Comparaison des revenus et dépenses sur 6 mois
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-teal-700 inline-block" aria-hidden="true" />
                Revenus
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-800 inline-block" aria-hidden="true" />
                Dépenses
              </span>
            </div>
          </div>

          <div className="w-full h-[280px] min-h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  width={56}
                  tickFormatter={(v: number) => `${Math.round(v)}`}
                />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  formatter={(value) => formatCurrency(Number(value), currency)}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    boxShadow: 'none',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Revenus" fill="#0F766E" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Dépenses" fill="#1E293B" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Expense Breakdown Donut */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Répartition des dépenses
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{formatMonthLabel(selectedMonth)}</p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm text-slate-500 mb-4">
                Aucune dépense enregistrée pour ce mois.
              </p>
              <button
                type="button"
                onClick={() => onOpenNewTransaction('expense')}
                className="text-sm font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                Ajouter une dépense
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="w-full h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={84}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.category} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value), currency)}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #E2E8F0',
                        boxShadow: 'none',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="divide-y divide-slate-100">
                {categoryBreakdown.slice(0, 5).map((item) => (
                  <li key={item.category} className="py-2 flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2.5 min-w-0 text-slate-700">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-900 shrink-0">
                      {formatCurrency(item.value, currency)}
                      <span className="text-slate-400 ml-2">{Math.round(item.share)} %</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: Recent Operations & Top Budget Progress */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Opérations récentes
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{formatMonthLabel(selectedMonth)}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tout voir
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTx.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Aucune opération enregistrée en {formatMonthLabel(selectedMonth)}.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTx.map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onEditTransaction(tx)}
                  className="w-full px-6 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{tx.description}</p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {getCategoryLabel(tx.category)} · {formatDateFr(tx.date)} ·{' '}
                      {getPaymentMethodLabel(tx.paymentMethod)}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-sm font-medium tabular-nums shrink-0 ${
                      tx.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '−'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Suivi des budgets
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Plafonds mensuels prioritaires</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Gérer
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {budgetRows.length === 0 ? (
            <div className="p-8 text-center flex-1 flex flex-col items-center justify-center">
              <p className="text-sm text-slate-500 mb-3">
                Aucun plafond mensuel configuré pour l’instant.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('budgets')}
                className="text-sm font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                Créer un budget
              </button>
            </div>
          ) : (
            <div className="p-6 space-y-5">
              {budgetRows.map(({ budget, spent, pct }) => {
                const over = pct > 100;
                const warn = !over && pct >= 80;
                const barWidth = Math.min(100, Math.round(pct));
                return (
                  <div key={budget.id}>
                    <div className="flex items-baseline justify-between gap-2 text-sm mb-1.5">
                      <span className="font-medium text-slate-900 truncate">
                        {getCategoryLabel(budget.category)}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-slate-600 shrink-0">
                        {formatShortCurrency(spent, currency)} /{' '}
                        {formatShortCurrency(budget.monthlyLimit, currency)}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-transform origin-left ${
                          over ? 'bg-red-600' : warn ? 'bg-amber-600' : 'bg-teal-700'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <p
                      className={`text-xs mt-1.5 ${
                        over ? 'text-red-700 font-medium' : warn ? 'text-amber-700' : 'text-slate-500'
                      }`}
                    >
                      {over
                        ? `Dépassé de ${formatCurrency(spent - budget.monthlyLimit, currency)} (${Math.round(pct)} %)`
                        : warn
                          ? `Attention · ${Math.round(pct)} % consommés`
                          : `Reste ${formatCurrency(budget.monthlyLimit - spent, currency)}`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
