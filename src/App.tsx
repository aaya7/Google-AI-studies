import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, History, Pencil, Scale, Table2, LayoutGrid } from 'lucide-react';
import { ComparisonTableView } from './components/ComparisonTableView';
import { DecisionComposer } from './components/DecisionComposer';
import { FollowUpPanel } from './components/FollowUpPanel';
import { HistorySidebar } from './components/HistorySidebar';
import { ProsConsView } from './components/ProsConsView';
import { SwotView } from './components/SwotView';
import { DecisionAnalysis, FrameworkTab, ImpactLevel } from './types/decision';
import { computeWeightedScores, exportDecisionToMarkdown } from './utils/scoring';

const STORAGE_KEY = 'tiebreaker_decisions_v1';

function loadSavedDecisions(): DecisionAnalysis[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [decisions, setDecisions] = useState<DecisionAnalysis[]>(() => loadSavedDecisions());
  const [activeId, setActiveId] = useState<string | null>(() => {
    const saved = loadSavedDecisions();
    return saved[0]?.id ?? null;
  });
  const [activeTab, setActiveTab] = useState<FrameworkTab>('pros-cons');
  const [isComposing, setIsComposing] = useState<boolean>(() => loadSavedDecisions().length === 0);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [isFollowingUp, setIsFollowingUp] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(decisions));
    } catch {
      // Ignore storage quota issues silently
    }
  }, [decisions]);

  const activeDecision = useMemo(
    () => decisions.find((d) => d.id === activeId) ?? null,
    [decisions, activeId]
  );

  const weightedScores = useMemo(() => {
    if (!activeDecision) return [];
    return computeWeightedScores(
      activeDecision.options,
      activeDecision.criteria,
      activeDecision.weights
    );
  }, [activeDecision]);

  const leadingSummary = useMemo(() => {
    if (weightedScores.length === 0) return null;
    const sorted = [...weightedScores].sort((a, b) => b.weightedAverage - a.weightedAverage);
    return sorted[0];
  }, [weightedScores]);

  const updateActiveDecision = (updater: (prev: DecisionAnalysis) => DecisionAnalysis) => {
    if (!activeId) return;
    setDecisions((prev) => prev.map((item) => (item.id === activeId ? updater(item) : item)));
  };

  const handleAnalyze = async (payload: {
    prompt: string;
    options: string[];
    priorities: string;
  }) => {
    setIsAnalyzing(true);
    setAnalyzeError(null);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not analyze this decision.');
      }

      const newDecision: DecisionAnalysis = {
        id: `dec-${Date.now()}`,
        prompt: payload.prompt,
        userOptions: payload.options,
        priorities: payload.priorities,
        title: data.title,
        summary: data.summary,
        tiebreakerQuestion: data.tiebreakerQuestion,
        options: data.options,
        criteria: data.criteria,
        weights: data.weights,
        followUps: [],
        createdAt: new Date().toISOString(),
      };

      setDecisions((prev) => [newDecision, ...prev]);
      setActiveId(newDecision.id);
      setIsComposing(false);
      setFollowUpError(null);
    } catch (err: unknown) {
      setAnalyzeError(err instanceof Error ? err.message : 'Something went wrong while analyzing.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleToggleMutePoint = (optionId: string, kind: 'pros' | 'cons', pointId: string) => {
    updateActiveDecision((prev) => ({
      ...prev,
      options: prev.options.map((opt) =>
        opt.id !== optionId
          ? opt
          : {
              ...opt,
              [kind]: opt[kind].map((point) =>
                point.id === pointId ? { ...point, muted: !point.muted } : point
              ),
            }
      ),
    }));
  };

  const handleAddPoint = (
    optionId: string,
    kind: 'pros' | 'cons',
    text: string,
    impact: ImpactLevel
  ) => {
    updateActiveDecision((prev) => ({
      ...prev,
      options: prev.options.map((opt) =>
        opt.id !== optionId
          ? opt
          : {
              ...opt,
              [kind]: [
                {
                  id: `custom-${Date.now()}`,
                  text,
                  impact,
                  rationale: 'Added manually to reflect your specific situation.',
                  isUserAdded: true,
                },
                ...opt[kind],
              ],
            }
      ),
    }));
  };

  const handleWeightChange = (criterionId: string, weight: number) => {
    updateActiveDecision((prev) => ({
      ...prev,
      weights: {
        ...prev.weights,
        [criterionId]: weight,
      },
    }));
  };

  const handleResetWeights = () => {
    updateActiveDecision((prev) => {
      const defaults: Record<string, number> = {};
      for (const crit of prev.criteria) {
        defaults[crit.id] = crit.defaultWeight;
      }
      return { ...prev, weights: defaults };
    });
  };

  const handleFollowUp = async (question: string) => {
    if (!activeDecision) return;
    setIsFollowingUp(true);
    setFollowUpError(null);
    try {
      const response = await fetch('/api/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decisionTitle: activeDecision.title,
          decisionPrompt: activeDecision.prompt,
          options: activeDecision.options.map((o) => ({
            id: o.id,
            name: o.name,
            tagline: o.tagline,
          })),
          question,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not process follow-up question.');
      }

      updateActiveDecision((prev) => ({
        ...prev,
        followUps: [
          {
            id: `fu-${Date.now()}`,
            question,
            answer: data.answer,
            decisiveTakeaway: data.decisiveTakeaway,
            createdAt: new Date().toISOString(),
          },
          ...prev.followUps,
        ],
      }));
    } catch (err: unknown) {
      setFollowUpError(
        err instanceof Error ? err.message : 'Unable to complete follow-up analysis.'
      );
    } finally {
      setIsFollowingUp(false);
    }
  };

  const handleDeleteDecision = (id: string) => {
    setDecisions((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (activeId === id) {
        setActiveId(next[0]?.id ?? null);
        if (next.length === 0) {
          setIsComposing(true);
        }
      }
      return next;
    });
  };

  const handleCopySummary = async () => {
    if (!activeDecision) return;
    const markdown = exportDecisionToMarkdown(activeDecision);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedId(activeDecision.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard write unavailable
    }
  };

  const startNewDecision = () => {
    setIsComposing(true);
    setAnalyzeError(null);
  };

  const navigateToFramework = (tab: FrameworkTab) => {
    setActiveTab(tab);
    if (activeDecision) {
      setIsComposing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 h-[65px] bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            if (activeDecision) setIsComposing(false);
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          The Tiebreaker
        </a>

        {/* Zone 2: 4 single-line navigation links */}
        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={startNewDecision}
            className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isComposing ? 'text-slate-900 font-semibold' : ''
            }`}
          >
            Composer
          </button>
          <button
            type="button"
            onClick={() => navigateToFramework('pros-cons')}
            className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !isComposing && activeTab === 'pros-cons' ? 'text-slate-900 font-semibold' : ''
            }`}
          >
            Pros &amp; Cons
          </button>
          <button
            type="button"
            onClick={() => navigateToFramework('comparison')}
            className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !isComposing && activeTab === 'comparison' ? 'text-slate-900 font-semibold' : ''
            }`}
          >
            Comparison
          </button>
          <button
            type="button"
            onClick={() => navigateToFramework('swot')}
            className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !isComposing && activeTab === 'swot' ? 'text-slate-900 font-semibold' : ''
            }`}
          >
            SWOT
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={startNewDecision}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Decision
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-w-0">
        <HistorySidebar
          decisions={decisions}
          activeId={activeId}
          onSelect={(id) => {
            setActiveId(id);
            setIsComposing(false);
            setFollowUpError(null);
          }}
          onDelete={handleDeleteDecision}
          onNewDecision={startNewDecision}
          mobileOpen={mobileHistoryOpen}
          onCloseMobile={() => setMobileHistoryOpen(false)}
        />

        <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 sm:py-8">
          {/* Mobile workspace utility bar */}
          <div className="lg:hidden mb-5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setMobileHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Saved ({decisions.length})</span>
            </button>
            {activeDecision && (
              <button
                type="button"
                onClick={() => setIsComposing((prev) => !prev)}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isComposing ? 'Back to Analysis' : 'Edit Decision'}
              </button>
            )}
          </div>

          {isAnalyzing && !isComposing ? (
            <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
              <div className="h-8 w-2/3 bg-slate-200 rounded" />
              <div className="h-24 w-full bg-white border border-slate-200 rounded-xl" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="h-72 bg-white border border-slate-200 rounded-xl" />
                <div className="h-72 bg-white border border-slate-200 rounded-xl" />
              </div>
            </div>
          ) : isComposing || !activeDecision ? (
            <DecisionComposer
              key={activeDecision && isComposing ? activeDecision.id : 'fresh'}
              initialPrompt={activeDecision && isComposing ? activeDecision.prompt : ''}
              initialOptions={
                activeDecision && isComposing && activeDecision.userOptions.length > 0
                  ? activeDecision.userOptions
                  : ['', '']
              }
              initialPriorities={activeDecision && isComposing ? activeDecision.priorities : ''}
              preferredTab={activeTab}
              onSelectPreferredTab={setActiveTab}
              onSubmit={handleAnalyze}
              isLoading={isAnalyzing}
              error={analyzeError}
            />
          ) : (
            <div className="max-w-6xl mx-auto space-y-7">
              {/* Decision Overview & Live Tiebreaker Standing */}
              <section className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="tabular-nums">{activeDecision.options.length} options</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeDecision.criteria.length} criteria</span>
                      {leadingSummary && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-slate-700">
                            {leadingSummary.isTiedForFirst
                              ? `Currently tied at ${leadingSummary.weightedAverage.toFixed(1)}/10`
                              : `Leading: ${leadingSummary.optionName} (${leadingSummary.weightedAverage.toFixed(1)}/10)`}
                          </span>
                        </>
                      )}
                    </div>
                    <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                      {activeDecision.title}
                    </h1>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsComposing(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit Prompt</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopySummary}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedId === activeDecision.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy Report</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Synthesis & Tiebreaker Strip */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-2">
                    <h2 className="text-xs font-semibold text-slate-500">Decision Framing</h2>
                    <p className="text-sm text-slate-700 leading-relaxed">{activeDecision.summary}</p>
                  </div>
                  <div className="lg:col-span-5 lg:pl-6 lg:border-l lg:border-slate-200 space-y-2">
                    <h2 className="text-xs font-semibold text-blue-700">The Tiebreaker Question</h2>
                    <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                      {activeDecision.tiebreakerQuestion}
                    </p>
                  </div>
                </div>
              </section>

              {/* Framework Switcher Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div
                  role="tablist"
                  aria-label="Decision analysis frameworks"
                  className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start overflow-x-auto max-w-full"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'pros-cons'}
                    onClick={() => setActiveTab('pros-cons')}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === 'pros-cons'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pros &amp; Cons</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'comparison'}
                    onClick={() => setActiveTab('comparison')}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === 'comparison'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Comparison Table</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'swot'}
                    onClick={() => setActiveTab('swot')}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === 'swot'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>SWOT Analysis</span>
                  </button>
                </div>

                {/* Live Weighted Standing readout */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  {weightedScores.map((s) => (
                    <div key={s.optionId} className="flex items-center gap-1.5 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          s.rank === 1 && !s.isTiedForFirst ? 'text-slate-900 font-semibold' : ''
                        }`}
                      >
                        {s.optionName}:
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {s.weightedAverage.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Active Framework Panel */}
              <div role="tabpanel">
                {activeTab === 'pros-cons' && (
                  <ProsConsView
                    options={activeDecision.options}
                    onToggleMute={handleToggleMutePoint}
                    onAddPoint={handleAddPoint}
                  />
                )}
                {activeTab === 'comparison' && (
                  <ComparisonTableView
                    options={activeDecision.options}
                    criteria={activeDecision.criteria}
                    weights={activeDecision.weights}
                    scores={weightedScores}
                    onWeightChange={handleWeightChange}
                    onResetWeights={handleResetWeights}
                  />
                )}
                {activeTab === 'swot' && <SwotView options={activeDecision.options} />}
              </div>

              {/* Stress-test / Follow-up Panel */}
              <FollowUpPanel
                leadOptionName={leadingSummary?.optionName ?? activeDecision.options[0]?.name ?? 'this option'}
                followUps={activeDecision.followUps}
                onAskFollowUp={handleFollowUp}
                isLoading={isFollowingUp}
                error={followUpError}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
