import { useState } from 'react';
import { CheckCircle2, Send, X } from 'lucide-react';
import { CategoryDoc } from '../types/quizverse';

interface SendPromptModalProps {
  open: boolean;
  categories: CategoryDoc[];
  isSignedIn: boolean;
  onClose: () => void;
  onSubmit: (category: string, promptText: string) => Promise<void>;
}

export function SendPromptModal({
  open,
  categories,
  isSignedIn,
  onClose,
  onSubmit,
}: SendPromptModalProps) {
  const [category, setCategory] = useState(categories[0]?.name || 'General Knowledge');
  const [promptText, setPromptText] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const handleSend = async () => {
    const clean = promptText.trim();
    if (clean.length < 5) {
      setErrorMsg('Please enter at least 5 characters for your prompt.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      await onSubmit(category, clean);
      setSent(true);
      setPromptText('');
      window.setTimeout(() => {
        setSent(false);
        onClose();
      }, 1400);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to send prompt right now.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-prompt-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="qv-card w-full max-w-lg rounded-3xl p-6 sm:p-7 animate-pop-in space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="send-prompt-title"
              className="font-display text-2xl font-bold text-white"
            >
              Send Prompt
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Suggest a new trivia question, category idea, or game feedback.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Send Prompt dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {sent ? (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-6 text-center space-y-2">
            <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
            <p className="font-display text-lg font-bold text-white">
              Prompt sent!
            </p>
            <p className="text-sm text-emerald-100/80">
              {isSignedIn
                ? 'Saved directly for admin review.'
                : 'Saved locally on this device.'}
            </p>
          </div>
        ) : (
          <>
            {errorMsg && (
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/12 px-3.5 py-2.5 text-sm text-rose-200">
                {errorMsg}
              </div>
            )}

            <label className="block">
              <span className="text-xs font-semibold text-slate-300">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0b1228] px-3.5 py-2.5 text-sm text-white"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
                <option value="General Feedback">General Feedback</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-300">
                Your Question or Prompt
              </span>
              <textarea
                rows={4}
                maxLength={400}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="Write a quiz question idea, topic request, or feedback..."
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0b1228] px-4 py-3 text-sm text-white placeholder:text-slate-500 resize-none"
              />
              <span className="mt-1 block text-right text-[11px] text-slate-500 tabular-nums">
                {promptText.length} / 400
              </span>
            </label>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl border border-white/12 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/[0.06]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || promptText.trim().length < 5}
                onClick={handleSend}
                className="qv-cta inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-6 py-2 text-sm font-bold text-white disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
                {busy ? 'Sending…' : 'Send Prompt'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
