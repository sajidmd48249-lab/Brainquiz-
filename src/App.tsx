import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, testFirestoreConnection } from './lib/firebase';
import {
  AnswerSummary,
  AppScreen,
  CategoryDoc,
  DifficultyFilter,
  GameMode,
  QuestionDoc,
  QuizConfig,
  QuizHistoryItem,
  QuizResultData,
  UserProfile,
} from './types/quizverse';
import { DEFAULT_CATEGORIES, DEFAULT_QUESTIONS } from './data/catalog';
import {
  appendGuestHistory,
  checkIsAdmin,
  createGuestProfile,
  ensureUserProfile,
  fetchUserHistory,
  loadCatalogFromFirestore,
  loadGuestHistory,
  loadSoundPref,
  persistCompletedQuiz,
  resetGuestCache,
  saveGuestProfile,
  saveSoundPref,
  signInWithGoogle,
  signOutPlayer,
  submitPlayerPrompt,
  updatePlayerProfileFields,
  updateSoundPreference,
} from './services/gameService';
import {
  calculateRewards,
  evaluateNewBadges,
  getDayKey,
  getYesterdayKey,
  levelFromXp,
  pickDailyQuestions,
  shuffle,
} from './utils/gameMath';
import { playClick, playLevelUp, playReward, playVictory } from './services/sound';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SplashScreen } from './components/SplashScreen';
import { Navbar } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { CategoriesView } from './components/CategoriesView';
import { QuizEngineView } from './components/QuizEngineView';
import { ResultsView } from './components/ResultsView';
import { MultiplayerView } from './components/MultiplayerView';
import { LeaderboardView } from './components/LeaderboardView';
import { AchievementsView } from './components/AchievementsView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { SendPromptModal } from './components/SendPromptModal';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [screen, setScreen] = useState<AppScreen>('home');

  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(() => createGuestProfile());
  const [history, setHistory] = useState<QuizHistoryItem[]>(() => loadGuestHistory());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundPref());
  const [defaultTimer, setDefaultTimer] = useState<15 | 30>(30);

  const [categories, setCategories] = useState<CategoryDoc[]>(DEFAULT_CATEGORIES);
  const [questions, setQuestions] = useState<QuestionDoc[]>(DEFAULT_QUESTIONS);
  const [usingCloudCatalog, setUsingCloudCatalog] = useState(false);

  const [quizConfig, setQuizConfig] = useState<QuizConfig | null>(null);
  const [quizRunKey, setQuizRunKey] = useState(0);
  const [lastResult, setLastResult] = useState<QuizResultData | null>(null);
  const [showSendPrompt, setShowSendPrompt] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  const refreshCatalog = useCallback(async (adminFlag = isAdmin) => {
    const res = await loadCatalogFromFirestore(adminFlag);
    setCategories(res.categories);
    setQuestions(res.questions);
    setUsingCloudCatalog(res.usingCloudCatalog);
  }, [isAdmin]);

  // Splash timer + startup Firestore connection test
  useEffect(() => {
    testFirestoreConnection();
    const timer = window.setTimeout(() => setShowSplash(false), 1250);
    return () => window.clearTimeout(timer);
  }, []);

  // Auth listener & initial catalog load (runs once cleanly on mount)
  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;
      setUser(currentUser);
      if (currentUser) {
        try {
          const [prof, adminFlag] = await Promise.all([
            ensureUserProfile(currentUser),
            checkIsAdmin(currentUser),
          ]);
          if (!active) return;
          setProfile(prof);
          setIsAdmin(adminFlag);
          const [hist, catalog] = await Promise.all([
            fetchUserHistory(currentUser.uid),
            loadCatalogFromFirestore(adminFlag),
          ]);
          if (!active) return;
          setHistory(hist);
          setCategories(catalog.categories);
          setQuestions(catalog.questions);
          setUsingCloudCatalog(catalog.usingCloudCatalog);
        } catch (err) {
          console.warn('Cloud sync warning:', err);
        }
      } else {
        setIsAdmin(false);
        setProfile(createGuestProfile());
        setHistory(loadGuestHistory());
        const catalog = await loadCatalogFromFirestore(false);
        if (!active) return;
        setCategories(catalog.categories);
        setQuestions(catalog.questions);
        setUsingCloudCatalog(catalog.usingCloudCatalog);
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const navigate = useCallback(
    (next: AppScreen) => {
      playClick(soundEnabled);
      setScreen(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [soundEnabled]
  );

  const handleSignIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      notify('Signed in! Your progress is now synced to the cloud.');
    } catch {
      notify('Sign-in was cancelled or blocked.');
    }
  }, [notify]);

  const handleSignOut = useCallback(async () => {
    await signOutPlayer();
    setScreen('home');
    notify('Signed out. Playing in Guest Mode.');
  }, [notify]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (user) {
        updateSoundPreference(user.uid, next).catch(() => {});
      } else {
        saveSoundPref(next);
      }
      return next;
    });
  }, [user]);

  const launchQuiz = useCallback(
    (params: {
      mode: GameMode;
      category: string;
      difficulty: DifficultyFilter;
      timerSeconds?: 15 | 30;
    }) => {
      let pool = questions.filter((q) => {
        const catOk = params.category === 'All' || q.category === params.category;
        const diffOk =
          params.difficulty === 'Mixed' || q.difficulty === params.difficulty;
        return catOk && diffOk;
      });

      if (pool.length === 0) pool = questions;

      let chosen: QuestionDoc[];
      if (params.mode === 'Daily Challenge') {
        chosen = pickDailyQuestions(questions);
      } else if (params.mode === 'Survival') {
        chosen = shuffle(pool).slice(0, Math.min(20, pool.length));
      } else {
        chosen = shuffle(pool).slice(0, Math.min(10, pool.length));
      }

      if (chosen.length === 0) return;

      const timerSec: 15 | 30 =
        params.mode === 'Time Attack'
          ? 15
          : params.timerSeconds ?? defaultTimer;

      setQuizConfig({
        mode: params.mode,
        category: params.category === 'All' ? 'All Categories' : params.category,
        difficulty: params.difficulty,
        timerSeconds: timerSec,
        questions: chosen,
      });
      setQuizRunKey((k) => k + 1);
      setScreen('quiz');
      window.scrollTo({ top: 0 });
    },
    [defaultTimer, questions]
  );

  const handleClaimLoginReward = useCallback(async () => {
    const today = getDayKey();
    if (profile.lastLoginRewardDate === today) return;

    const nextXp = profile.xp + 40;
    const nextCoins = profile.coins + 60;
    const nextLevel = levelFromXp(nextXp);
    const updated: UserProfile = {
      ...profile,
      xp: nextXp,
      coins: nextCoins,
      level: nextLevel,
      lastLoginRewardDate: today,
    };

    setProfile(updated);
    playReward(soundEnabled);
    notify('Daily login bonus claimed: +60 Coins & +40 XP!');

    if (user) {
      await updatePlayerProfileFields(user.uid, {
        xp: nextXp,
        coins: nextCoins,
        level: nextLevel,
        lastLoginRewardDate: today,
      });
    } else {
      saveGuestProfile(updated);
    }
  }, [notify, profile, soundEnabled, user]);

  const handleSaveProfile = useCallback(
    async (displayName: string, avatar: string) => {
      const updated = { ...profile, displayName, avatar };
      setProfile(updated);
      if (user) {
        await updatePlayerProfileFields(user.uid, { displayName, avatar });
        notify('Profile updated in the cloud.');
      } else {
        saveGuestProfile(updated);
        notify('Profile updated locally.');
      }
    },
    [notify, profile, user]
  );

  const handleFinishQuiz = useCallback(
    async (
      answers: AnswerSummary[],
      maxCombo: number,
      score: number,
      totalTimeSec: number
    ) => {
      if (!quizConfig) return;
      const totalQuestions = answers.length;
      const correctCount = answers.filter((a) => a.isCorrect).length;
      const skippedCount = answers.filter((a) => a.skipped).length;
      const wrongCount = totalQuestions - correctCount - skippedCount;
      const accuracy =
        totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

      const { xpEarned, coinsEarned } = calculateRewards({
        mode: quizConfig.mode,
        correctCount,
        accuracy,
        maxCombo,
        difficulty: quizConfig.difficulty,
      });

      const today = getDayKey();
      const yesterday = getYesterdayKey();
      let nextStreak = profile.currentStreak;
      let nextBestStreak = profile.bestStreak;
      let nextLastDaily = profile.lastDailyDate;

      if (quizConfig.mode === 'Daily Challenge' && profile.lastDailyDate !== today) {
        nextStreak = profile.lastDailyDate === yesterday ? profile.currentStreak + 1 : 1;
        nextBestStreak = Math.max(nextBestStreak, nextStreak);
        nextLastDaily = today;
      }

      const nextXp = profile.xp + xpEarned;
      const nextLevel = levelFromXp(nextXp);
      const leveledUp = nextLevel > profile.level;
      const nextTotalQuizzes = profile.totalQuizzes + 1;
      const nextTotalCorrect = profile.totalCorrect + correctCount;
      const nextTotalQuestions = profile.totalQuestions + totalQuestions;

      const partialResult = {
        mode: quizConfig.mode,
        category: quizConfig.category,
        difficulty: quizConfig.difficulty,
        score,
        correctCount,
        wrongCount,
        skippedCount,
        totalQuestions,
        accuracy,
        timeTakenSec: totalTimeSec,
        maxCombo,
        xpEarned,
        coinsEarned,
        answers,
      };

      const newBadges = evaluateNewBadges(
        profile,
        partialResult,
        nextTotalQuizzes,
        nextTotalCorrect,
        nextLevel,
        nextStreak
      );

      const finalResult: QuizResultData = {
        ...partialResult,
        leveledUp,
        newLevel: nextLevel,
        newBadges,
      };

      const nextProfile: UserProfile = {
        ...profile,
        xp: nextXp,
        level: nextLevel,
        coins: profile.coins + coinsEarned,
        totalQuizzes: nextTotalQuizzes,
        totalCorrect: nextTotalCorrect,
        totalQuestions: nextTotalQuestions,
        bestScore: Math.max(profile.bestScore, score),
        bestCombo: Math.max(profile.bestCombo, maxCombo),
        currentStreak: nextStreak,
        bestStreak: nextBestStreak,
        lastDailyDate: nextLastDaily,
        unlockedBadges: Array.from(new Set([...profile.unlockedBadges, ...newBadges])).slice(0, 30),
      };

      const histItem: QuizHistoryItem = {
        id: `h-${Date.now()}`,
        uid: user ? user.uid : 'guest',
        mode: quizConfig.mode,
        category: quizConfig.category,
        difficulty: quizConfig.difficulty,
        score,
        correctCount,
        wrongCount,
        accuracy,
        timeTakenSec: totalTimeSec,
        xpEarned,
        coinsEarned,
        maxCombo,
        dateISO: new Date().toISOString(),
      };

      setLastResult(finalResult);
      setProfile(nextProfile);
      setHistory((prev) => [histItem, ...prev].slice(0, 20));
      setScreen('results');
      window.scrollTo({ top: 0 });

      if (leveledUp) {
        playLevelUp(soundEnabled);
      } else {
        playVictory(soundEnabled);
      }

      if (user) {
        persistCompletedQuiz({
          user,
          profile,
          nextProfile,
          result: finalResult,
        }).catch(() => {});
      } else {
        saveGuestProfile(nextProfile);
        appendGuestHistory(histItem);
      }
    },
    [profile, quizConfig, soundEnabled, user]
  );

  const handleMultiplayerFinished = useCallback(
    async (score: number, correctCount: number, totalQuestions: number) => {
      if (!user) return;
      const accuracy =
        totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
      const { xpEarned, coinsEarned } = calculateRewards({
        mode: 'Multiplayer',
        correctCount,
        accuracy,
        maxCombo: Math.min(correctCount, 3),
        difficulty: 'Mixed',
      });
      const nextXp = profile.xp + xpEarned;
      const nextLevel = levelFromXp(nextXp);
      const nextProfile: UserProfile = {
        ...profile,
        xp: nextXp,
        level: nextLevel,
        coins: profile.coins + coinsEarned,
        totalQuizzes: profile.totalQuizzes + 1,
        totalCorrect: profile.totalCorrect + correctCount,
        totalQuestions: profile.totalQuestions + totalQuestions,
        bestScore: Math.max(profile.bestScore, score),
        unlockedBadges: Array.from(
          new Set([...profile.unlockedBadges, 'multiplayer_ace'])
        ).slice(0, 30),
      };
      setProfile(nextProfile);
      const resData: QuizResultData = {
        mode: 'Multiplayer',
        category: 'Live Duel',
        difficulty: 'Mixed',
        score,
        correctCount,
        wrongCount: Math.max(0, totalQuestions - correctCount),
        skippedCount: 0,
        totalQuestions,
        accuracy,
        timeTakenSec: totalQuestions * 10,
        maxCombo: Math.min(correctCount, 3),
        xpEarned,
        coinsEarned,
        leveledUp: nextLevel > profile.level,
        newLevel: nextLevel,
        newBadges: profile.unlockedBadges.includes('multiplayer_ace')
          ? []
          : ['multiplayer_ace'],
        answers: [],
      };
      persistCompletedQuiz({
        user,
        profile,
        nextProfile,
        result: resData,
      }).catch(() => {});
    },
    [profile, user]
  );

  const handleResetGuest = useCallback(() => {
    const fresh = resetGuestCache();
    setProfile(fresh);
    setHistory([]);
    notify('Local guest data cleared.');
  }, [notify]);

  return (
    <ErrorBoundary>
      {showSplash && <SplashScreen />}

      <div className="qv-canvas min-h-[100dvh] flex flex-col text-slate-100">
        {screen !== 'quiz' && (
          <Navbar
            screen={screen}
            onNavigate={navigate}
            profile={profile}
            isSignedIn={Boolean(user)}
            isAdmin={isAdmin}
            onSignIn={handleSignIn}
          />
        )}

        <main className="flex-1">
          {screen === 'home' && (
            <HomeView
              profile={profile}
              categories={categories}
              questionCount={questions.length}
              isSignedIn={Boolean(user)}
              onPlayNow={() =>
                launchQuiz({
                  mode: 'Classic',
                  category: 'All',
                  difficulty: 'Mixed',
                  timerSeconds: defaultTimer,
                })
              }
              onQuickQuiz={() =>
                launchQuiz({
                  mode: 'Time Attack',
                  category: 'All',
                  difficulty: 'Mixed',
                  timerSeconds: 15,
                })
              }
              onStartMode={(mode) =>
                launchQuiz({
                  mode,
                  category: 'All',
                  difficulty: 'Mixed',
                  timerSeconds: mode === 'Time Attack' ? 15 : defaultTimer,
                })
              }
              onSelectCategoryQuick={(categoryName) =>
                launchQuiz({
                  mode: 'Classic',
                  category: categoryName,
                  difficulty: 'Mixed',
                  timerSeconds: defaultTimer,
                })
              }
              onNavigate={navigate}
              onClaimLoginReward={handleClaimLoginReward}
              onOpenSendPrompt={() => setShowSendPrompt(true)}
            />
          )}

          {screen === 'categories' && (
            <CategoriesView
              categories={categories}
              questions={questions}
              defaultTimer={defaultTimer}
              onLaunchCustom={(params) => launchQuiz(params)}
            />
          )}

          {screen === 'quiz' && quizConfig && (
            <QuizEngineView
              key={quizRunKey}
              config={quizConfig}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              onExit={() => navigate('home')}
              onFinish={handleFinishQuiz}
            />
          )}

          {screen === 'results' && lastResult && (
            <ResultsView
              result={lastResult}
              onPlayAgain={() =>
                launchQuiz({
                  mode: lastResult.mode,
                  category:
                    lastResult.category === 'All Categories'
                      ? 'All'
                      : lastResult.category,
                  difficulty: lastResult.difficulty,
                  timerSeconds:
                    lastResult.mode === 'Time Attack' ? 15 : defaultTimer,
                })
              }
              onGoHome={() => navigate('home')}
            />
          )}

          {screen === 'multiplayer' && (
            <MultiplayerView
              user={user}
              profile={profile}
              categories={categories}
              questions={questions}
              soundEnabled={soundEnabled}
              onSignIn={handleSignIn}
              onMatchFinished={handleMultiplayerFinished}
            />
          )}

          {screen === 'leaderboard' && (
            <LeaderboardView currentUid={user?.uid || 'guest'} />
          )}

          {screen === 'achievements' && <AchievementsView profile={profile} />}

          {screen === 'profile' && (
            <ProfileView
              profile={profile}
              history={history}
              isSignedIn={Boolean(user)}
              onSignIn={handleSignIn}
              onSaveProfile={handleSaveProfile}
              onClaimLoginReward={handleClaimLoginReward}
            />
          )}

          {screen === 'settings' && (
            <SettingsView
              soundEnabled={soundEnabled}
              defaultTimer={defaultTimer}
              isSignedIn={Boolean(user)}
              userEmail={user?.email || null}
              isAdmin={isAdmin}
              onToggleSound={handleToggleSound}
              onChangeDefaultTimer={setDefaultTimer}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onOpenAdmin={() => navigate('admin')}
              onResetGuestData={handleResetGuest}
            />
          )}

          {screen === 'admin' && (
            <AdminDashboardView
              isAdmin={isAdmin}
              categories={categories}
              questions={questions}
              usingCloudCatalog={usingCloudCatalog}
              onRefreshCatalog={() => refreshCatalog(isAdmin)}
            />
          )}
        </main>

        <SendPromptModal
          open={showSendPrompt}
          categories={categories}
          isSignedIn={Boolean(user)}
          onClose={() => setShowSendPrompt(false)}
          onSubmit={async (category, promptText) => {
            await submitPlayerPrompt({
              user,
              senderName: profile.displayName,
              category,
              promptText,
            });
            notify('Prompt sent! Thanks for contributing to QUIZVERSE.');
          }}
        />

        {/* Subtle Non-Blocking Toast Feedback */}
        {toast && (
          <div
            role="status"
            className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-2xl border border-sky-400/35 bg-[#0c142c]/95 backdrop-blur-md px-5 py-3 text-sm font-semibold text-white shadow-xl animate-pop-in"
          >
            {toast}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
