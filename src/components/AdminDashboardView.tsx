import { useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Database,
  Edit3,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  ALL_DIFFICULTIES,
  CategoryDoc,
  Difficulty,
  PromptSubmission,
  QuestionDoc,
  UserProfile,
} from '../types/quizverse';
import {
  deleteCategoryAdmin,
  deletePromptAdmin,
  deleteQuestionAdmin,
  fetchAdminCounts,
  fetchAllPlayersAdmin,
  fetchPromptsAdmin,
  markPromptReviewedAdmin,
  saveCategoryAdmin,
  saveQuestionAdmin,
  seedStarterCatalog,
  toggleBanPlayerAdmin,
} from '../services/gameService';

type AdminTab = 'overview' | 'questions' | 'categories' | 'players' | 'prompts';

interface AdminDashboardViewProps {
  isAdmin: boolean;
  categories: CategoryDoc[];
  questions: QuestionDoc[];
  usingCloudCatalog: boolean;
  onRefreshCatalog: () => Promise<void>;
}

const EMPTY_QUESTION: QuestionDoc = {
  id: '',
  category: 'General Knowledge',
  difficulty: 'Easy',
  prompt: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  explanation: '',
  imageUrl: '',
};

const EMPTY_CATEGORY: CategoryDoc = {
  id: '',
  name: '',
  description: '',
  icon: 'Compass',
  accent: 'from-sky-500 to-indigo-600',
  isActive: true,
};

