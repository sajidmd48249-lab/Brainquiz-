import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  CategoryDoc,
  DifficultyFilter,
  LeaderboardEntry,
  MultiplayerRoom,
  PromptSubmission,
  QuestionDoc,
  QuizHistoryItem,
  QuizResultData,
  RoomPlayer,
  UserProfile,
} from '../types/quizverse';
import { DEFAULT_CATEGORIES, DEFAULT_QUESTIONS } from '../data/catalog';
import { getDayKey, getWeekKey } from '../utils/gameMath';

const GUEST_STORAGE_KEY = 'quizverse_guest_profile_v1';
const GUEST_HISTORY_KEY = 'quizverse_guest_history_v1';
const GUEST_SOUND_KEY = 'quizverse_sound_v1';

export function createGuestProfile(): UserProfile {
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as UserProfile;
    }
  } catch {
    // ignore
  }
  return {
    uid: 'guest',
    displayName: 'Guest Player',
    avatar: 'cyber',
    xp: 0,
    level: 1,
    coins: 120,
    totalQuizzes: 0,
    totalCorrect: 0,
    totalQuestions: 0,
    bestScore: 0,
    bestCombo: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastDailyDate: '',
    lastLoginRewardDate: '',
    unlockedBadges: [],
    isBanned: false,
  };
}

