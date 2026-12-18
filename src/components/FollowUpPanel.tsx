import { useState, FormEvent } from 'react';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { FollowUpEntry } from '../types/decision';

interface FollowUpPanelProps {
  leadOptionName: string;
  followUps: FollowUpEntry[];
  onAskFollowUp: (question: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export function FollowUpPanel({
  leadOptionName,
  followUps,
  onAskFollowUp,
  isLoading,
  error,
}: FollowUpPanelProps) {
  const [question, setQuestion] = useState('');

  const quickPrompts = [
    `Play devil's advocate against ${leadOptionName}`,
    'Which option is easier to reverse if it fails in 6 months?',
    'What hidden cost or blind spot am I overlooking?',
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;
    await onAskFollowUp(trimmed);
    setQuestion('');
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
      <div>
        <h3 className="text-base font-bold text-slate-900">Stress-Test This Decision</h3>
        <p className="mt-1 text-xs text-slate-600">
          Ask a "what if" question or challenge the leading option to uncover blind spots before you commit.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g., What if my budget shrinks by 20% next quarter?"
          aria-label="Follow-up decision question"
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
        />
        <button
          type="submit"
          disabled={isLoading || question.trim().length < 3}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Thinking...</span>
            </>
          ) : (
            <>
              <span>Test Assumption</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <span className="text-slate-500 font-medium">Try asking:</span>
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isLoading}
            onClick={() => onAskFollowUp(prompt)}
            className="text-blue-700 hover:text-blue-900 hover:underline text-left disabled:opacity-50 cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
        >
          {error}
        </div>
      )}

      {followUps.length > 0 && (
        <div className="pt-4 border-t border-slate-200 space-y-4">
          {followUps.map((entry) => (
            <div key={entry.id} className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-500">{entry.question}</div>
              <p className="text-sm text-slate-800 leading-relaxed">{entry.answer}</p>
              {entry.decisiveTakeaway && (
                <p className="text-xs font-semibold text-blue-800">
                  Takeaway: <span className="font-medium text-slate-800">{entry.decisiveTakeaway}</span>
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
