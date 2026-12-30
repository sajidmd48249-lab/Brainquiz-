import { QUIZVERSE_IMAGES } from '../data/catalog';

export function SplashScreen() {
  return (
    <div className="qv-canvas fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="relative animate-float-slow">
        <div
          aria-hidden="true"
          className="absolute -inset-6 rounded-full bg-indigo-500/20 blur-3xl"
        />
        <img
          src={QUIZVERSE_IMAGES.logoCrest}
          alt="QUIZVERSE emblem"
          referrerPolicy="no-referrer"
          className="relative h-28 w-28 sm:h-32 sm:w-32 rounded-3xl object-cover border border-white/15 shadow-2xl shadow-indigo-950/80"
        />
      </div>

      <h1 className="mt-7 font-display text-4xl sm:text-5xl font-extrabold tracking-tight qv-glow-text">
        QUIZVERSE
      </h1>
      <p className="mt-2 text-sm text-slate-400">
        Loading arena, categories &amp; live rankings
      </p>

      <div className="mt-8 h-1.5 w-52 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-full origin-left rounded-full bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-500 animate-load-bar" />
      </div>
    </div>
  );
}
