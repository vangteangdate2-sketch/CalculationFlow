import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  AuditSummary,
  ExtractedReport,
  ReportRow,
  SessionTotal,
} from '../types/report.ts';
import {
  formatPlainNumber,
  formatRiel,
  parseRielAmount,
} from '../utils/numberParser.ts';

interface EditableLedgerProps {
  report: ExtractedReport;
  audit: AuditSummary;
  onUpdateRow: (rowId: string, patch: Partial<ReportRow>) => void;
  onAddRow: () => void;
  onDeleteRow: (rowId: string) => void;
  onUpdateSessionTotal: (sessionId: string, patch: Partial<SessionTotal>) => void;
}

interface EditableCellProps {
  value: string | number;
  isNumeric?: boolean;
  isRed?: boolean;
  align?: 'left' | 'right';
  edited?: boolean;
  onCommit: (nextValue: string) => void;
  ariaLabel: string;
  compactTouch?: boolean;
}

const EditableCell: React.FC<EditableCellProps> = ({
  value,
  isNumeric = false,
  isRed = false,
  align = 'left',
  edited = false,
  onCommit,
  ariaLabel,
  compactTouch = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const startEdit = () => {
    setDraft(isNumeric ? String(value) : String(value ?? ''));
    setIsEditing(true);
  };

  const commit = () => {
    setIsEditing(false);
    onCommit(draft);
  };

  if (isEditing) {
    return (
      <input
        type="text"
        inputMode={isNumeric ? 'numeric' : 'text'}
        autoFocus
        aria-label={ariaLabel}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commit();
          } else if (e.key === 'Escape') {
            setIsEditing(false);
          }
        }}
        className={`w-full min-w-[76px] min-h-[44px] px-2.5 py-1.5 text-base rounded-lg border border-[#1D1D1F] bg-white focus:outline-none ${
          isNumeric ? 'font-mono-tabular text-right' : 'text-left'
        } ${isRed ? 'text-red-700' : 'text-[#1D1D1F]'}`}
      />
    );
  }

  const displayText = isNumeric
    ? Number(value) === 0
      ? '—'
      : formatPlainNumber(Number(value))
    : String(value || '—');

  return (
    <button
      type="button"
      onClick={startEdit}
      title="Tap to edit cell"
      className={`w-full min-h-[44px] flex items-center ${
        align === 'right' ? 'justify-end text-right' : 'justify-start text-left'
      } ${compactTouch ? 'px-2 py-1 text-[12px]' : 'px-2 py-1.5 text-[11px]'} rounded-lg transition-colors cursor-text hover:bg-[#F5F5F7] ${
        isNumeric ? 'font-mono-tabular' : ''
      } ${
        isRed && Number(value) !== 0
          ? 'text-red-700 font-semibold'
          : Number(value) === 0 && isNumeric
            ? 'text-black/30'
            : 'text-[#1D1D1F]'
      } ${edited ? 'underline decoration-amber-500 decoration-dotted underline-offset-4' : ''}`}
    >
      {displayText}
    </button>
  );
};

