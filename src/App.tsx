import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  ListOrdered,
  Menu,
  PiggyBank,
  Plus,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { BudgetModal } from './components/BudgetModal';
import { BudgetsView } from './components/BudgetsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoalModal } from './components/GoalModal';
import { GoalsView } from './components/GoalsView';
import { OverviewView } from './components/OverviewView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import { formatMonthLabel, getCurrentMonthKey, shiftMonthKey } from './lib/constants';
import { auth } from './lib/firebase';
import {
  addContributionToGoal,
  createSavingsGoal,
  createTransaction,
  deleteCategoryBudget,
  deleteSavingsGoal,
  deleteTransaction,
  ensurePreferencesDoc,
  savePreferences,
  seedSampleBudgetData,
  subscribeBudgets,
  subscribeGoals,
  subscribePreferences,
  subscribeTransactions,
  updateSavingsGoal,
  updateTransaction,
  upsertCategoryBudget,
} from './lib/firestoreService';
import type {
  CategoryBudget,
  CurrencyCode,
  GoalColorKey,
  NavTab,
  PaymentMethod,
  SavingsGoal,
  Transaction,
  TransactionType,
  UserPreferences,
} from './types';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'transactions', label: 'Opérations', icon: ListOrdered },
  { id: 'budgets', label: 'Budgets', icon: Wallet },
  { id: 'goals', label: 'Épargne', icon: PiggyBank },
  { id: 'settings', label: 'Réglages', icon: Settings },
];

function BudgetWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<CategoryBudget[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Modal states
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txDefaultType, setTxDefaultType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<CategoryBudget | null>(null);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);

  // Throw fatal Firestore listener error to ErrorBoundary
  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setTransactions([]);
        setBudgets([]);
        setGoals([]);
        setPreferences(null);
        setDataLoading(false);
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;
    setDataLoading(true);
    let readyCount = 0;
    const markReady = () => {
      readyCount += 1;
      if (readyCount >= 4) setDataLoading(false);
    };

    void ensurePreferencesDoc(uid).catch((err) => setFatalError(err as Error));

    const unsubTx = subscribeTransactions(
      uid,
      (items) => {
        setTransactions(items);
        markReady();
      },
      (err) => setFatalError(err),
    );
    const unsubBudgets = subscribeBudgets(
      uid,
      (items) => {
        setBudgets(items);
        markReady();
      },
      (err) => setFatalError(err),
    );
    const unsubGoals = subscribeGoals(
      uid,
      (items) => {
        setGoals(items);
        markReady();
      },
      (err) => setFatalError(err),
    );
    const unsubPrefs = subscribePreferences(
      uid,
      (prefs) => {
        setPreferences(prefs);
        markReady();
      },
      (err) => setFatalError(err),
    );

    return () => {
      unsubTx();
      unsubBudgets();
      unsubGoals();
      unsubPrefs();
    };
  }, [authReady, uid]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <p className="text-sm text-slate-500">Chargement de votre espace...</p>
      </div>
    );
  }

  if (!user || !uid) {
    return <AuthGate />;
  }

  const currency: CurrencyCode = preferences?.currency ?? 'EUR';
  const currentNavLabel = NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Tableau de bord';
  const showMonthSelector =
    activeTab === 'overview' || activeTab === 'transactions' || activeTab === 'budgets';

  async function handleSaveTransaction(payload: {
    type: TransactionType;
    amount: number;
    category: string;
    description: string;
    date: string;
    paymentMethod: PaymentMethod;
    notes: string;
  }) {
    if (!uid) return;
    if (editingTx) {
      await updateTransaction(uid, editingTx.id, payload);
    } else {
      await createTransaction(uid, payload);
    }
    // Jump month view to the saved operation's month if different
    setSelectedMonth(payload.date.slice(0, 7));
  }

  async function handleDeleteTransaction(tx: Transaction) {
    if (!uid) return;
    await deleteTransaction(uid, tx.id);
  }

  async function handleSaveBudget(
    category: string,
    monthlyLimit: number,
    existsAlready: boolean,
  ) {
    if (!uid) return;
    await upsertCategoryBudget(uid, category, monthlyLimit, existsAlready);
  }

  async function handleDeleteBudget(budget: CategoryBudget) {
    if (!uid) return;
    await deleteCategoryBudget(uid, budget.id);
  }

  async function handleSaveGoal(payload: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    colorKey: GoalColorKey;
  }) {
    if (!uid) return;
    if (editingGoal) {
      await updateSavingsGoal(uid, editingGoal.id, payload);
    } else {
      await createSavingsGoal(uid, payload);
    }
  }

  async function handleDeleteGoal(goal: SavingsGoal) {
    if (!uid) return;
    await deleteSavingsGoal(uid, goal.id);
  }

  async function handleContribute(goal: SavingsGoal, delta: number) {
    if (!uid) return;
    await addContributionToGoal(uid, goal, delta);
  }

  async function handleSavePreferences(nextCurrency: CurrencyCode, monthlyIncomeTarget: number) {
    if (!uid) return;
    await savePreferences(uid, nextCurrency, monthlyIncomeTarget);
  }

  async function handleSeedDemo() {
    if (!uid) return;
    setSeeding(true);
    try {
      await seedSampleBudgetData(uid);
      setSelectedMonth(getCurrentMonthKey());
    } finally {
      setSeeding(false);
    }
  }

  function openNewTx(defaultType: TransactionType = 'expense') {
    setEditingTx(null);
    setTxDefaultType(defaultType);
    setTxModalOpen(true);
  }

  function handleNavigate(tab: NavTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="font-display text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Clarté
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <p className="text-xs font-medium text-slate-900 truncate">
            {user.displayName || 'Mon compte'}
          </p>
          <p className="text-xs text-slate-500 truncate mt-0.5">{user.email}</p>
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-display text-xl font-semibold text-slate-900">Clarté</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-900 truncate">
                {user.displayName || 'Mon compte'}
              </p>
              <p className="text-xs text-slate-500 truncate mt-0.5">{user.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg font-semibold text-slate-900 truncate whitespace-nowrap">
              {currentNavLabel}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {showMonthSelector && (
              <div className="hidden sm:inline-flex items-center border border-slate-200 rounded-lg bg-slate-50">
                <button
                  type="button"
                  aria-label="Mois précédent"
                  onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
                  className="p-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-l-lg transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-3 text-xs font-medium text-slate-800 whitespace-nowrap min-w-[128px] text-center">
                  {formatMonthLabel(selectedMonth)}
                </span>
                <button
                  type="button"
                  aria-label="Mois suivant"
                  onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
                  className="p-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-r-lg transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => openNewTx('expense')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Nouvelle opération</span>
              <span className="sm:hidden">Ajouter</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {/* Compact mobile month selector */}
          {showMonthSelector && (
            <div className="sm:hidden flex items-center justify-between bg-white border border-slate-200 rounded-lg mb-4 px-2 py-1">
              <button
                type="button"
                aria-label="Mois précédent"
                onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
                className="p-2 text-slate-600 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-medium text-slate-900">
                {formatMonthLabel(selectedMonth)}
              </span>
              <button
                type="button"
                aria-label="Mois suivant"
                onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
                className="p-2 text-slate-600 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {dataLoading ? (
            <div className="space-y-6" aria-busy="true">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-28 bg-white border border-slate-200 rounded-2xl animate-pulse"
                  />
                ))}
              </div>
              <div className="h-80 bg-white border border-slate-200 rounded-2xl animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewView
                  currency={currency}
                  selectedMonth={selectedMonth}
                  transactions={transactions}
                  budgets={budgets}
                  goals={goals}
                  demoSeeded={preferences?.demoSeeded ?? false}
                  seeding={seeding}
                  onSeedDemo={handleSeedDemo}
                  onOpenNewTransaction={openNewTx}
                  onNavigate={handleNavigate}
                  onEditTransaction={(tx) => {
                    setEditingTx(tx);
                    setTxModalOpen(true);
                  }}
                />
              )}

              {activeTab === 'transactions' && (
                <TransactionsView
                  currency={currency}
                  selectedMonth={selectedMonth}
                  transactions={transactions}
                  onOpenNewTransaction={openNewTx}
                  onEditTransaction={(tx) => {
                    setEditingTx(tx);
                    setTxModalOpen(true);
                  }}
                  onDeleteTransaction={handleDeleteTransaction}
                />
              )}

              {activeTab === 'budgets' && (
                <BudgetsView
                  currency={currency}
                  selectedMonth={selectedMonth}
                  budgets={budgets}
                  transactions={transactions}
                  onOpenNewBudget={() => {
                    setEditingBudget(null);
                    setBudgetModalOpen(true);
                  }}
                  onEditBudget={(b) => {
                    setEditingBudget(b);
                    setBudgetModalOpen(true);
                  }}
                  onDeleteBudget={handleDeleteBudget}
                />
              )}

              {activeTab === 'goals' && (
                <GoalsView
                  currency={currency}
                  goals={goals}
                  onOpenNewGoal={() => {
                    setEditingGoal(null);
                    setGoalModalOpen(true);
                  }}
                  onEditGoal={(g) => {
                    setEditingGoal(g);
                    setGoalModalOpen(true);
                  }}
                  onDeleteGoal={handleDeleteGoal}
                  onContribute={handleContribute}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  user={user}
                  preferences={preferences}
                  seeding={seeding}
                  onSavePreferences={handleSavePreferences}
                  onSeedDemo={handleSeedDemo}
                  onSignOut={() => signOut(auth)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      <TransactionModal
        open={txModalOpen}
        currency={currency}
        editing={editingTx}
        defaultType={txDefaultType}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
      />

      <BudgetModal
        open={budgetModalOpen}
        currency={currency}
        existingBudgets={budgets}
        editing={editingBudget}
        onClose={() => {
          setBudgetModalOpen(false);
          setEditingBudget(null);
        }}
        onSave={handleSaveBudget}
      />

      <GoalModal
        open={goalModalOpen}
        currency={currency}
        editing={editingGoal}
        onClose={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
        onSave={handleSaveGoal}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BudgetWorkspace />
    </ErrorBoundary>
  );
}