export function saveGuestProfile(profile: UserProfile): void {
  try {
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadGuestHistory(): QuizHistoryItem[] {
  try {
    const raw = window.localStorage.getItem(GUEST_HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as QuizHistoryItem[];
  } catch {
    return [];
  }
}

export function appendGuestHistory(item: QuizHistoryItem): void {
  try {
    const current = loadGuestHistory();
    window.localStorage.setItem(
      GUEST_HISTORY_KEY,
      JSON.stringify([item, ...current].slice(0, 20))
    );
  } catch {
    // ignore
  }
}

export function loadSoundPref(): boolean {
  try {
    const raw = window.localStorage.getItem(GUEST_SOUND_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundPref(enabled: boolean): void {
  try {
    window.localStorage.setItem(GUEST_SOUND_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export function resetGuestCache(): UserProfile {
  try {
    window.localStorage.removeItem(GUEST_STORAGE_KEY);
    window.localStorage.removeItem(GUEST_HISTORY_KEY);
  } catch {
    // ignore
  }
  return createGuestProfile();
}

// ---------------------------------------------------------------------------
// Auth & Profile
// ---------------------------------------------------------------------------
export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

function timestampToISO(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'account');

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || 'Player').slice(0, 40),
        avatar: String(data.avatar || 'cyber').slice(0, 32),
        xp: Number(data.xp || 0),
        level: Number(data.level || 1),
        coins: Number(data.coins || 0),
        totalQuizzes: Number(data.totalQuizzes || 0),
        totalCorrect: Number(data.totalCorrect || 0),
        totalQuestions: Number(data.totalQuestions || 0),
        bestScore: Number(data.bestScore || 0),
        bestCombo: Number(data.bestCombo || 0),
        currentStreak: Number(data.currentStreak || 0),
        bestStreak: Number(data.bestStreak || 0),
        lastDailyDate: String(data.lastDailyDate || ''),
        lastLoginRewardDate: String(data.lastLoginRewardDate || ''),
        unlockedBadges: Array.isArray(data.unlockedBadges) ? data.unlockedBadges : [],
        isBanned: Boolean(data.isBanned),
      };
    }

    const cleanName = (user.displayName || 'Player').trim().slice(0, 40) || 'Player';
    const newProfile: UserProfile = {
      uid: user.uid,
      displayName: cleanName,
      avatar: 'cyber',
      xp: 0,
      level: 1,
      coins: 150,
      totalQuizzes: 0,
      totalCorrect: 0,
      totalQuestions: 0,
      bestScore: 0,
      bestCombo: 0,
      currentStreak: 0,
      bestStreak: 0,
      lastDailyDate: '',
      lastLoginRewardDate: '',
      unlockedBadges: [],
      isBanned: false,
    };

    const batch = writeBatch(db);
    batch.set(userRef, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(privateRef, {
      uid: user.uid,
      email: (user.email || '').slice(0, 120),
      soundEnabled: loadSoundPref(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function updatePlayerProfileFields(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'avatar'
      | 'xp'
      | 'level'
      | 'coins'
      | 'totalQuizzes'
      | 'totalCorrect'
      | 'totalQuestions'
      | 'bestScore'
      | 'bestCombo'
      | 'currentStreak'
      | 'bestStreak'
      | 'lastDailyDate'
      | 'lastLoginRewardDate'
      | 'unlockedBadges'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSoundPreference(uid: string, soundEnabled: boolean): Promise<void> {
  saveSoundPref(soundEnabled);
  const path = `users/${uid}/private/account`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'account'), {
      soundEnabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserHistory(uid: string): Promise<QuizHistoryItem[]> {
  const path = `users/${uid}/history`;
  try {
    const q = query(
      collection(db, path),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid),
        mode: data.mode,
        category: String(data.category),
        difficulty: data.difficulty,
        score: Number(data.score || 0),
        correctCount: Number(data.correctCount || 0),
        wrongCount: Number(data.wrongCount || 0),
        accuracy: Number(data.accuracy || 0),
        timeTakenSec: Number(data.timeTakenSec || 0),
        xpEarned: Number(data.xpEarned || 0),
        coinsEarned: Number(data.coinsEarned || 0),
        maxCombo: Number(data.maxCombo || 0),
        dateISO: timestampToISO(data.createdAt),
      } as QuizHistoryItem;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function persistCompletedQuiz(params: {
  user: User;
  profile: UserProfile;
  nextProfile: UserProfile;
  result: QuizResultData;
}): Promise<void> {
  const { user, nextProfile, result } = params;
  try {
    const userRef = doc(db, 'users', user.uid);
    const historyRef = doc(collection(db, 'users', user.uid, 'history'));
    const leaderboardRef = doc(collection(db, 'leaderboard'));

    const batch = writeBatch(db);
    batch.update(userRef, {
      xp: nextProfile.xp,
      level: nextProfile.level,
      coins: nextProfile.coins,
      totalQuizzes: nextProfile.totalQuizzes,
      totalCorrect: nextProfile.totalCorrect,
      totalQuestions: nextProfile.totalQuestions,
      bestScore: nextProfile.bestScore,
      bestCombo: nextProfile.bestCombo,
      currentStreak: nextProfile.currentStreak,
      bestStreak: nextProfile.bestStreak,
      lastDailyDate: nextProfile.lastDailyDate,
      unlockedBadges: nextProfile.unlockedBadges,
      updatedAt: serverTimestamp(),
    });

    batch.set(historyRef, {
      uid: user.uid,
      mode: result.mode,
      category: result.category.slice(0, 50),
      difficulty: result.difficulty,
      score: Math.min(100000, Math.max(0, result.score)),
      correctCount: result.correctCount,
      wrongCount: result.wrongCount,
      accuracy: result.accuracy,
      timeTakenSec: Math.min(3600, Math.max(0, result.timeTakenSec)),
      xpEarned: result.xpEarned,
      coinsEarned: result.coinsEarned,
      maxCombo: result.maxCombo,
      createdAt: serverTimestamp(),
    });

    if (result.mode !== 'Practice' && result.score > 0) {
      batch.set(leaderboardRef, {
        uid: user.uid,
        displayName: nextProfile.displayName.slice(0, 40),
        avatar: nextProfile.avatar.slice(0, 32),
        mode: result.mode,
        category: result.category.slice(0, 40),
        score: Math.min(100000, Math.max(0, result.score)),
        accuracy: result.accuracy,
        dayKey: getDayKey(),
        weekKey: getWeekKey(),
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

// ---------------------------------------------------------------------------
// Catalog Loading (Live Firestore merged with built-in catalog fallback)
// ---------------------------------------------------------------------------
export async function loadCatalogFromFirestore(isAdminUser = false): Promise<{
  categories: CategoryDoc[];
  questions: QuestionDoc[];
  usingCloudCatalog: boolean;
}> {
  try {
    const catQuery = isAdminUser
      ? query(collection(db, 'categories'), limit(50))
      : query(collection(db, 'categories'), where('isActive', '==', true), limit(50));

    const qQuery = query(
      collection(db, 'questions'),
      where('correctIndex', '>=', 0),
      limit(300)
    );

    const [catSnap, qSnap] = await Promise.all([getDocs(catQuery), getDocs(qQuery)]);

    const cloudCategories: CategoryDoc[] = catSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        name: String(data.name || ''),
        description: String(data.description || ''),
        icon: String(data.icon || 'Compass'),
        accent: String(data.accent || 'from-indigo-500 to-purple-600'),
        isActive: Boolean(data.isActive),
      };
    });

    const cloudQuestions: QuestionDoc[] = qSnap.docs.map((d) => {
      const data = d.data();
      const opts = Array.isArray(data.options) ? data.options : ['', '', '', ''];
      return {
        id: String(data.id || d.id),
        category: String(data.category || 'General Knowledge'),
        difficulty: data.difficulty,
        prompt: String(data.prompt || ''),
        options: [
          String(opts[0] || ''),
          String(opts[1] || ''),
          String(opts[2] || ''),
          String(opts[3] || ''),
        ],
        correctIndex: Number(data.correctIndex || 0) as 0 | 1 | 2 | 3,
        explanation: String(data.explanation || ''),
        imageUrl: String(data.imageUrl || ''),
      };
    });

    const usingCloudCatalog = cloudCategories.length > 0 || cloudQuestions.length > 0;
    return {
      categories: cloudCategories.length > 0 ? cloudCategories : DEFAULT_CATEGORIES,
      questions: cloudQuestions.length > 0 ? cloudQuestions : DEFAULT_QUESTIONS,
      usingCloudCatalog,
    };
  } catch {
    return {
      categories: DEFAULT_CATEGORIES,
      questions: DEFAULT_QUESTIONS,
      usingCloudCatalog: false,
    };
  }
}

// ---------------------------------------------------------------------------
// Real Player Leaderboards (Daily / Weekly / All-Time)
// ---------------------------------------------------------------------------
export async function fetchLeaderboard(
  period: 'daily' | 'weekly' | 'all'
): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    let q;
    if (period === 'daily') {
      q = query(
        collection(db, path),
        where('score', '>=', 0),
        where('dayKey', '==', getDayKey()),
        orderBy('score', 'desc'),
        limit(25)
      );
    } else if (period === 'weekly') {
      q = query(
        collection(db, path),
        where('score', '>=', 0),
        where('weekKey', '==', getWeekKey()),
        orderBy('score', 'desc'),
        limit(25)
      );
    } else {
      q = query(
        collection(db, path),
        where('score', '>=', 0),
        orderBy('score', 'desc'),
        limit(25)
      );
    }

    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid),
        displayName: String(data.displayName || 'Player'),
        avatar: String(data.avatar || 'cyber'),
        mode: data.mode,
        category: String(data.category || 'Mixed'),
        score: Number(data.score || 0),
        accuracy: Number(data.accuracy || 0),
        dayKey: String(data.dayKey || ''),
        weekKey: String(data.weekKey || ''),
        dateISO: timestampToISO(data.createdAt),
      } as LeaderboardEntry;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// Real-Time Multiplayer Rooms (Firestore onSnapshot)
// ---------------------------------------------------------------------------
export async function createMultiplayerRoom(params: {
  roomId: string;
  user: User;
  profile: UserProfile;
  category: string;
  difficulty: DifficultyFilter;
  questionIds: string[];
}): Promise<void> {
  const { roomId, user, profile, category, difficulty, questionIds } = params;
  const roomRef = doc(db, 'rooms', roomId);
  const playerRef = doc(db, 'rooms', roomId, 'players', user.uid);
  try {
    const batch = writeBatch(db);
    batch.set(roomRef, {
      roomId,
      hostUid: user.uid,
      category: category.slice(0, 40),
      difficulty,
      status: 'waiting',
      questionIds: questionIds.slice(0, 15),
      currentIndex: 0,
      playerCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(playerRef, {
      uid: user.uid,
      displayName: profile.displayName.slice(0, 40),
      avatar: profile.avatar.slice(0, 32),
      score: 0,
      correctCount: 0,
      answeredIndex: -1,
      isReady: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `rooms/${roomId}`);
  }
}

export async function joinMultiplayerRoom(params: {
  roomId: string;
  user: User;
  profile: UserProfile;
}): Promise<MultiplayerRoom> {
  const code = params.roomId.trim().toUpperCase();
  const roomRef = doc(db, 'rooms', code);
  try {
    const snap = await getDoc(roomRef);
    if (!snap.exists()) {
      throw new Error('Room code not found. Double-check the 6-character code.');
    }
    const data = snap.data();
    if (data.status !== 'waiting') {
      throw new Error('This match has already started or ended.');
    }
    const playerRef = doc(db, 'rooms', code, 'players', params.user.uid);
    const existingPlayer = await getDoc(playerRef);
    if (!existingPlayer.exists()) {
      if (Number(data.playerCount || 0) >= 8) {
        throw new Error('This room is full (max 8 players).');
      }
      const batch = writeBatch(db);
      batch.set(playerRef, {
        uid: params.user.uid,
        displayName: params.profile.displayName.slice(0, 40),
        avatar: params.profile.avatar.slice(0, 32),
        score: 0,
        correctCount: 0,
        answeredIndex: -1,
        isReady: true,
        updatedAt: serverTimestamp(),
      });
      batch.update(roomRef, {
        playerCount: Number(data.playerCount || 1) + 1,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    }
    return {
      roomId: String(data.roomId),
      hostUid: String(data.hostUid),
      category: String(data.category),
      difficulty: data.difficulty,
      status: data.status,
      questionIds: Array.isArray(data.questionIds) ? data.questionIds : [],
      currentIndex: Number(data.currentIndex || 0),
      playerCount: Number(data.playerCount || 1),
    };
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Room code') || error.message.includes('match has') || error.message.includes('full'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `rooms/${code}`);
  }
}

export function subscribeRoom(
  roomId: string,
  onData: (room: MultiplayerRoom | null) => void,
  onErr?: (err: Error) => void
): () => void {
  const path = `rooms/${roomId}`;
  return onSnapshot(
    doc(db, 'rooms', roomId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        roomId: String(data.roomId),
        hostUid: String(data.hostUid),
        category: String(data.category),
        difficulty: data.difficulty,
        status: data.status,
        questionIds: Array.isArray(data.questionIds) ? data.questionIds : [],
        currentIndex: Number(data.currentIndex || 0),
        playerCount: Number(data.playerCount || 1),
      });
    },
    (error) => {
      if (onErr) onErr(error);
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeRoomPlayers(
  roomId: string,
  onData: (players: RoomPlayer[]) => void
): () => void {
  const path = `rooms/${roomId}/players`;
  const q = query(collection(db, path), where('score', '>=', 0), orderBy('score', 'desc'), limit(8));
  return onSnapshot(
    q,
    (snap) => {
      const players: RoomPlayer[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid),
          displayName: String(data.displayName || 'Player'),
          avatar: String(data.avatar || 'cyber'),
          score: Number(data.score || 0),
          correctCount: Number(data.correctCount || 0),
          answeredIndex: Number(data.answeredIndex ?? -1),
          isReady: Boolean(data.isReady),
        };
      });
      onData(players);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateRoomState(
  roomId: string,
  updates: { status?: 'playing' | 'finished'; currentIndex?: number }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}`);
  }
}

export async function updateRoomPlayerProgress(params: {
  roomId: string;
  uid: string;
  score: number;
  correctCount: number;
  answeredIndex: number;
}): Promise<void> {
  const path = `rooms/${params.roomId}/players/${params.uid}`;
  try {
    await updateDoc(doc(db, path), {
      score: Math.min(100000, Math.max(0, params.score)),
      correctCount: params.correctCount,
      answeredIndex: params.answeredIndex,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveRoomPlayer(roomId: string, uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rooms', roomId, 'players', uid));
  } catch {
    // Ignore cleanup errors on unmount
  }
}

// ---------------------------------------------------------------------------
// Admin Operations (Protected by Firestore isAdmin() rules)
// ---------------------------------------------------------------------------
export async function seedStarterCatalog(): Promise<void> {
  try {
    // Write categories in one batch (10 docs)
    const catBatch = writeBatch(db);
    for (const cat of DEFAULT_CATEGORIES) {
      catBatch.set(doc(db, 'categories', cat.id), {
        ...cat,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await catBatch.commit();

    // Write starter questions in safe batches of 20
    for (let i = 0; i < DEFAULT_QUESTIONS.length; i += 20) {
      const slice = DEFAULT_QUESTIONS.slice(i, i + 20);
      const qBatch = writeBatch(db);
      for (const q of slice) {
        qBatch.set(doc(db, 'questions', q.id), {
          ...q,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await qBatch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'questions');
  }
}

export async function saveCategoryAdmin(cat: CategoryDoc, isNew: boolean): Promise<void> {
  const ref = doc(db, 'categories', cat.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ...cat,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        accent: cat.accent,
        isActive: cat.isActive,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${cat.id}`);
  }
}

export async function deleteCategoryAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

export async function saveQuestionAdmin(q: QuestionDoc, isNew: boolean): Promise<void> {
  const ref = doc(db, 'questions', q.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ...q,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        category: q.category,
        difficulty: q.difficulty,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        imageUrl: q.imageUrl,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `questions/${q.id}`);
  }
}

export async function deleteQuestionAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'questions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `questions/${id}`);
  }
}

export async function fetchAllPlayersAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || 'Player'),
        avatar: String(data.avatar || 'cyber'),
        xp: Number(data.xp || 0),
        level: Number(data.level || 1),
        coins: Number(data.coins || 0),
        totalQuizzes: Number(data.totalQuizzes || 0),
        totalCorrect: Number(data.totalCorrect || 0),
        totalQuestions: Number(data.totalQuestions || 0),
        bestScore: Number(data.bestScore || 0),
        bestCombo: Number(data.bestCombo || 0),
        currentStreak: Number(data.currentStreak || 0),
        bestStreak: Number(data.bestStreak || 0),
        lastDailyDate: String(data.lastDailyDate || ''),
        lastLoginRewardDate: String(data.lastLoginRewardDate || ''),
        unlockedBadges: Array.isArray(data.unlockedBadges) ? data.unlockedBadges : [],
        isBanned: Boolean(data.isBanned),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function toggleBanPlayerAdmin(uid: string, isBanned: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      isBanned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchAdminCounts(): Promise<{
  usersCount: number;
  questionsCount: number;
  categoriesCount: number;
  matchesCount: number;
}> {
  try {
    const [u, q, c, m] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(query(collection(db, 'questions'), where('correctIndex', '>=', 0))),
      getCountFromServer(collection(db, 'categories')),
      getCountFromServer(query(collection(db, 'leaderboard'), where('score', '>=', 0))),
    ]);
    return {
      usersCount: u.data().count,
      questionsCount: q.data().count,
      categoriesCount: c.data().count,
      matchesCount: m.data().count,
    };
  } catch {
    return { usersCount: 0, questionsCount: 0, categoriesCount: 0, matchesCount: 0 };
  }
}

// ---------------------------------------------------------------------------
// Player-Submitted Prompts (Saved to Firestore when signed in, local fallback)
// ---------------------------------------------------------------------------
const GUEST_PROMPTS_KEY = 'quizverse_guest_prompts_v1';

export async function submitPlayerPrompt(params: {
  user: User | null;
  senderName: string;
  category: string;
  promptText: string;
}): Promise<void> {
  const promptId = `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const cleanText = params.promptText.trim().slice(0, 400);
  const cleanCategory = params.category.trim().slice(0, 40);
  const cleanSender = params.senderName.trim().slice(0, 40) || 'Player';

  if (!params.user) {
    try {
      const existingRaw = window.localStorage.getItem(GUEST_PROMPTS_KEY);
      const list: PromptSubmission[] = existingRaw ? JSON.parse(existingRaw) : [];
      list.unshift({
        id: promptId,
        uid: 'guest',
        senderName: cleanSender,
        category: cleanCategory,
        promptText: cleanText,
        status: 'pending',
        dateISO: new Date().toISOString(),
      });
      window.localStorage.setItem(GUEST_PROMPTS_KEY, JSON.stringify(list.slice(0, 20)));
    } catch {
      // ignore storage errors
    }
    return;
  }

  const path = `prompts/${promptId}`;
  try {
    await setDoc(doc(db, 'prompts', promptId), {
      id: promptId,
      uid: params.user.uid,
      senderName: cleanSender,
      category: cleanCategory,
      promptText: cleanText,
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPromptsAdmin(): Promise<PromptSubmission[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'prompts'), orderBy('createdAt', 'desc'), limit(50))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        uid: String(data.uid || ''),
        senderName: String(data.senderName || 'Player'),
        category: String(data.category || 'General Knowledge'),
        promptText: String(data.promptText || ''),
        status: data.status === 'reviewed' ? 'reviewed' : 'pending',
        dateISO: timestampToISO(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'prompts');
  }
}

export async function markPromptReviewedAdmin(promptId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'prompts', promptId), { status: 'reviewed' });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `prompts/${promptId}`);
  }
}

export async function deletePromptAdmin(promptId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'prompts', promptId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `prompts/${promptId}`);
  }
}

// Helper kept exported so callers don't need extra imports
export { addDoc };
