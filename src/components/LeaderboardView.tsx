import { useEffect, useState } from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import { LeaderboardEntry } from '../types/quizverse';
import { fetchLeaderboard } from '../services/gameService';
import { AvatarBadge } from './AvatarBadge';

interface LeaderboardViewProps {
  currentUid: string;
}

export function LeaderboardView({ currentUid }: LeaderboardViewProps) {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'all'>('daily');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = async (selected: 'daily' | 'weekly' | 'all') => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await fetchLeaderboard(selected);
      setEntries(data);
    } catch {
      setErrorMsg('Unable to load leaderboard right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(period);
  }, [period]);

  const tabs: { id: 'daily' | 'weekly' | 'all'; label: string }[] = [
    { id: 'daily', label: 'Daily' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'all', label: 'All-Time' },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 lg:pb-16 space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Global leaderboard
          </h1>
          <p className="mt-1 text-sm sm:text-base text-slate-400">
            Real scores posted by signed-in QUIZVERSE players. No bots or fake rankings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => load(period)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/[0.08] self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Period Selector */}
      <div
        role="tablist"
        aria-label="Leaderboard timeframe"
        className="inline-flex items-center gap-1 rounded-2xl border border-white/10 bg-[#0d142a] p-1"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={period === tab.id}
            onClick={() => setPeriod(tab.id)}
            className={`min-h-[40px] rounded-xl px-5 py-2 text-sm font-semibold transition-all ${
              period === tab.id
                ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Results List */}
      <section className="qv-card rounded-3xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-400">
            Loading live rankings…
          </div>
        ) : errorMsg ? (
          <div className="p-10 text-center text-sm text-rose-300">{errorMsg}</div>
        ) : entries.length === 0 ? (
          <div className="p-10 sm:p-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
              <Trophy className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-white">
              No scores recorded yet
            </h2>
            <p className="mt-1.5 text-sm text-slate-400 max-w-sm mx-auto">
              Be the first signed-in player to post a real score on the {period === 'all' ? 'all-time' : period} board.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/8">
            {entries.map((entry, idx) => {
              const isMe = entry.uid === currentUid;
              const rankColor =
                idx === 0
                  ? 'text-amber-300'
                  : idx === 1
                  ? 'text-slate-200'
                  : idx === 2
                  ? 'text-orange-300'
                  : 'text-slate-400';

              return (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between gap-4 px-5 py-4 sm:px-6 ${
                    isMe ? 'bg-indigo-500/12' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className={`font-display text-lg font-extrabold tabular-nums w-7 shrink-0 ${rankColor}`}>
                      #{idx + 1}
                    </span>
                    <AvatarBadge avatarId={entry.avatar} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-bold text-white truncate">
                        {entry.displayName} {isMe && <span className="text-xs text-sky-300 font-medium">(You)</span>}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {entry.mode} · {entry.category}
                      </p>
                    </div>
                  </div>

                  <div className="text-right tabular-nums shrink-0">
                    <p className="font-display text-lg font-extrabold text-sky-300">
                      {entry.score.toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-400">{entry.accuracy}% acc</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
