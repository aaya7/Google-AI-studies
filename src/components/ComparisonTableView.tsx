import { RotateCcw } from 'lucide-react';
import { ComparisonCriterion, DecisionOption } from '../types/decision';
import { OptionScoreSummary } from '../utils/scoring';

interface ComparisonTableViewProps {
  options: DecisionOption[];
  criteria: ComparisonCriterion[];
  weights: Record<string, number>;
  scores: OptionScoreSummary[];
  onWeightChange: (criterionId: string, weight: number) => void;
  onResetWeights: () => void;
}

function getScoreTone(score: number): string {
  if (score >= 8) return 'text-emerald-700';
  if (score >= 5) return 'text-slate-900';
  return 'text-red-700';
}

export function ComparisonTableView({
  options,
  criteria,
  weights,
  scores,
  onWeightChange,
  onResetWeights,
}: ComparisonTableViewProps) {
  const hasCustomWeights = criteria.some(
    (c) => (weights[c.id] ?? c.defaultWeight) !== c.defaultWeight
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Adjust the priority sliders on each row to weight criteria according to what matters most to you.
        </p>
        {hasCustomWeights && (
          <button
            type="button"
            onClick={onResetWeights}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset weights</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-slate-600 w-64 min-w-[220px]">
                  Criterion &amp; Weight
                </th>
                {options.map((opt) => (
                  <th
                    key={opt.id}
                    scope="col"
                    className="py-3.5 px-5 text-sm font-bold text-slate-900 min-w-[210px] border-l border-slate-200"
                  >
                    <div>{opt.name}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {criteria.map((criterion) => {
                const weight = weights[criterion.id] ?? criterion.defaultWeight ?? 3;
                return (
                  <tr key={criterion.id} className="hover:bg-slate-50/50 transition-colors align-top">
                    <td className="py-4 px-5">
                      <div className="text-sm font-semibold text-slate-900">{criterion.name}</div>
                      {criterion.description && (
                        <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                          {criterion.description}
                        </p>
                      )}
                      <div className="mt-3 flex items-center gap-2.5">
                        <input
                          type="range"
                          min={1}
                          max={5}
                          step={1}
                          value={weight}
                          onChange={(e) => onWeightChange(criterion.id, Number(e.target.value))}
                          aria-label={`Priority weight for ${criterion.name}`}
                          className="w-24 accent-blue-700 cursor-pointer"
                        />
                        <span className="font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                          {weight}x weight
                        </span>
                      </div>
                    </td>

                    {options.map((opt) => {
                      const cell = criterion.cells.find((c) => c.optionId === opt.id);
                      const score = cell?.score ?? 5;
                      return (
                        <td
                          key={opt.id}
                          className="py-4 px-5 border-l border-slate-200"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span
                              className={`font-mono text-base font-semibold tabular-nums ${getScoreTone(
                                score
                              )}`}
                            >
                              {score}/10
                            </span>
                            <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden" aria-hidden="true">
                              <div
                                className={`h-full rounded-full ${
                                  score >= 8
                                    ? 'bg-emerald-600'
                                    : score >= 5
                                      ? 'bg-blue-600'
                                      : 'bg-red-600'
                                }`}
                                style={{ width: `${score * 10}%` }}
                              />
                            </div>
                          </div>
                          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                            {cell?.summary || '—'}
                          </p>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50">
                <th scope="row" className="py-4 px-5 text-sm font-bold text-slate-900">
                  Weighted Score
                  <div className="mt-0.5 text-xs font-normal text-slate-500">
                    Calculated live from weights
                  </div>
                </th>
                {options.map((opt) => {
                  const summary = scores.find((s) => s.optionId === opt.id);
                  const isLeader = summary?.rank === 1 && !summary?.isTiedForFirst;
                  return (
                    <td
                      key={opt.id}
                      className={`py-4 px-5 border-l border-slate-200 ${
                        isLeader ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                          {summary ? summary.weightedAverage.toFixed(1) : '0.0'}
                          <span className="text-xs font-normal text-slate-500"> / 10</span>
                        </span>
                        <span
                          className={`text-xs font-semibold tabular-nums whitespace-nowrap ${
                            isLeader
                              ? 'text-blue-700'
                              : summary?.isTiedForFirst
                                ? 'text-amber-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {summary?.isTiedForFirst
                            ? 'Tied #1'
                            : summary?.rank === 1
                              ? '#1 Leading'
                              : `Rank #${summary?.rank ?? '-'}`}
                        </span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
