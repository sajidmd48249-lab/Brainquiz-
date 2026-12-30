import { useState } from 'react';
import {
  Clock,
  LogIn,
  LogOut,
  ShieldCheck,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface SettingsViewProps {
  soundEnabled: boolean;
  defaultTimer: 15 | 30;
  isSignedIn: boolean;
  userEmail: string | null;
  isAdmin: boolean;
  onToggleSound: () => void;
  onChangeDefaultTimer: (sec: 15 | 30) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenAdmin: () => void;
  onResetGuestData: () => void;
}

export function SettingsView({
  soundEnabled,
  defaultTimer,
  isSignedIn,
  userEmail,
  isAdmin,
  onToggleSound,
  onChangeDefaultTimer,
  onSignIn,
  onSignOut,
  onOpenAdmin,
  onResetGuestData,
}: SettingsViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 lg:pb-16 space-y-6 animate-fade-in-up">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm sm:text-base text-slate-400">
          Customize audio, gameplay timer, and account preferences.
        </p>
      </div>

      <section className="qv-card rounded-3xl divide-y divide-white/8">
        {/* Sound */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm sm:text-base font-bold text-white">Game sound effects</p>
            <p className="text-xs sm:text-sm text-slate-400">
              Combo chimes, countdown ticks, lifelines, and level-up fanfares.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-sm font-semibold text-white hover:bg-white/[0.1] self-start sm:self-auto"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-4 w-4 text-sky-400" /> Sound On
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-slate-400" /> Muted
              </>
            )}
          </button>
        </div>

        {/* Default Timer */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm sm:text-base font-bold text-white inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-indigo-300" />
              Default question timer
            </p>
            <p className="text-xs sm:text-sm text-slate-400">
              Choose 15 seconds for intense runs or 30 seconds for relaxed play.
            </p>
          </div>
          <div className="inline-flex gap-1 rounded-xl border border-white/10 bg-[#0b1228] p-1 self-start sm:self-auto">
            {([15, 30] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onChangeDefaultTimer(sec)}
                className={`min-h-[38px] rounded-lg px-4 py-1.5 text-sm font-bold tabular-nums transition-colors ${
                  defaultTimer === sec
                    ? 'bg-indigo-500 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        {/* Account */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm sm:text-base font-bold text-white">Account &amp; cloud sync</p>
            <p className="text-xs sm:text-sm text-slate-400">
              {isSignedIn
                ? `Signed in as ${userEmail || 'Google player'}. Progress syncs across devices.`
                : 'Sign in with Google to save progress, join multiplayer, and appear on leaderboards.'}
            </p>
          </div>
          {isSignedIn ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/[0.1] self-start sm:self-auto whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="qv-cta inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white self-start sm:self-auto whitespace-nowrap"
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </button>
          )}
        </div>

        {/* Admin Access */}
        {isAdmin && (
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm sm:text-base font-bold text-sky-300 inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                Admin Dashboard
              </p>
              <p className="text-xs sm:text-sm text-slate-400">
                Manage questions, categories, players, and database stats.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 px-5 py-2 text-sm font-bold text-sky-200 hover:bg-sky-500/25 self-start sm:self-auto"
            >
              Open Admin
            </button>
          </div>
        )}

        {/* Reset Guest Cache */}
        {!isSignedIn && (
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm sm:text-base font-bold text-white">Reset local guest data</p>
              <p className="text-xs sm:text-sm text-slate-400">
                Clears guest XP, coins, badges, and local match history on this browser.
              </p>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-500/20 self-start sm:self-auto"
              >
                <Trash2 className="h-4 w-4" />
                Reset
              </button>
            ) : (
              <div className="flex gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] rounded-xl border border-white/15 px-3.5 py-2 text-sm text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetGuestData();
                    setConfirmReset(false);
                  }}
                  className="min-h-[44px] rounded-xl bg-rose-500 px-4 py-2 text-sm font-bold text-white"
                >
                  Confirm
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
