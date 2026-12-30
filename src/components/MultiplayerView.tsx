import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Crown,
  LogIn,
  Play,
  Swords,
  Users,
  XCircle,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  CategoryDoc,
  DifficultyFilter,
  MultiplayerRoom,
  QuestionDoc,
  RoomPlayer,
  UserProfile,
} from '../types/quizverse';
import { QUIZVERSE_IMAGES } from '../data/catalog';
import {
  createMultiplayerRoom,
  joinMultiplayerRoom,
  leaveRoomPlayer,
  subscribeRoom,
  subscribeRoomPlayers,
  updateRoomPlayerProgress,
  updateRoomState,
} from '../services/gameService';
import {
  calculateAnswerScore,
  generateRoomCode,
  shuffle,
} from '../utils/gameMath';
import { playCorrect, playVictory, playWrong } from '../services/sound';
import { AvatarBadge } from './AvatarBadge';

interface MultiplayerViewProps {
  user: User | null;
  profile: UserProfile;
  categories: CategoryDoc[];
  questions: QuestionDoc[];
  soundEnabled: boolean;
  onSignIn: () => void;
  onMatchFinished?: (score: number, correctCount: number, totalQuestions: number) => void;
}

export function MultiplayerView({
  user,
  profile,
  categories,
  questions,
  soundEnabled,
  onSignIn,
  onMatchFinished,
}: MultiplayerViewProps) {
  const [joinCode, setJoinCode] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyFilter>('Mixed');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [room, setRoom] = useState<MultiplayerRoom | null>(null);
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const [myScore, setMyScore] = useState(0);
  const [myCorrect, setMyCorrect] = useState(0);
  const [myAnsweredIdx, setMyAnsweredIdx] = useState(-1);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [recordedFinish, setRecordedFinish] = useState(false);

  useEffect(() => {
    if (!activeRoomId || !user) return;
    const unsubRoom = subscribeRoom(activeRoomId, (data) => {
      setRoom(data);
    });
    const unsubPlayers = subscribeRoomPlayers(activeRoomId, (list) => {
      setPlayers(list);
    });
    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [activeRoomId, user]);

  // Reset per-question choice when host advances
  useEffect(() => {
    setPickedOption(null);
  }, [room?.currentIndex]);

  // Play victory chord & report finish once room switches to 'finished'
  useEffect(() => {
    if (room?.status === 'finished' && !recordedFinish) {
      setRecordedFinish(true);
      playVictory(soundEnabled);
      if (onMatchFinished) {
        onMatchFinished(myScore, myCorrect, room.questionIds.length);
      }
    }
  }, [myCorrect, myScore, onMatchFinished, recordedFinish, room, soundEnabled]);

  const roomQuestions = useMemo(() => {
    if (!room) return [];
    const byId = new Map(questions.map((q) => [q.id, q]));
    return room.questionIds
      .map((id) => byId.get(id))
      .filter((q): q is QuestionDoc => Boolean(q));
  }, [questions, room]);

  const currentQuestion =
    room && room.status === 'playing' ? roomQuestions[room.currentIndex] : undefined;

  const isHost = Boolean(user && room && room.hostUid === user.uid);

  const handleCreateRoom = async () => {
    if (!user) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const pool = questions.filter((q) => {
        const catOk = selectedCategory === 'All' || q.category === selectedCategory;
        const diffOk = selectedDifficulty === 'Mixed' || q.difficulty === selectedDifficulty;
        return catOk && diffOk;
      });
      const picked = shuffle(pool.length >= 5 ? pool : questions).slice(0, 7);
      const code = generateRoomCode();
      await createMultiplayerRoom({
        roomId: code,
        user,
        profile,
        category: selectedCategory,
        difficulty: selectedDifficulty,
        questionIds: picked.map((q) => q.id),
      });
      setMyScore(0);
      setMyCorrect(0);
      setMyAnsweredIdx(-1);
      setPickedOption(null);
      setRecordedFinish(false);
      setActiveRoomId(code);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create room.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!user) return;
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      setErrorMsg('Enter a valid 6-character room code.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      await joinMultiplayerRoom({ roomId: code, user, profile });
      setMyScore(0);
      setMyCorrect(0);
      setMyAnsweredIdx(-1);
      setPickedOption(null);
      setRecordedFinish(false);
      setActiveRoomId(code);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not join room.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.roomId).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleStartMatch = async () => {
    if (!room || !isHost) return;
    setBusy(true);
    try {
      await updateRoomState(room.roomId, { status: 'playing', currentIndex: 0 });
    } finally {
      setBusy(false);
    }
  };

  const handleAnswer = async (optIdx: number) => {
    if (!user || !room || !currentQuestion || myAnsweredIdx === room.currentIndex) return;
    setPickedOption(optIdx);
    const isCorrect = optIdx === currentQuestion.correctIndex;
    const earned = calculateAnswerScore({
      difficulty: currentQuestion.difficulty,
      isCorrect,
      timeRemaining: 12,
      timeLimit: 20,
      comboAfterAnswer: isCorrect ? 2 : 0,
      mode: 'Multiplayer',
    });

    const nextScore = myScore + earned;
    const nextCorrect = myCorrect + (isCorrect ? 1 : 0);
    setMyScore(nextScore);
    setMyCorrect(nextCorrect);
    setMyAnsweredIdx(room.currentIndex);

    if (isCorrect) playCorrect(soundEnabled, 2);
    else playWrong(soundEnabled);

    await updateRoomPlayerProgress({
      roomId: room.roomId,
      uid: user.uid,
      score: nextScore,
      correctCount: nextCorrect,
      answeredIndex: room.currentIndex,
    });
  };

  const handleNextQuestion = async () => {
    if (!room || !isHost) return;
    if (room.currentIndex + 1 >= room.questionIds.length) {
      await updateRoomState(room.roomId, { status: 'finished' });
    } else {
      await updateRoomState(room.roomId, { currentIndex: room.currentIndex + 1 });
    }
  };

  const handleLeave = async () => {
    if (room && user && room.status === 'waiting') {
      await leaveRoomPlayer(room.roomId, user.uid);
    }
    setActiveRoomId(null);
    setRoom(null);
    setPlayers([]);
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-28 lg:pb-16 animate-fade-in-up">
        <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-[#0b1122]">
          <img
            src={QUIZVERSE_IMAGES.multiplayerVersus}
            alt="QUIZVERSE multiplayer arena"
            referrerPolicy="no-referrer"
            className="h-56 sm:h-64 w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b1122] via-[#0b1122]/40 to-transparent" />
          <div className="p-6 sm:p-10 text-center">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              Live Multiplayer Arena
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-lg mx-auto">
              Create private room codes and duel real players head-to-head in real time. Sign in with Google to enter multiplayer lobbies.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="qv-cta mt-6 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-8 py-3 text-base font-bold text-white"
            >
              <LogIn className="h-5 w-5" />
              Sign In to Play Live
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Live Lobby / Playing / Finished Room View
  if (room) {
    const everyoneAnswered =
      players.length > 0 && players.every((p) => p.answeredIndex >= room.currentIndex);

    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 lg:pb-16 space-y-6 animate-fade-in-up">
        <div className="qv-card rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-sky-300">
              Live Room · {room.category} · {room.difficulty}
            </p>
            <div className="mt-1 flex items-center gap-3">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-wider">
                {room.roomId}
              </h1>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/[0.1]"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLeave}
            className="min-h-[40px] rounded-xl border border-white/12 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-300 hover:bg-white/[0.06]"
          >
            Leave Room
          </button>
        </div>

        {/* Waiting Lobby */}
        {room.status === 'waiting' && (
          <div className="qv-card rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-sky-300" />
                <h2 className="font-display text-xl font-bold text-white">
                  Players in lobby ({players.length}/8)
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                Share code <strong className="text-white">{room.roomId}</strong> with friends
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {players.map((p) => (
                <div
                  key={p.uid}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0d152b] p-3.5"
                >
                  <AvatarBadge avatarId={p.avatar} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {p.displayName}
                    </p>
                    <p className="text-xs text-sky-300">
                      {p.uid === room.hostUid ? 'Host' : 'Ready'}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {isHost ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleStartMatch}
                className="qv-cta inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-2xl px-8 py-3 text-base font-bold text-white"
              >
                <Play className="h-5 w-5 fill-current" />
                Start Match Now
              </button>
            ) : (
              <p className="text-sm text-slate-300">
                Waiting for the room host to launch the match…
              </p>
            )}
          </div>
        )}

        {/* Active Live Question */}
        {room.status === 'playing' && currentQuestion && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 qv-card rounded-3xl p-6 sm:p-8">
              <p className="text-xs font-semibold text-sky-300">
                Question {room.currentIndex + 1} of {room.questionIds.length} · {currentQuestion.difficulty}
              </p>
              <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                {currentQuestion.prompt}
              </h2>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt, idx) => {
                  const answeredThis = myAnsweredIdx === room.currentIndex;
                  const isRight = idx === currentQuestion.correctIndex;
                  const isPicked = pickedOption === idx;

                  let cls =
                    'border-white/12 bg-[#121a35] text-slate-100 hover:border-sky-400/60';
                  if (answeredThis) {
                    if (isRight) cls = 'border-emerald-400 bg-emerald-500/20 text-emerald-50';
                    else if (isPicked) cls = 'border-rose-400 bg-rose-500/20 text-rose-50';
                    else cls = 'border-white/6 bg-white/[0.02] text-slate-500 opacity-60';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answeredThis}
                      onClick={() => handleAnswer(idx)}
                      className={`flex min-h-[58px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition-all ${cls}`}
                    >
                      <span>{opt}</span>
                      {answeredThis && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />}
                      {answeredThis && isPicked && !isRight && <XCircle className="h-4 w-4 text-rose-300 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {isHost && myAnsweredIdx === room.currentIndex && (
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="qv-cta mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white"
                >
                  {room.currentIndex + 1 >= room.questionIds.length
                    ? 'Show Final Standings'
                    : everyoneAnswered
                    ? 'Next Question'
                    : 'Advance Next Question'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Live Standings Sidebar */}
            <aside className="lg:col-span-4 qv-card rounded-3xl p-5 space-y-3">
              <h3 className="font-display text-lg font-bold text-white">
                Live scoreboard
              </h3>
              <div className="space-y-2.5">
                {players.map((p, idx) => (
                  <div
                    key={p.uid}
                    className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-slate-400 tabular-nums w-4">
                        {idx + 1}
                      </span>
                      <AvatarBadge avatarId={p.avatar} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {p.displayName}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {p.answeredIndex >= room.currentIndex ? 'Locked in' : 'Thinking…'}
                        </p>
                      </div>
                    </div>
                    <span className="font-display text-sm font-bold text-sky-300 tabular-nums">
                      {p.score}
                    </span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}

        {/* Match Finished Podium */}
        {room.status === 'finished' && (
          <div className="qv-card rounded-3xl p-6 sm:p-10 text-center space-y-6">
            <Crown className="h-12 w-12 text-amber-300 mx-auto" />
            <div>
              <h2 className="font-display text-3xl font-extrabold text-white">
                Final standings
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Live match complete! XP &amp; coins synced to your profile.
              </p>
            </div>

            <div className="max-w-lg mx-auto space-y-3 text-left">
              {players.map((p, idx) => (
                <div
                  key={p.uid}
                  className={`flex items-center justify-between gap-4 rounded-2xl border p-4 ${
                    idx === 0
                      ? 'border-amber-400/40 bg-amber-500/10'
                      : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-display text-lg font-extrabold text-white tabular-nums w-6">
                      #{idx + 1}
                    </span>
                    <AvatarBadge avatarId={p.avatar} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-bold text-white truncate">
                        {p.displayName}
                      </p>
                      <p className="text-xs text-slate-400 tabular-nums">
                        {p.correctCount} / {room.questionIds.length} correct
                      </p>
                    </div>
                  </div>
                  <span className="font-display text-xl font-extrabold text-sky-300 tabular-nums">
                    {p.score}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleLeave}
              className="qv-cta inline-flex min-h-[48px] items-center justify-center rounded-xl px-7 py-3 text-sm font-bold text-white"
            >
              Back to Multiplayer Hub
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 lg:pb-16 space-y-6 animate-fade-in-up">
      <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-[#0b1122]">
        <img
          src={QUIZVERSE_IMAGES.multiplayerVersus}
          alt="Multiplayer duel arena"
          referrerPolicy="no-referrer"
          className="h-44 sm:h-52 w-full object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060914] via-[#060914]/50 to-transparent" />
        <div className="absolute bottom-5 left-6 right-6">
          <p className="text-xs font-semibold text-sky-300 inline-flex items-center gap-1.5">
            <Swords className="h-4 w-4" /> Real-time rooms · No bots
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
            Multiplayer Quiz
          </h1>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-500/12 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Create Room */}
        <section className="qv-card rounded-3xl p-6 sm:p-8 flex flex-col">
          <h2 className="font-display text-2xl font-bold text-white">Host a room</h2>
          <p className="mt-1 text-sm text-slate-400">
            Generate a live 6-character code and invite friends to compete on the exact same 7 questions.
          </p>

          <div className="mt-6 space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-slate-300">Category</span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3.5 py-2.5 text-sm text-white"
              >
                <option value="All">All Categories Mix</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-300">Difficulty</span>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value as DifficultyFilter)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3.5 py-2.5 text-sm text-white"
              >
                {['Mixed', 'Easy', 'Medium', 'Hard', 'Expert'].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleCreateRoom}
            className="qv-cta mt-7 min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-base font-bold text-white disabled:opacity-50"
          >
            Create Live Room
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>

        {/* Join Room */}
        <section className="qv-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Join a room</h2>
            <p className="mt-1 text-sm text-slate-400">
              Enter a friend’s 6-character code to jump straight into their lobby.
            </p>

            <label className="block mt-6">
              <span className="text-xs font-semibold text-slate-300">Room Code</span>
              <input
                type="text"
                maxLength={8}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. QV84K2"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0b1228] px-4 py-3 text-lg font-display font-bold tracking-widest uppercase text-white placeholder:text-slate-600"
              />
            </label>
          </div>

          <button
            type="button"
            disabled={busy || joinCode.trim().length < 4}
            onClick={handleJoinRoom}
            className="mt-7 min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl border border-sky-400/40 bg-sky-500/15 px-6 py-3 text-base font-bold text-sky-200 hover:bg-sky-500/25 transition-colors disabled:opacity-40"
          >
            Join Lobby
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </div>
    </div>
  );
}