export const EditableLedger: React.FC<EditableLedgerProps> = ({
  report,
  audit,
  onUpdateRow,
  onAddRow,
  onDeleteRow,
  onUpdateSessionTotal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'mismatches'>('all');

  const hasFormatCRowTotals =
    report.format === 'FORMAT_C' &&
    report.rows.some(
      (r) => r.printedRowTotal !== null && r.printedRowTotal !== undefined
    );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return report.rows.filter((row) => {
      if (filterMode === 'mismatches') {
        if (report.format === 'FORMAT_C') {
          const auditRow = audit.layer1.rowResults[row.id];
          if (!auditRow || auditRow.passed) return false;
        } else if (report.format === 'FORMAT_A') {
          const session = audit.layer1.sessionResults.find(
            (s) =>
              s.sessionName.trim().toLowerCase() ===
              row.sessionOrGroup.trim().toLowerCase()
          );
          if (session && session.passed) return false;
        }
      }
      if (!q) return true;
      return (
        row.code.toLowerCase().includes(q) ||
        row.rowNumber.toLowerCase().includes(q) ||
        row.sessionOrGroup.toLowerCase().includes(q) ||
        (row.timeSlot?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [report.rows, report.format, searchQuery, filterMode, audit.layer1]);

  // Group Format A rows by session in order of appearance
  const groupedForFormatA = useMemo(() => {
    if (report.format !== 'FORMAT_A') return [];
    const groups: Array<{ sessionName: string; rows: ReportRow[] }> = [];
    const indexByName = new Map<string, number>();
    for (const row of filteredRows) {
      const key = row.sessionOrGroup.trim().toLowerCase();
      const idx = indexByName.get(key);
      if (idx === undefined) {
        indexByName.set(key, groups.length);
        groups.push({ sessionName: row.sessionOrGroup, rows: [row] });
      } else {
        groups[idx].rows.push(row);
      }
    }
    return groups;
  }, [report.format, filteredRows]);

  const handleExportCsv = () => {
    const headers = [
      'Row',
      'Group/Session',
      'Code/TicketID',
      '2D_Sales',
      '3D_Sales',
      '2D_Win',
      '3D_Win',
      ...(hasFormatCRowTotals ? ['Printed_Row_Total', 'Row_Variance'] : []),
    ];
    const lines = [headers.join(',')];
    for (const r of report.rows) {
      const rowAudit = audit.layer1.rowResults[r.id];
      const cols = [
        `"${r.rowNumber.replace(/"/g, '""')}"`,
        `"${r.sessionOrGroup.replace(/"/g, '""')}"`,
        `"${r.code.replace(/"/g, '""')}"`,
        String(r.sales2d),
        String(r.sales3d),
        String(r.win2d),
        String(r.win3d),
        ...(hasFormatCRowTotals
          ? [
              r.printedRowTotal !== null && r.printedRowTotal !== undefined
                ? String(r.printedRowTotal)
                : '',
              rowAudit ? String(rowAudit.diff) : '',
            ]
          : []),
      ];
      lines.push(cols.join(','));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger-audit-${report.format.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderMobileCard = (row: ReportRow) => {
    const rowAudit =
      report.format === 'FORMAT_C' ? audit.layer1.rowResults[row.id] : undefined;
    const sessionAudit =
      report.format === 'FORMAT_A'
        ? audit.layer1.sessionResults.find(
            (s) =>
              s.sessionName.trim().toLowerCase() ===
              row.sessionOrGroup.trim().toLowerCase()
          )
        : undefined;
    const isMismatch = rowAudit ? !rowAudit.passed : sessionAudit ? !sessionAudit.passed : false;

    const timeOrGroup =
      report.format === 'FORMAT_B'
        ? row.timeSlot || row.sessionOrGroup
        : report.format === 'FORMAT_C'
          ? `${row.sessionOrGroup} #${row.rowNumber}`
          : `#${row.rowNumber}${row.subNumber ? ` · ${row.subNumber}` : ''}`;

    return (
      <div
        key={row.id}
        className={`p-3.5 border-b border-black/[0.06] space-y-2.5 ${
          isMismatch ? 'bg-red-50/70' : 'bg-white'
        }`}
      >
        {/* Top line: Draw time / Group + Ticket/Code + Row Status + Delete */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="text-[11px] font-mono-tabular font-semibold text-[#6E6E73] shrink-0">
              {timeOrGroup}
            </span>
            <span aria-hidden="true" className="text-black/20">·</span>
            <div className="min-w-0 flex-1">
              <EditableCell
                value={row.code}
                compactTouch
                ariaLabel="Ticket or Agent Code"
                edited={row.edited}
                onCommit={(val) => onUpdateRow(row.id, { code: val.trim(), edited: true })}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {report.format === 'FORMAT_C' && rowAudit ? (
              rowAudit.passed ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  OK
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular font-semibold text-red-700">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {formatRiel(rowAudit.diff, true)}
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                OK
              </span>
            )}

            <button
              type="button"
              onClick={() => onDeleteRow(row.id)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#86868B] hover:text-red-600 rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
              title="Delete row"
              aria-label={`Delete row ${row.rowNumber}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom line: 2x2 Mini-Grid for 2D Sales, 3D Sales, 2D Win, 3D Win */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-[#F5F5F7]/70 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium text-[#6E6E73] shrink-0">2D Sales</span>
            <EditableCell
              value={row.sales2d}
              isNumeric
              compactTouch
              align="right"
              ariaLabel="2D Sales"
              edited={row.edited}
              onCommit={(val) =>
                onUpdateRow(row.id, { sales2d: parseRielAmount(val), edited: true })
              }
            />
          </div>

          <div className="bg-[#F5F5F7]/70 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium text-[#6E6E73] shrink-0">3D Sales</span>
            <EditableCell
              value={row.sales3d}
              isNumeric
              compactTouch
              align="right"
              ariaLabel="3D Sales"
              edited={row.edited}
              onCommit={(val) =>
                onUpdateRow(row.id, { sales3d: parseRielAmount(val), edited: true })
              }
            />
          </div>

          <div className="bg-[#F5F5F7]/70 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium text-red-700 shrink-0">2D Win</span>
            <EditableCell
              value={row.win2d}
              isNumeric
              isRed
              compactTouch
              align="right"
              ariaLabel="2D Win"
              edited={row.edited}
              onCommit={(val) =>
                onUpdateRow(row.id, { win2d: parseRielAmount(val), edited: true })
              }
            />
          </div>

          <div className="bg-[#F5F5F7]/70 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium text-red-700 shrink-0">3D Win</span>
            <EditableCell
              value={row.win3d}
              isNumeric
              isRed
              compactTouch
              align="right"
              ariaLabel="3D Win"
              edited={row.edited}
              onCommit={(val) =>
                onUpdateRow(row.id, { win3d: parseRielAmount(val), edited: true })
              }
            />
          </div>
        </div>

        {/* Extra Format C Row Total Check (only when sheet has សរុប column) */}
        {hasFormatCRowTotals && (
          <div className="bg-[#F5F5F7]/70 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-medium text-[#1D1D1F] block">
                សរុប (Printed Row Total)
              </span>
              <span className="text-[10px] text-[#6E6E73]">
                Calc: {formatRiel(row.sales2d + row.sales3d)}
              </span>
            </div>
            <div className="w-36">
              <EditableCell
                value={row.printedRowTotal ?? 0}
                isNumeric
                compactTouch
                align="right"
                ariaLabel="Printed Row Total"
                edited={row.edited}
                onCommit={(val) =>
                  onUpdateRow(row.id, {
                    printedRowTotal:
                      val.trim() === '' ? null : parseRielAmount(val),
                    edited: true,
                  })
                }
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderDesktopRow = (row: ReportRow) => {
    const rowAudit =
      report.format === 'FORMAT_C' ? audit.layer1.rowResults[row.id] : undefined;
    const isRowMismatch = rowAudit ? !rowAudit.passed : false;

    return (
      <tr
        key={row.id}
        className={`border-b border-black/[0.04] transition-colors ${
          isRowMismatch ? 'bg-red-50/70 hover:bg-red-50' : 'hover:bg-[#F5F5F7]/60'
        }`}
      >
        <td className="px-2 py-1 w-16">
          <EditableCell
            value={row.rowNumber}
            ariaLabel="Row number"
            edited={row.edited}
            onCommit={(val) => onUpdateRow(row.id, { rowNumber: val.trim(), edited: true })}
          />
        </td>

        {report.format === 'FORMAT_A' && (
          <td className="px-2 py-1 w-16">
            <EditableCell
              value={row.subNumber || ''}
              ariaLabel="Sub number"
              edited={row.edited}
              onCommit={(val) => onUpdateRow(row.id, { subNumber: val.trim(), edited: true })}
            />
          </td>
        )}

        {(report.format === 'FORMAT_B' || report.format === 'FORMAT_C') && (
          <td className="px-2 py-1 w-24">
            <EditableCell
              value={
                report.format === 'FORMAT_B'
                  ? row.timeSlot || row.sessionOrGroup
                  : row.sessionOrGroup
              }
              ariaLabel={report.format === 'FORMAT_B' ? 'Time slot' : 'Section'}
              edited={row.edited}
              onCommit={(val) =>
                onUpdateRow(row.id, {
                  sessionOrGroup: val.trim(),
                  timeSlot: report.format === 'FORMAT_B' ? val.trim() : row.timeSlot,
                  edited: true,
                })
              }
            />
          </td>
        )}

        <td className="px-2 py-1 min-w-[130px]">
          <EditableCell
            value={row.code}
            ariaLabel="Ticket or Agent Code"
            edited={row.edited}
            onCommit={(val) => onUpdateRow(row.id, { code: val.trim(), edited: true })}
          />
        </td>

        <td className="px-2 py-1 min-w-[115px]">
          <EditableCell
            value={row.sales2d}
            isNumeric
            align="right"
            ariaLabel="2D Sales"
            edited={row.edited}
            onCommit={(val) =>
              onUpdateRow(row.id, { sales2d: parseRielAmount(val), edited: true })
            }
          />
        </td>

        <td className="px-2 py-1 min-w-[115px]">
          <EditableCell
            value={row.sales3d}
            isNumeric
            align="right"
            ariaLabel="3D Sales"
            edited={row.edited}
            onCommit={(val) =>
              onUpdateRow(row.id, { sales3d: parseRielAmount(val), edited: true })
            }
          />
        </td>

        <td className="px-2 py-1 min-w-[105px]">
          <EditableCell
            value={row.win2d}
            isNumeric
            isRed
            align="right"
            ariaLabel="2D Win"
            edited={row.edited}
            onCommit={(val) =>
              onUpdateRow(row.id, { win2d: parseRielAmount(val), edited: true })
            }
          />
        </td>

        <td className="px-2 py-1 min-w-[105px]">
          <EditableCell
            value={row.win3d}
            isNumeric
            isRed
            align="right"
            ariaLabel="3D Win"
            edited={row.edited}
            onCommit={(val) =>
              onUpdateRow(row.id, { win3d: parseRielAmount(val), edited: true })
            }
          />
        </td>

        {hasFormatCRowTotals && (
          <>
            <td className="px-2 py-1 min-w-[120px]">
              <EditableCell
                value={row.printedRowTotal ?? 0}
                isNumeric
                align="right"
                ariaLabel="Printed Row Total"
                edited={row.edited}
                onCommit={(val) =>
                  onUpdateRow(row.id, {
                    printedRowTotal:
                      val.trim() === '' ? null : parseRielAmount(val),
                    edited: true,
                  })
                }
              />
            </td>
            <td className="px-2.5 py-1 text-right whitespace-nowrap">
              {!rowAudit ? (
                <span className="text-[11px] text-[#86868B]">N/A</span>
              ) : rowAudit.passed ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="w-3 h-3" />
                  OK
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular font-semibold text-red-700">
                  <AlertTriangle className="w-3 h-3" />
                  {formatRiel(rowAudit.diff, true)}
                </span>
              )}
            </td>
          </>
        )}

        <td className="px-2 py-1 w-11 text-right">
          <button
            type="button"
            onClick={() => onDeleteRow(row.id)}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#86868B] hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
            title="Delete row"
            aria-label={`Delete row ${row.rowNumber}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </td>
      </tr>
    );
  };

  return (
    <section className="bg-white border border-black/[0.07] rounded-2xl overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-3.5 border-b border-black/[0.06] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-[13px] font-semibold text-[#1D1D1F]">
            Extracted Ledger ({report.rows.length} rows)
          </h2>
          <p className="text-[11px] text-[#6E6E73] mt-0.5">
            Tap any value to fix OCR misreads — all 4 layers recalculate live
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          {/* Search (16px font to prevent iOS Safari zoom) */}
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-[#86868B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code or draw..."
              className="w-full sm:w-52 min-h-[44px] pl-9 pr-3 py-2 text-base bg-[#F5F5F7]/70 border border-black/[0.08] rounded-xl text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:bg-white focus:border-black/25"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {audit.layer1.applicable && (
              <div className="flex items-center gap-1 p-1 bg-[#E8E8ED]/80 rounded-xl border border-black/[0.05]">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`min-h-[44px] px-3 py-1.5 text-[12px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filterMode === 'all'
                      ? 'bg-white text-[#1D1D1F] shadow-xs'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  All ({report.rows.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('mismatches')}
                  className={`min-h-[44px] px-3 py-1.5 text-[12px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filterMode === 'mismatches'
                      ? 'bg-white text-red-700 shadow-xs'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  Mismatches ({audit.layer1.mismatchCount})
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onAddRow}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-[12px] font-medium text-[#1D1D1F] bg-white border border-black/[0.08] rounded-xl hover:bg-[#F5F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Row
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-[12px] font-medium text-[#1D1D1F] bg-white border border-black/[0.08] rounded-xl hover:bg-[#F5F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE (< 640px): Compact Ledger Cards */}
      <div className="sm:hidden">
        {filteredRows.length === 0 ? (
          <div className="px-4 py-10 text-center text-[12px] text-[#86868B]">
            {filterMode === 'mismatches'
              ? 'No mismatched rows found.'
              : 'No rows match your current search filter.'}
          </div>
        ) : report.format === 'FORMAT_A' ? (
          groupedForFormatA.map((group) => {
            const sessionAudit = audit.layer1.sessionResults.find(
              (s) =>
                s.sessionName.trim().toLowerCase() ===
                group.sessionName.trim().toLowerCase()
            );
            const sessionObj = report.sessionTotals.find(
              (st) =>
                st.sessionName.trim().toLowerCase() ===
                group.sessionName.trim().toLowerCase()
            );

            return (
              <div key={group.sessionName}>
                <div className="bg-[#F5F5F7] px-4 py-2 border-y border-black/[0.06] text-[12px] font-semibold text-[#1D1D1F]">
                  {group.sessionName}
                </div>

                {group.rows.map(renderMobileCard)}

                {sessionAudit && (
                  <div
                    className={`p-3.5 border-b border-black/[0.08] space-y-2 ${
                      sessionAudit.passed ? 'bg-[#F5F5F7]/60' : 'bg-red-50/80'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-[#1D1D1F]">
                        Total · {group.sessionName}
                      </span>
                      {sessionAudit.passed ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-700 font-semibold text-[11px]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Mismatch
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white rounded-xl px-2.5 py-1 flex items-center justify-between gap-2 border border-black/[0.06]">
                        <span className="text-[10px] text-[#6E6E73]">2D Sales</span>
                        {sessionObj ? (
                          <EditableCell
                            value={sessionObj.printedSales2d}
                            isNumeric
                            compactTouch
                            align="right"
                            ariaLabel={`${group.sessionName} printed 2D sales total`}
                            onCommit={(val) =>
                              onUpdateSessionTotal(sessionObj.id, {
                                printedSales2d: parseRielAmount(val),
                              })
                            }
                          />
                        ) : (
                          <span className="font-mono-tabular text-[12px] font-semibold">
                            {formatPlainNumber(sessionAudit.printedSales2d)}
                          </span>
                        )}
                      </div>
                      <div className="bg-white rounded-xl px-2.5 py-1 flex items-center justify-between gap-2 border border-black/[0.06]">
                        <span className="text-[10px] text-[#6E6E73]">3D Sales</span>
                        {sessionObj ? (
                          <EditableCell
                            value={sessionObj.printedSales3d}
                            isNumeric
                            compactTouch
                            align="right"
                            ariaLabel={`${group.sessionName} printed 3D sales total`}
                            onCommit={(val) =>
                              onUpdateSessionTotal(sessionObj.id, {
                                printedSales3d: parseRielAmount(val),
                              })
                            }
                          />
                        ) : (
                          <span className="font-mono-tabular text-[12px] font-semibold">
                            {formatPlainNumber(sessionAudit.printedSales3d)}
                          </span>
                        )}
                      </div>
                      <div className="bg-white rounded-xl px-2.5 py-1 flex items-center justify-between gap-2 border border-black/[0.06]">
                        <span className="text-[10px] text-red-700">2D Win</span>
                        {sessionObj ? (
                          <EditableCell
                            value={sessionObj.printedWin2d}
                            isNumeric
                            isRed
                            compactTouch
                            align="right"
                            ariaLabel={`${group.sessionName} printed 2D win total`}
                            onCommit={(val) =>
                              onUpdateSessionTotal(sessionObj.id, {
                                printedWin2d: parseRielAmount(val),
                              })
                            }
                          />
                        ) : (
                          <span className="font-mono-tabular text-[12px] font-semibold text-red-700">
                            {formatPlainNumber(sessionAudit.printedWin2d)}
                          </span>
                        )}
                      </div>
                      <div className="bg-white rounded-xl px-2.5 py-1 flex items-center justify-between gap-2 border border-black/[0.06]">
                        <span className="text-[10px] text-red-700">3D Win</span>
                        {sessionObj ? (
                          <EditableCell
                            value={sessionObj.printedWin3d}
                            isNumeric
                            isRed
                            compactTouch
                            align="right"
                            ariaLabel={`${group.sessionName} printed 3D win total`}
                            onCommit={(val) =>
                              onUpdateSessionTotal(sessionObj.id, {
                                printedWin3d: parseRielAmount(val),
                              })
                            }
                          />
                        ) : (
                          <span className="font-mono-tabular text-[12px] font-semibold text-red-700">
                            {formatPlainNumber(sessionAudit.printedWin3d)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          filteredRows.map(renderMobileCard)
        )}

        {/* Mobile Computed Totals Footer */}
        <div className="bg-[#F5F5F7] border-t border-black/[0.08] p-4 space-y-2">
          <div className="text-[11px] font-semibold text-[#1D1D1F]">
            Computed Column Totals ({report.rows.length} rows)
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-[#6E6E73]">2D Sales</span>
              <span className="font-mono-tabular font-semibold text-[#1D1D1F]">
                {formatRiel(audit.layer2.computedTotals.sales2d)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6E6E73]">3D Sales</span>
              <span className="font-mono-tabular font-semibold text-[#1D1D1F]">
                {formatRiel(audit.layer2.computedTotals.sales3d)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-red-700">2D Win</span>
              <span className="font-mono-tabular font-semibold text-red-700">
                {formatRiel(audit.layer2.computedTotals.win2d)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-red-700">3D Win</span>
              <span className="font-mono-tabular font-semibold text-red-700">
                {formatRiel(audit.layer2.computedTotals.win3d)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* DESKTOP (>= 640px): Scrollable Data Grid */}
      <div className="hidden sm:block overflow-x-auto max-h-[540px] overflow-y-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-[#F5F5F7] border-b border-black/[0.06] text-[10px] text-[#6E6E73]">
            <tr>
              <th className="px-2.5 py-2 font-semibold whitespace-nowrap">
                {report.format === 'FORMAT_C' ? 'ល.រ' : '#'}
              </th>
              {report.format === 'FORMAT_A' && (
                <th className="px-2.5 py-2 font-semibold whitespace-nowrap">No.</th>
              )}
              {report.format === 'FORMAT_B' && (
                <th className="px-2.5 py-2 font-semibold whitespace-nowrap">វេលា (Time)</th>
              )}
              {report.format === 'FORMAT_C' && (
                <th className="px-2.5 py-2 font-semibold whitespace-nowrap">ផ្នែក (Group)</th>
              )}
              <th className="px-2.5 py-2 font-semibold whitespace-nowrap">
                {report.format === 'FORMAT_A' ? 'លេខបង្កាន់ដៃ (Ticket ID)' : 'Code'}
              </th>
              <th className="px-2.5 py-2 font-semibold text-right whitespace-nowrap">
                {report.format === 'FORMAT_A' ? 'លក់សរុប 2D (៛)' : '2លេខ (2D Sales)'}
              </th>
              <th className="px-2.5 py-2 font-semibold text-right whitespace-nowrap">
                {report.format === 'FORMAT_A' ? 'លក់សរុប 3D (៛)' : '3លេខ (3D Sales)'}
              </th>
              <th className="px-2.5 py-2 font-semibold text-right whitespace-nowrap text-red-700">
                {report.format === 'FORMAT_A' ? 'លុយត្រូវ 2D (៛)' : '2D (Win)'}
              </th>
              <th className="px-2.5 py-2 font-semibold text-right whitespace-nowrap text-red-700">
                {report.format === 'FORMAT_A' ? 'លុយត្រូវ 3D (៛)' : '3D (Win)'}
              </th>
              {hasFormatCRowTotals && (
                <>
                  <th className="px-2.5 py-2 font-semibold text-right whitespace-nowrap">
                    សរុប (Row Total)
                  </th>
                  <th className="px-2.5 py-2 font-semibold text-right whitespace-nowrap">
                    Row Check
                  </th>
                </>
              )}
              <th className="px-2 py-2 w-11">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>

          <tbody>
            {filteredRows.length === 0 && (
              <tr>
                <td
                  colSpan={hasFormatCRowTotals ? 10 : 8}
                  className="px-4 py-8 text-center text-[11px] text-[#86868B]"
                >
                  {filterMode === 'mismatches'
                    ? 'No mismatched rows found.'
                    : 'No rows match your current search filter.'}
                </td>
              </tr>
            )}

            {report.format === 'FORMAT_A'
              ? groupedForFormatA.map((group) => {
                  const sessionAudit = audit.layer1.sessionResults.find(
                    (s) =>
                      s.sessionName.trim().toLowerCase() ===
                      group.sessionName.trim().toLowerCase()
                  );
                  const sessionObj = report.sessionTotals.find(
                    (st) =>
                      st.sessionName.trim().toLowerCase() ===
                      group.sessionName.trim().toLowerCase()
                  );

                  return (
                    <React.Fragment key={group.sessionName}>
                      <tr className="bg-[#F5F5F7]/75 border-y border-black/[0.06]">
                        <td
                          colSpan={8}
                          className="px-3 py-1.5 text-[11px] font-semibold text-[#1D1D1F]"
                        >
                          {group.sessionName}
                        </td>
                      </tr>

                      {group.rows.map(renderDesktopRow)}

                      {sessionAudit && (
                        <tr
                          className={`border-b border-black/[0.08] text-[11px] ${
                            sessionAudit.passed ? 'bg-[#F5F5F7]/50' : 'bg-red-50/80'
                          }`}
                        >
                          <td colSpan={3} className="px-3 py-1.5 font-semibold text-[#1D1D1F]">
                            <div className="flex items-center gap-2">
                              <span>Total · {group.sessionName}</span>
                              {sessionAudit.passed ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Verified
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                                  <AlertTriangle className="w-3 h-3" />
                                  Subtotal Mismatch
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-1 text-right font-mono-tabular">
                            {sessionObj ? (
                              <EditableCell
                                value={sessionObj.printedSales2d}
                                isNumeric
                                align="right"
                                ariaLabel={`${group.sessionName} printed 2D sales total`}
                                onCommit={(val) =>
                                  onUpdateSessionTotal(sessionObj.id, {
                                    printedSales2d: parseRielAmount(val),
                                  })
                                }
                              />
                            ) : (
                              formatPlainNumber(sessionAudit.printedSales2d)
                            )}
                            {sessionAudit.diffSales2d !== 0 && (
                              <div className="text-[10px] text-red-700 font-semibold pr-2">
                                Sum: {formatPlainNumber(sessionAudit.computedSales2d)}
                              </div>
                            )}
                          </td>
                          <td className="px-2 py-1 text-right font-mono-tabular">
                            {sessionObj ? (
                              <EditableCell
                                value={sessionObj.printedSales3d}
                                isNumeric
                                align="right"
                                ariaLabel={`${group.sessionName} printed 3D sales total`}
                                onCommit={(val) =>
                                  onUpdateSessionTotal(sessionObj.id, {
                                    printedSales3d: parseRielAmount(val),
                                  })
                                }
                              />
                            ) : (
                              formatPlainNumber(sessionAudit.printedSales3d)
                            )}
                            {sessionAudit.diffSales3d !== 0 && (
                              <div className="text-[10px] text-red-700 font-semibold pr-2">
                                Sum: {formatPlainNumber(sessionAudit.computedSales3d)}
                              </div>
                            )}
                          </td>
                          <td className="px-2 py-1 text-right font-mono-tabular">
                            {sessionObj ? (
                              <EditableCell
                                value={sessionObj.printedWin2d}
                                isNumeric
                                isRed
                                align="right"
                                ariaLabel={`${group.sessionName} printed 2D win total`}
                                onCommit={(val) =>
                                  onUpdateSessionTotal(sessionObj.id, {
                                    printedWin2d: parseRielAmount(val),
                                  })
                                }
                              />
                            ) : (
                              formatPlainNumber(sessionAudit.printedWin2d)
                            )}
                            {sessionAudit.diffWin2d !== 0 && (
                              <div className="text-[10px] text-red-700 font-semibold pr-2">
                                Sum: {formatPlainNumber(sessionAudit.computedWin2d)}
                              </div>
                            )}
                          </td>
                          <td className="px-2 py-1 text-right font-mono-tabular">
                            {sessionObj ? (
                              <EditableCell
                                value={sessionObj.printedWin3d}
                                isNumeric
                                isRed
                                align="right"
                                ariaLabel={`${group.sessionName} printed 3D win total`}
                                onCommit={(val) =>
                                  onUpdateSessionTotal(sessionObj.id, {
                                    printedWin3d: parseRielAmount(val),
                                  })
                                }
                              />
                            ) : (
                              formatPlainNumber(sessionAudit.printedWin3d)
                            )}
                            {sessionAudit.diffWin3d !== 0 && (
                              <div className="text-[10px] text-red-700 font-semibold pr-2">
                                Sum: {formatPlainNumber(sessionAudit.computedWin3d)}
                              </div>
                            )}
                          </td>
                          <td />
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              : filteredRows.map(renderDesktopRow)}
          </tbody>

          {/* Computed Column Grand Totals Footer */}
          <tfoot className="sticky bottom-0 bg-[#F5F5F7] text-[#1D1D1F] border-t border-black/[0.08] text-[11px]">
            <tr>
              <td
                colSpan={report.format === 'FORMAT_A' ? 4 : 3}
                className="px-3 py-2 font-semibold"
              >
                Computed Column Totals ({report.rows.length} rows)
              </td>
              <td className="px-3 py-2 text-right font-mono-tabular font-semibold">
                {formatRiel(audit.layer2.computedTotals.sales2d)}
              </td>
              <td className="px-3 py-2 text-right font-mono-tabular font-semibold">
                {formatRiel(audit.layer2.computedTotals.sales3d)}
              </td>
              <td className="px-3 py-2 text-right font-mono-tabular font-semibold text-red-700">
                {formatRiel(audit.layer2.computedTotals.win2d)}
              </td>
              <td className="px-3 py-2 text-right font-mono-tabular font-semibold text-red-700">
                {formatRiel(audit.layer2.computedTotals.win3d)}
              </td>
              {hasFormatCRowTotals && (
                <td
                  colSpan={2}
                  className="px-3 py-2 text-right font-mono-tabular font-semibold"
                >
                  {formatRiel(
                    audit.layer2.computedTotals.sales2d +
                      audit.layer2.computedTotals.sales3d
                  )}
                </td>
              )}
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
};
