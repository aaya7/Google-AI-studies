import { Trash2, Plus, X } from 'lucide-react';
import { DecisionAnalysis } from '../types/decision';

interface HistorySidebarProps {
  decisions: DecisionAnalysis[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onNewDecision: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function HistorySidebar({
  decisions,
  activeId,
  onSelect,
  onDelete,
  onNewDecision,
  mobileOpen,
  onCloseMobile,
}: HistorySidebarProps) {
  const sidebarBody = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 tracking-tight">Saved Decisions</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onNewDecision();
              onCloseMobile();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New</span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close saved decisions"
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {decisions.length === 0 ? (
          <div className="px-2 py-8 text-center">
            <p className="text-xs font-medium text-slate-600">No analyzed decisions yet</p>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Your past breakdowns will appear here automatically so you can revisit or re-weight them later.
            </p>
          </div>
        ) : (
          <ul className="space-y-1">
            {decisions.map((item) => {
              const isActive = item.id === activeId;
              return (
                <li key={item.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full text-left px-3 py-2.5 pr-9 rounded-lg transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-slate-100 text-slate-900'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <div className="text-sm font-medium leading-snug truncate">{item.title}</div>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                      <span className="tabular-nums">{item.options.length} options</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatShortDate(item.createdAt)}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(item.id);
                    }}
                    aria-label={`Delete ${item.title}`}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-red-700 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[264px] shrink-0 h-[calc(100vh-65px)] sticky top-[65px]">
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-lg">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
