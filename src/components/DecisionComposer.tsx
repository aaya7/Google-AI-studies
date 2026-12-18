import { useState, FormEvent } from 'react';
import { ArrowRight, Plus, X, Loader2 } from 'lucide-react';
import { FrameworkTab } from '../types/decision';

interface DecisionComposerProps {
  initialPrompt?: string;
  initialOptions?: string[];
  initialPriorities?: string;
  preferredTab: FrameworkTab;
  onSelectPreferredTab: (tab: FrameworkTab) => void;
  onSubmit: (payload: { prompt: string; options: string[]; priorities: string }) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

const EXAMPLE_DECISIONS = [
  {
    label: 'Startup offer vs. senior corporate role',
    prompt:
      'Should I leave my stable senior product manager role at a large tech firm to join a Series A AI startup as Head of Product?',
    options: ['Join Series A Startup', 'Stay at Current Company'],
    priorities: 'Long-term career growth, 2-year financial stability, learning velocity, work-life balance',
  },
  {
    label: 'Hybrid SUV vs. full electric vehicle',
    prompt:
      'Choosing my next daily family car for a 45-mile round-trip commute plus monthly 300-mile weekend road trips.',
    options: ['Plug-in Hybrid SUV', 'Full Electric Crossover', 'Standard Hybrid SUV'],
    priorities: 'Total 5-year cost, road-trip convenience, reliability, cabin space',
  },
  {
    label: 'Q1 launch vs. Q2 enterprise release',
    prompt:
      'Should our B2B team launch our analytics product in Q1 with core self-serve features, or delay until Q2 to finish enterprise SSO and SOC2 compliance?',
    options: ['Ship Q1 Self-Serve', 'Delay to Q2 Enterprise-Ready'],
    priorities: 'Early customer feedback, revenue speed, engineering burnout, enterprise credibility',
  },
];

export function DecisionComposer({
  initialPrompt = '',
  initialOptions = ['', ''],
  initialPriorities = '',
  preferredTab,
  onSelectPreferredTab,
  onSubmit,
  isLoading,
  error,
}: DecisionComposerProps) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [options, setOptions] = useState<string[]>(
    initialOptions.length >= 2 ? initialOptions : ['', '']
  );
  const [priorities, setPriorities] = useState(initialPriorities);

  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const handleAddOption = () => {
    if (options.length < 4) {
      setOptions((prev) => [...prev, '']);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions((prev) => prev.filter((_, i) => i !== index));
    } else {
      setOptions((prev) => prev.map((item, i) => (i === index ? '' : item)));
    }
  };

  const applyExample = (example: (typeof EXAMPLE_DECISIONS)[number]) => {
    setPrompt(example.prompt);
    setOptions(example.options);
    setPriorities(example.priorities);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedOptions = options.map((o) => o.trim()).filter(Boolean);
    await onSubmit({
      prompt: prompt.trim(),
      options: cleanedOptions,
      priorities: priorities.trim(),
    });
  };

  return (
    <section className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          Break the tie with clear, structured trade-offs.
        </h1>
        <p className="mt-3 text-base text-slate-600 max-w-2xl leading-relaxed">
          Describe a decision you are weighing. The Tiebreaker builds a balanced pros and cons list, a
          weighted comparison table, and a full SWOT analysis so you can see which path actually fits your priorities.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div>
          <label htmlFor="decision-prompt" className="block text-sm font-semibold text-slate-900">
            What decision do you need to make?
          </label>
          <p className="mt-1 text-xs text-slate-500">
            Include any context, timeline, or stakes that matter.
          </p>
          <textarea
            id="decision-prompt"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Should I accept a remote role at a lower base salary with more equity, or take the local corporate offer?"
            className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-semibold text-slate-900">
                Options being weighed <span className="font-normal text-slate-500">(optional)</span>
              </label>
              {options.length < 4 && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add option</span>
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Leave blank to let the AI infer competing options automatically.
            </p>
            <div className="mt-2.5 space-y-2">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    placeholder={`Option ${idx + 1}`}
                    aria-label={`Option ${idx + 1}`}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors"
                  />
                  {(options.length > 2 || opt.length > 0) && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(idx)}
                      aria-label={`Remove option ${idx + 1}`}
                      className="p-2 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-4">
            <div>
              <label htmlFor="decision-priorities" className="block text-sm font-semibold text-slate-900">
                What matters most to you? <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <p className="mt-1 text-xs text-slate-500">
                Shapes the comparison table criteria and priority weights.
              </p>
              <textarea
                id="decision-priorities"
                rows={3}
                value={priorities}
                onChange={(e) => setPriorities(e.target.value)}
                placeholder="e.g., Upfront cost, reversibility, stress level, 3-year upside"
                className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                Open results in
              </span>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'pros-cons', label: 'Pros & Cons' },
                    { id: 'comparison', label: 'Comparison Table' },
                    { id: 'swot', label: 'SWOT Analysis' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectPreferredTab(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      preferredTab === tab.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Generates all three frameworks together so you can switch views without waiting.
          </p>
          <button
            type="submit"
            disabled={isLoading || prompt.trim().length < 5}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Analyzing trade-offs...</span>
              </>
            ) : (
              <>
                <span>Analyze Decision</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>

      <div className="mt-8">
        <h2 className="text-xs font-semibold text-slate-500 tracking-wide">
          Or try a sample dilemma
        </h2>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {EXAMPLE_DECISIONS.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => applyExample(ex)}
              className="text-left p-4 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors cursor-pointer"
            >
              <div className="text-sm font-semibold text-slate-900 leading-snug">{ex.label}</div>
              <div className="mt-1.5 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                {ex.options.join(' vs. ')}
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
