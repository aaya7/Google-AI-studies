import { useState, FormEvent } from 'react';
import { Check, Minus, Plus, Eye, EyeOff } from 'lucide-react';
import { DecisionOption, ImpactLevel } from '../types/decision';

interface ProsConsViewProps {
  options: DecisionOption[];
  onToggleMute: (optionId: string, kind: 'pros' | 'cons', pointId: string) => void;
  onAddPoint: (
    optionId: string,
    kind: 'pros' | 'cons',
    text: string,
    impact: ImpactLevel
  ) => void;
}

const IMPACT_TEXT_STYLE: Record<ImpactLevel, string> = {
  High: 'text-slate-900 font-semibold',
  Medium: 'text-slate-600 font-medium',
  Low: 'text-slate-500 font-normal',
};

export function ProsConsView({ options, onToggleMute, onAddPoint }: ProsConsViewProps) {
  const [addingFor, setAddingFor] = useState<{ optionId: string; kind: 'pros' | 'cons' } | null>(
    null
  );
  const [draftText, setDraftText] = useState('');
  const [draftImpact, setDraftImpact] = useState<ImpactLevel>('Medium');

  const gridColsClass =
    options.length === 1
      ? 'grid-cols-1'
      : options.length === 2
        ? 'grid-cols-1 lg:grid-cols-2'
        : options.length === 3
          ? 'grid-cols-1 lg:grid-cols-3'
          : 'grid-cols-1 md:grid-cols-2';

  const handleSubmitPoint = (e: FormEvent) => {
    e.preventDefault();
    if (!addingFor || !draftText.trim()) return;
    onAddPoint(addingFor.optionId, addingFor.kind, draftText.trim(), draftImpact);
    setDraftText('');
    setDraftImpact('Medium');
    setAddingFor(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Review the upside and downside of each path. Mute points that do not apply to you, or add your own considerations.
        </p>
      </div>

      <div className={`grid ${gridColsClass} gap-6 items-start`}>
        {options.map((option) => {
          const activePros = option.pros.filter((p) => !p.muted).length;
          const activeCons = option.cons.filter((c) => !c.muted).length;

          return (
            <section
              key={option.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <header className="px-5 py-4 border-b border-slate-200 bg-slate-50/60">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-lg font-bold text-slate-900 leading-snug">{option.name}</h3>
                  <div className="text-xs text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                    <span>{activePros} pros</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{activeCons} cons</span>
                  </div>
                </div>
                {option.tagline && (
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{option.tagline}</p>
                )}
              </header>

              <div className="p-5 space-y-6">
                {/* Pros section */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                      <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>Pros</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingFor({ optionId: option.id, kind: 'pros' });
                        setDraftText('');
                        setDraftImpact('Medium');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add pro</span>
                    </button>
                  </div>

                  {addingFor?.optionId === option.id && addingFor.kind === 'pros' && (
                    <form onSubmit={handleSubmitPoint} className="mb-3 pb-3 border-b border-slate-200 space-y-2">
                      <input
                        type="text"
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        placeholder="Add your own pro..."
                        autoFocus
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={draftImpact}
                          onChange={(e) => setDraftImpact(e.target.value as ImpactLevel)}
                          aria-label="Impact level"
                          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
                        >
                          <option value="High">High impact</option>
                          <option value="Medium">Medium impact</option>
                          <option value="Low">Low impact</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingFor(null)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-3 py-1 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  <ul className="divide-y divide-slate-100">
                    {option.pros.map((pro) => (
                      <li
                        key={pro.id}
                        className={`py-3 first:pt-0 last:pb-0 transition-opacity ${
                          pro.muted ? 'opacity-45' : 'opacity-100'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium text-slate-900 leading-snug ${
                                pro.muted ? 'line-through' : ''
                              }`}
                            >
                              {pro.text}
                            </p>
                            {pro.rationale && (
                              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                                {pro.rationale}
                              </p>
                            )}
                            <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                              <span className={IMPACT_TEXT_STYLE[pro.impact]}>
                                {pro.impact} impact
                              </span>
                              {pro.isUserAdded && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>Added by you</span>
                                </>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleMute(option.id, 'pros', pro.id)}
                            title={pro.muted ? 'Restore point' : 'Dismiss point'}
                            aria-label={pro.muted ? `Restore ${pro.text}` : `Dismiss ${pro.text}`}
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer shrink-0"
                          >
                            {pro.muted ? (
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Cons section */}
                <div className="pt-5 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-800">
                      <Minus className="w-4 h-4 text-red-700" aria-hidden="true" />
                      <span>Cons</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingFor({ optionId: option.id, kind: 'cons' });
                        setDraftText('');
                        setDraftImpact('Medium');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add con</span>
                    </button>
                  </div>

                  {addingFor?.optionId === option.id && addingFor.kind === 'cons' && (
                    <form onSubmit={handleSubmitPoint} className="mb-3 pb-3 border-b border-slate-200 space-y-2">
                      <input
                        type="text"
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        placeholder="Add your own con or risk..."
                        autoFocus
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={draftImpact}
                          onChange={(e) => setDraftImpact(e.target.value as ImpactLevel)}
                          aria-label="Impact level"
                          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
                        >
                          <option value="High">High impact</option>
                          <option value="Medium">Medium impact</option>
                          <option value="Low">Low impact</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingFor(null)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-3 py-1 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  <ul className="divide-y divide-slate-100">
                    {option.cons.map((con) => (
                      <li
                        key={con.id}
                        className={`py-3 first:pt-0 last:pb-0 transition-opacity ${
                          con.muted ? 'opacity-45' : 'opacity-100'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium text-slate-900 leading-snug ${
                                con.muted ? 'line-through' : ''
                              }`}
                            >
                              {con.text}
                            </p>
                            {con.rationale && (
                              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                                {con.rationale}
                              </p>
                            )}
                            <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                              <span className={IMPACT_TEXT_STYLE[con.impact]}>
                                {con.impact} impact
                              </span>
                              {con.isUserAdded && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>Added by you</span>
                                </>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleMute(option.id, 'cons', con.id)}
                            title={con.muted ? 'Restore point' : 'Dismiss point'}
                            aria-label={con.muted ? `Restore ${con.text}` : `Dismiss ${con.text}`}
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer shrink-0"
                          >
                            {con.muted ? (
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
