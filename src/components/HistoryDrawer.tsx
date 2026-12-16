import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  History,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { SavedReportEntry } from '../types/report.ts';
import { formatRiel } from '../utils/numberParser.ts';

interface HistoryDrawerProps {
  isOpen: boolean;
  entries: SavedReportEntry[];
  activeHistoryId: string | null;
  hasUnsavedActiveReport: boolean;
  onClose: () => void;
  onSelectEntry: (entry: SavedReportEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onSaveCurrentReport: () => void;
}

function formatSavedTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  entries,
  activeHistoryId,
  hasUnsavedActiveReport,
  onClose,
  onSelectEntry,
  onDeleteEntry,
  onClearAll,
  onSaveCurrentReport,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'mismatch'>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (statusFilter === 'verified' && !entry.allVerified) return false;
      if (statusFilter === 'mismatch' && entry.allVerified) return false;
      if (!q) return true;
      return (
        entry.report.reportTitle.toLowerCase().includes(q) ||
        entry.report.formatLabel.toLowerCase().includes(q) ||
        (entry.report.agentOrHeader?.toLowerCase().includes(q) ?? false) ||
        (entry.report.reportDate?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [entries, searchQuery, statusFilter]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-stretch sm:justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Verified Report History"
    >
      <aside
        className="w-full sm:w-[440px] max-h-[86vh] sm:max-h-none sm:h-full bg-white rounded-t-3xl sm:rounded-none sm:rounded-l-2xl border-t sm:border-t-0 sm:border-l border-black/[0.08] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Grab Handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-black/15" />
        </div>

        {/* Header */}
        <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[14px] font-semibold text-[#1D1D1F]">
              Saved Report History
            </h2>
            <p className="text-[11px] text-[#6E6E73] mt-0.5">
              {entries.length} {entries.length === 1 ? 'report' : 'reports'} saved in browser storage
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors cursor-pointer"
            aria-label="Close history drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search, Filter & Save Active CTA */}
        <div className="p-4 border-b border-black/[0.06] space-y-2.5 bg-[#F5F5F7]/50">
          {hasUnsavedActiveReport && (
            <button
              type="button"
              onClick={onSaveCurrentReport}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-[12px] font-semibold text-white bg-[#1D1D1F] rounded-xl hover:bg-[#333336] transition-colors cursor-pointer"
            >
              <BookmarkPlus className="w-4 h-4" />
              Save Current Report to History
            </button>
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-[#86868B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, agent, or date..."
              className="w-full min-h-[44px] pl-9 pr-3 py-2 text-base bg-white border border-black/[0.08] rounded-xl text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:border-black/25"
            />
          </div>

          <div
            role="radiogroup"
            aria-label="Filter saved reports"
            className="grid grid-cols-3 gap-2 p-1 bg-[#E8E8ED]/80 rounded-xl border border-black/[0.05]"
          >
            {(
              [
                { id: 'all', label: `All (${entries.length})` },
                {
                  id: 'verified',
                  label: `Verified (${entries.filter((e) => e.allVerified).length})`,
                },
                {
                  id: 'mismatch',
                  label: `Issues (${entries.filter((e) => !e.allVerified).length})`,
                },
              ] as const
            ).map((opt) => {
              const active = statusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setStatusFilter(opt.id)}
                  className={`min-h-[44px] px-2 py-1.5 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#1D1D1F] shadow-xs'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Saved Entries List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filteredEntries.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <div className="mx-auto w-10 h-10 rounded-xl bg-[#F5F5F7] border border-black/[0.06] flex items-center justify-center text-[#86868B]">
                <History className="w-5 h-5" />
              </div>
              <p className="text-[13px] font-medium text-[#1D1D1F]">
                {entries.length === 0
                  ? 'No saved reports yet'
                  : 'No matching reports'}
              </p>
              <p className="text-[11px] text-[#6E6E73] max-w-xs mx-auto leading-relaxed">
                {entries.length === 0
                  ? 'Scanned screenshots and edited or re-verified reports are saved automatically on this device.'
                  : 'Try clearing the search box or switching status filters.'}
              </p>
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const isCurrent = activeHistoryId === entry.id;
              return (
                <div
                  key={entry.id}
                  className={`rounded-xl border transition-colors flex items-stretch gap-2 p-3 ${
                    isCurrent
                      ? 'bg-[#F5F5F7] border-[#1D1D1F]/30'
                      : 'bg-white border-black/[0.08] hover:border-black/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectEntry(entry)}
                    className="flex-1 min-w-0 min-h-[48px] text-left flex flex-col justify-between gap-2 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-[#1D1D1F] truncate">
                          {entry.report.reportTitle}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#6E6E73] mt-0.5">
                          <span>{entry.report.formatLabel}</span>
                          {entry.report.reportDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{entry.report.reportDate}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{entry.rowCount} rows</span>
                          {isCurrent && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#1D1D1F]">Open</span>
                            </>
                          )}
                        </div>
                      </div>

                      {entry.allVerified ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular font-semibold text-red-700 shrink-0">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {formatRiel(entry.headlineDiffRiel, true)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-black/[0.05]">
                      <div className="text-[11px] text-[#6E6E73]">
                        <span>នៅសល់: </span>
                        <span className="font-mono-tabular font-semibold text-[#1D1D1F]">
                          {formatRiel(entry.printedFinalBalance)}
                        </span>
                      </div>
                      <span className="text-[10px] text-[#86868B] shrink-0">
                        {formatSavedTimestamp(entry.updatedAt)}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    className="min-h-[44px] min-w-[44px] self-center flex items-center justify-center rounded-xl text-[#86868B] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                    title="Delete saved report"
                    aria-label={`Delete ${entry.report.reportTitle}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {entries.length > 0 && (
          <div className="px-4 py-3 border-t border-black/[0.06] bg-white pb-safe flex items-center justify-between gap-2">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="flex-1 min-h-[44px] px-3 py-2 text-[12px] font-medium text-[#1D1D1F] bg-[#F5F5F7] rounded-xl hover:bg-[#E8E8ED] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="flex-1 min-h-[44px] px-3 py-2 text-[12px] font-semibold text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors cursor-pointer"
                >
                  Confirm Clear All
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full min-h-[44px] px-3 py-2 text-[12px] font-medium text-red-700 bg-red-50/70 border border-red-200/70 rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
              >
                Clear Saved History
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