export function AdminDashboardView({
  isAdmin,
  categories,
  questions,
  usingCloudCatalog,
  onRefreshCatalog,
}: AdminDashboardViewProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [counts, setCounts] = useState({
    usersCount: 0,
    questionsCount: 0,
    categoriesCount: 0,
    matchesCount: 0,
  });
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [prompts, setPrompts] = useState<PromptSubmission[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQ, setSearchQ] = useState('');

  // Question editor modal
  const [editingQ, setEditingQ] = useState<QuestionDoc | null>(null);
  const [isNewQ, setIsNewQ] = useState(false);

  // Category editor modal
  const [editingC, setEditingC] = useState<CategoryDoc | null>(null);
  const [isNewC, setIsNewC] = useState(false);

  const loadStats = async () => {
    const data = await fetchAdminCounts();
    setCounts(data);
  };

  const loadPlayers = async () => {
    try {
      const list = await fetchAllPlayersAdmin();
      setPlayers(list);
    } catch {
      setErrorMsg('Could not fetch players list.');
    }
  };

  const loadPrompts = async () => {
    try {
      const list = await fetchPromptsAdmin();
      setPrompts(list);
    } catch {
      setErrorMsg('Could not fetch prompts list.');
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    loadStats();
    if (tab === 'players') loadPlayers();
    if (tab === 'prompts') loadPrompts();
  }, [isAdmin, tab]);

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 pb-28 text-center">
        <div className="qv-card rounded-3xl p-8">
          <ShieldCheck className="h-12 w-12 text-rose-400 mx-auto" />
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            Admin access required
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            This dashboard is strictly protected by Firebase Security Rules and restricted to verified administrator accounts.
          </p>
        </div>
      </div>
    );
  }

  const flash = (msg: string) => {
    setErrorMsg('');
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 2800);
  };

  const handleSeed = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await seedStarterCatalog();
      await onRefreshCatalog();
      await loadStats();
      flash('Seeded 10 categories and 80 starter questions into Firestore.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Seed failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveQuestion = async () => {
    if (!editingQ) return;
    const safeId =
      editingQ.id.trim().replace(/[^a-zA-Z0-9_-]/g, '') ||
      `q-${Date.now()}`;
    if (editingQ.prompt.trim().length < 5) {
      setErrorMsg('Question prompt must be at least 5 characters.');
      return;
    }
    if (editingQ.options.some((o) => !o.trim())) {
      setErrorMsg('All 4 answer options are required.');
      return;
    }
    if (editingQ.imageUrl && !editingQ.imageUrl.startsWith('https://')) {
      setErrorMsg('Question image URL must start with https://');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    try {
      await saveQuestionAdmin(
        {
          ...editingQ,
          id: safeId,
          prompt: editingQ.prompt.trim(),
          explanation: editingQ.explanation.trim() || 'Answer verified by admin.',
          options: [
            editingQ.options[0].trim(),
            editingQ.options[1].trim(),
            editingQ.options[2].trim(),
            editingQ.options[3].trim(),
          ],
          imageUrl: editingQ.imageUrl.trim(),
        },
        isNewQ
      );
      setEditingQ(null);
      await onRefreshCatalog();
      await loadStats();
      flash(isNewQ ? 'Question added.' : 'Question updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save question.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    setBusy(true);
    try {
      await deleteQuestionAdmin(id);
      await onRefreshCatalog();
      await loadStats();
      flash('Question deleted.');
    } catch {
      setErrorMsg('Failed to delete question.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCategory = async () => {
    if (!editingC) return;
    const safeId =
      editingC.id.trim().replace(/[^a-zA-Z0-9_-]/g, '') ||
      editingC.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') ||
      `cat-${Date.now()}`;
    if (editingC.name.trim().length < 2) {
      setErrorMsg('Category name is required.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      await saveCategoryAdmin(
        {
          ...editingC,
          id: safeId,
          name: editingC.name.trim(),
          description: editingC.description.trim() || 'Custom trivia category.',
        },
        isNewC
      );
      setEditingC(null);
      await onRefreshCatalog();
      await loadStats();
      flash(isNewC ? 'Category added.' : 'Category updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setBusy(true);
    try {
      await deleteCategoryAdmin(id);
      await onRefreshCatalog();
      await loadStats();
      flash('Category deleted.');
    } catch {
      setErrorMsg('Failed to delete category.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleBan = async (p: UserProfile) => {
    setBusy(true);
    try {
      await toggleBanPlayerAdmin(p.uid, !p.isBanned);
      await loadPlayers();
      flash(p.isBanned ? `${p.displayName} unbanned.` : `${p.displayName} banned.`);
    } catch {
      setErrorMsg('Could not update player status.');
    } finally {
      setBusy(false);
    }
  };

  const filteredQuestions = questions.filter((q) => {
    const term = searchQ.trim().toLowerCase();
    if (!term) return true;
    return (
      q.prompt.toLowerCase().includes(term) ||
      q.category.toLowerCase().includes(term) ||
      q.difficulty.toLowerCase().includes(term)
    );
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 lg:pb-16 space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-sky-300 inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" /> Verified Admin Console
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
            Admin dashboard
          </h1>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            onRefreshCatalog();
            loadStats();
            if (tab === 'players') loadPlayers();
          }}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/[0.08] self-start sm:self-auto"
        >
          <RefreshCw className="h-4 w-4" />
          Sync Data
        </button>
      </div>

      {notice && (
        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/12 px-4 py-3 text-sm font-medium text-emerald-200">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-500/12 px-4 py-3 text-sm font-medium text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 rounded-2xl border border-white/10 bg-[#0d142a] p-1 w-fit">
        {(['overview', 'questions', 'categories', 'players', 'prompts'] as AdminTab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`min-h-[40px] rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold capitalize transition-all ${
              tab === t ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="qv-card rounded-2xl p-5">
              <p className="text-xs text-slate-400">Cloud Questions</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-white tabular-nums">
                {counts.questionsCount}
              </p>
            </div>
            <div className="qv-card rounded-2xl p-5">
              <p className="text-xs text-slate-400">Cloud Categories</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-white tabular-nums">
                {counts.categoriesCount}
              </p>
            </div>
            <div className="qv-card rounded-2xl p-5">
              <p className="text-xs text-slate-400">Registered Players</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-sky-300 tabular-nums">
                {counts.usersCount}
              </p>
            </div>
            <div className="qv-card rounded-2xl p-5">
              <p className="text-xs text-slate-400">Ranked Matches</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-purple-300 tabular-nums">
                {counts.matchesCount}
              </p>
            </div>
          </div>

          <section className="qv-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <h2 className="font-display text-xl font-bold text-white inline-flex items-center gap-2">
                <Database className="h-5 w-5 text-sky-300" />
                Database question bank
              </h2>
              <p className="mt-1 text-sm text-slate-300 max-w-xl">
                {usingCloudCatalog
                  ? 'Live cloud catalog is active! Any edits you make below sync directly to Firestore for all players.'
                  : 'Your app is currently serving the built-in 80-question catalog. Seed it once to Firestore so you can edit, add, or remove questions in the cloud.'}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleSeed}
              className="qv-cta min-h-[48px] rounded-xl px-6 py-2.5 text-sm font-bold text-white whitespace-nowrap disabled:opacity-50"
            >
              {busy ? 'Seeding…' : 'Seed Starter Bank'}
            </button>
          </section>
        </div>
      )}

      {/* Questions Management */}
      {tab === 'questions' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <input
              type="search"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search questions, category, or difficulty..."
              className="flex-1 max-w-md rounded-xl border border-white/12 bg-[#0b1228] px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={() => {
                setIsNewQ(true);
                setEditingQ({
                  ...EMPTY_QUESTION,
                  category: categories[0]?.name || 'General Knowledge',
                });
              }}
              className="qv-cta inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Add Question
            </button>
          </div>

          <div className="qv-card rounded-3xl divide-y divide-white/8 overflow-hidden">
            {filteredQuestions.map((q) => (
              <div key={q.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-sky-300">
                    {q.category} · {q.difficulty}
                  </p>
                  <p className="mt-1 text-sm sm:text-base font-semibold text-white">
                    {q.prompt}
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-300">
                    Answer: {q.options[q.correctIndex]}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewQ(false);
                      setEditingQ({ ...q, options: [...q.options] as [string, string, string, string] });
                    }}
                    aria-label="Edit question"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-slate-200 hover:bg-white/[0.1]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteQuestion(q.id)}
                    aria-label="Delete question"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Categories Management */}
      {tab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setIsNewC(true);
                setEditingC({ ...EMPTY_CATEGORY });
              }}
              className="qv-cta inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              Add Category
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <div key={cat.id} className="qv-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-white">{cat.name}</h3>
                    <span className={`text-xs font-semibold ${cat.isActive ? 'text-emerald-300' : 'text-slate-500'}`}>
                      {cat.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-400">{cat.description}</p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewC(false);
                      setEditingC({ ...cat });
                    }}
                    className="flex-1 min-h-[40px] rounded-xl border border-white/12 bg-white/[0.04] text-xs font-semibold text-white hover:bg-white/[0.1]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="min-h-[40px] rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Players Management */}
      {tab === 'players' && (
        <div className="qv-card rounded-3xl divide-y divide-white/8 overflow-hidden">
          {players.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">
              No registered cloud players found yet.
            </p>
          ) : (
            players.map((p) => (
              <div key={p.uid} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm sm:text-base font-bold text-white">
                    {p.displayName}{' '}
                    {p.isBanned && <span className="text-xs text-rose-400 font-semibold">(Banned)</span>}
                  </p>
                  <p className="text-xs text-slate-400 tabular-nums">
                    Level {p.level} · {p.xp} XP · {p.coins} coins · {p.totalQuizzes} matches
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleToggleBan(p)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
                    p.isBanned
                      ? 'bg-emerald-500/15 border border-emerald-400/30 text-emerald-200'
                      : 'bg-rose-500/12 border border-rose-400/30 text-rose-200'
                  }`}
                >
                  <Ban className="h-3.5 w-3.5" />
                  {p.isBanned ? 'Restore Player' : 'Suspend'}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Player Prompts Inbox */}
      {tab === 'prompts' && (
        <div className="qv-card rounded-3xl divide-y divide-white/8 overflow-hidden">
          {prompts.length === 0 ? (
            <div className="p-10 text-center">
              <MessageSquare className="h-8 w-8 text-slate-500 mx-auto" />
              <p className="mt-3 text-sm text-slate-400">
                No player prompts submitted yet.
              </p>
            </div>
          ) : (
            prompts.map((pr) => (
              <div
                key={pr.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-sky-300">
                    {pr.category} · from {pr.senderName} ·{' '}
                    <span className={pr.status === 'reviewed' ? 'text-emerald-300' : 'text-amber-300'}>
                      {pr.status}
                    </span>
                  </p>
                  <p className="mt-1 text-sm sm:text-base text-white leading-relaxed">
                    {pr.promptText}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {pr.status !== 'reviewed' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await markPromptReviewedAdmin(pr.id);
                          await loadPrompts();
                          flash('Prompt marked as reviewed.');
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Reviewed
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    aria-label="Delete prompt"
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await deletePromptAdmin(pr.id);
                        await loadPrompts();
                        flash('Prompt deleted.');
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-400/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Question Editor Modal */}
      {editingQ && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="qv-card w-full max-w-xl rounded-3xl p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                {isNewQ ? 'Add Question' : 'Edit Question'}
              </h2>
              <button type="button" onClick={() => setEditingQ(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-slate-300">Category</span>
                <select
                  value={editingQ.category}
                  onChange={(e) => setEditingQ({ ...editingQ, category: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3 py-2 text-sm text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs text-slate-300">Difficulty</span>
                <select
                  value={editingQ.difficulty}
                  onChange={(e) => setEditingQ({ ...editingQ, difficulty: e.target.value as Difficulty })}
                  className="mt-1 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3 py-2 text-sm text-white"
                >
                  {ALL_DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="text-xs text-slate-300">Question Prompt</span>
              <textarea
                rows={2}
                value={editingQ.prompt}
                onChange={(e) => setEditingQ({ ...editingQ, prompt: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3 py-2 text-sm text-white"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {([0, 1, 2, 3] as const).map((i) => (
                <label key={i} className="block">
                  <span className="text-xs text-slate-300">Option {['A', 'B', 'C', 'D'][i]}</span>
                  <input
                    type="text"
                    value={editingQ.options[i]}
                    onChange={(e) => {
                      const next = [...editingQ.options] as [string, string, string, string];
                      next[i] = e.target.value;
                      setEditingQ({ ...editingQ, options: next });
                    }}
                    className="mt-1 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3 py-2 text-sm text-white"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-slate-300">Correct Answer</span>
                <select
                  value={editingQ.correctIndex}
                  onChange={(e) =>
                    setEditingQ({ ...editingQ, correctIndex: Number(e.target.value) as 0 | 1 | 2 | 3 })
                  }
                  className="mt-1 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3 py-2 text-sm text-white"
                >
                  <option value={0}>Option A</option>
                  <option value={1}>Option B</option>
                  <option value={2}>Option C</option>
                  <option value={3}>Option D</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs text-slate-300">Optional Image URL (https://)</span>
                <input
                  type="url"
                  value={editingQ.imageUrl}
                  onChange={(e) => setEditingQ({ ...editingQ, imageUrl: e.target.value })}
                  placeholder="https://example.com/image.jpg"
                  className="mt-1 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3 py-2 text-sm text-white placeholder:text-slate-600"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs text-slate-300">Explanation</span>
              <textarea
                rows={2}
                value={editingQ.explanation}
                onChange={(e) => setEditingQ({ ...editingQ, explanation: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3 py-2 text-sm text-white"
              />
            </label>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditingQ(null)} className="min-h-[44px] rounded-xl border border-white/12 px-4 text-sm text-slate-200">
                Cancel
              </button>
              <button type="button" disabled={busy} onClick={handleSaveQuestion} className="qv-cta min-h-[44px] rounded-xl px-6 text-sm font-bold text-white">
                {busy ? 'Saving…' : 'Save Question'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Editor Modal */}
      {editingC && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="qv-card w-full max-w-md rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                {isNewC ? 'Add Category' : 'Edit Category'}
              </h2>
              <button type="button" onClick={() => setEditingC(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <label className="block">
              <span className="text-xs text-slate-300">Category Name</span>
              <input
                type="text"
                maxLength={40}
                value={editingC.name}
                onChange={(e) => setEditingC({ ...editingC, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="block">
              <span className="text-xs text-slate-300">Description</span>
              <input
                type="text"
                maxLength={160}
                value={editingC.description}
                onChange={(e) => setEditingC({ ...editingC, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="flex items-center gap-2 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={editingC.isActive}
                onChange={(e) => setEditingC({ ...editingC, isActive: e.target.checked })}
              />
              Visible to players
            </label>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditingC(null)} className="min-h-[44px] rounded-xl border border-white/12 px-4 text-sm text-slate-200">
                Cancel
              </button>
              <button type="button" disabled={busy} onClick={handleSaveCategory} className="qv-cta min-h-[44px] rounded-xl px-6 text-sm font-bold text-white">
                {busy ? 'Saving…' : 'Save Category'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
