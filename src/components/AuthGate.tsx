import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight, CheckCircle2, Lock, PieChart, Target } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

export function AuthGate() {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  async function handleGoogleSignIn() {
    setSigningIn(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setError('La fenêtre de connexion a été fermée avant la validation.');
      } else if (msg.includes('network-request-failed')) {
        setError('Erreur réseau. Veuillez vérifier votre connexion puis réessayer.');
      } else {
        setError('La connexion Google n’a pas abouti. Veuillez réessayer.');
      }
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <span className="font-display text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Clarté
        </span>
        <span className="text-xs text-slate-500">Gestion de budget personnel</span>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 pb-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-2xl overflow-hidden items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-teal-700 mb-4 tracking-wide">
                Votre espace financier privé
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight leading-[1.12] mb-5"
                style={{ textWrap: 'balance' }}
              >
                Gardez une vue nette sur vos revenus et vos dépenses
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-8">
                Enregistrez vos opérations au fil de l’eau, fixez des plafonds mensuels par
                catégorie et suivez la progression de votre épargne en un seul endroit.
              </p>

              <ul className="space-y-3 mb-10 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <PieChart className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
                  <span>Répartition claire des dépenses et suivi mensuel des plafonds</span>
                </li>
                <li className="flex items-start gap-3">
                  <Target className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
                  <span>Objectifs d’épargne suivis avec versements et échéances</span>
                </li>
                <li className="flex items-start gap-3">
                  <Lock className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
                  <span>Données chiffrées et isolées, accessibles uniquement depuis votre compte</span>
                </li>
              </ul>
            </div>

            <div>
              {error && (
                <div
                  role="alert"
                  className="mb-4 px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
                >
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{signingIn ? 'Connexion en cours...' : 'Continuer avec Google'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <p className="mt-4 text-xs text-slate-500">
                Synchronisation automatique sur vos appareils · Export CSV libre
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-full bg-slate-100">
            {!imgFailed ? (
              <img
                src="/src/assets/images/budget_workspace_calm_1798557945848.jpg"
                alt="Bureau épuré avec carnet ouvert et stylo en lumière naturelle"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-200 via-slate-100 to-teal-50 flex items-center justify-center p-8">
                <div className="text-center">
                  <PieChart className="w-10 h-10 text-teal-700 mx-auto mb-3" />
                  <p className="font-display text-lg font-semibold text-slate-800">Clarté</p>
                  <p className="text-xs text-slate-500 mt-1">Pilotage budgétaire serein</p>
                </div>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/60 via-slate-950/20 to-transparent pointer-events-none flex items-end p-6">
              <p className="text-xs text-white/95 font-medium">
                Clarté · Vos finances personnelles organisées simplement
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
