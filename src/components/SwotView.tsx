import { useState } from 'react';
import { ShieldCheck, AlertTriangle, TrendingUp, Flame } from 'lucide-react';
import { DecisionOption } from '../types/decision';

interface SwotViewProps {
  options: DecisionOption[];
}

export function SwotView({ options }: SwotViewProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string>(options[0]?.id ?? '');
  const activeOption =
    options.find((o) => o.id === selectedOptionId) ?? options[0];

  if (!activeOption) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Inspect internal capabilities alongside external opportunities and risks for each path.
        </p>

        {options.length > 1 && (
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto overflow-x-auto max-w-full">
            {options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedOptionId(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  opt.id === activeOption.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Internal Factors */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-slate-500">
          Internal factors · Within your direct control
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>Strengths</span>
              </h3>
              <span className="text-xs text-emerald-800 font-medium">Helpful</span>
            </div>
            <ul className="mt-3.5 space-y-2.5">
              {activeOption.swot.strengths.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                  <span className="font-mono text-xs text-slate-400 mt-1 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
                <AlertTriangle className="w-4 h-4 text-amber-700" aria-hidden="true" />
                <span>Weaknesses</span>
              </h3>
              <span className="text-xs text-amber-800 font-medium">Harmful</span>
            </div>
            <ul className="mt-3.5 space-y-2.5">
              {activeOption.swot.weaknesses.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                  <span className="font-mono text-xs text-slate-400 mt-1 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* External Factors */}
      <div className="space-y-2.5 pt-2">
        <div className="text-xs font-semibold text-slate-500">
          External factors · Market, timing &amp; environment
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
                <TrendingUp className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span>Opportunities</span>
              </h3>
              <span className="text-xs text-blue-800 font-medium">Helpful</span>
            </div>
            <ul className="mt-3.5 space-y-2.5">
              {activeOption.swot.opportunities.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                  <span className="font-mono text-xs text-slate-400 mt-1 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
                <Flame className="w-4 h-4 text-red-700" aria-hidden="true" />
                <span>Threats</span>
              </h3>
              <span className="text-xs text-red-800 font-medium">Harmful</span>
            </div>
            <ul className="mt-3.5 space-y-2.5">
              {activeOption.swot.threats.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                  <span className="font-mono text-xs text-slate-400 mt-1 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
