import React from 'react';
import { AlertTriangle, CheckCircle2, MinusCircle, RotateCcw } from 'lucide-react';
import type {
  AuditSummary,
  ExtractedReport,
  ReportRates,
  RoundingMode,
} from '../types/report.ts';
import { formatRiel } from '../utils/numberParser.ts';

interface AuditDashboardProps {
  report: ExtractedReport;
  audit: AuditSummary;
  activeRates: ReportRates;
  roundingMode: RoundingMode;
  onRoundingModeChange: (mode: RoundingMode) => void;
  onRateChange: (key: keyof ReportRates, value: number) => void;
  onResetRates: () => void;
}

export const AuditDashboard: React.FC<AuditDashboardProps> = ({
  report,
  audit,
  activeRates,
  roundingMode,
  onRoundingModeChange,
  onRateChange,
  onResetRates,
}) => {
  const ratesModified =
    activeRates.rate2dPercent !== report.extractedRates.rate2dPercent ||
    activeRates.rate3dPercent !== report.extractedRates.rate3dPercent ||
    activeRates.mult2dWin !== report.extractedRates.mult2dWin ||
    activeRates.mult3dWin !== report.extractedRates.mult3dWin;

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <div
        className={`rounded-xl border px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
          audit.allVerified
            ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-950'
            : 'bg-red-50/70 border-red-200/80 text-red-950'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              audit.allVerified
                ? 'bg-emerald-600 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {audit.allVerified ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )}
          </div>
          <div>
            <h1 className="text-[13px] font-semibold tracking-tight">
              {audit.allVerified ? 'All Calculations Verified' : 'Discrepancy Detected'}
            </h1>
            <p
              className={`text-[11px] mt-0.5 ${
                audit.allVerified ? 'text-emerald-800' : 'text-red-800'
              }`}
            >
              {audit.allVerified
                ? `All 4 verification layers passed with 0៛ variance across ${report.rows.length} rows.`
                : `Printed report differs from computed ledger figures. Review highlighted cells below.`}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:items-end shrink-0">
          <span
            className={`text-[10px] font-medium ${
              audit.allVerified ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {audit.allVerified ? 'Net Variance' : 'Exact Riel Discrepancy'}
          </span>
          <span className="text-base font-semibold font-mono-tabular tracking-tight mt-0.5">
            {audit.allVerified ? '0៛' : formatRiel(audit.headlineDiffRiel, true)}
          </span>
        </div>
      </div>

      {/* Report Metadata + Dynamic Rate Controls */}
      <div className="bg-white border border-black/[0.07] rounded-xl divide-y divide-black/[0.06]">
        <div className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div>
            <div className="text-[12px] font-semibold text-[#1D1D1F]">
              {report.reportTitle}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#6E6E73] mt-0.5">
              <span>{report.formatLabel}</span>
              {report.agentOrHeader && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{report.agentOrHeader}</span>
                </>
              )}
              {report.reportDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{report.reportDate}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {report.pageCount} {report.pageCount === 1 ? 'page' : 'pages'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{report.rows.length} rows</span>
            </div>
          </div>

          {ratesModified && (
            <button
              type="button"
              onClick={onResetRates}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg hover:bg-amber-100/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
            >
              <RotateCcw className="w-3 h-3" />
              Reset to Extracted Rates
            </button>
          )}
        </div>

        {/* Dynamic Commission % and Payout Multiplier Overrides */}
        <div className="px-4 py-3 bg-[#F5F5F7]/50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-[#1D1D1F]">
              Active Commission & Payout Multipliers
            </span>
            {ratesModified && (
              <span className="text-[10px] font-medium text-amber-700">
                Manual override active
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <label className="block bg-white border border-black/[0.07] rounded-lg px-2.5 py-1.5">
              <span className="block text-[10px] text-[#6E6E73]">2D Commission (%)</span>
              <input
                type="number"
                step="0.01"
                value={activeRates.rate2dPercent}
                onChange={(e) => onRateChange('rate2dPercent', Number(e.target.value) || 0)}
                className="mt-0.5 w-full text-[12px] font-semibold font-mono-tabular text-[#1D1D1F] focus:outline-none"
              />
            </label>
            <label className="block bg-white border border-black/[0.07] rounded-lg px-2.5 py-1.5">
              <span className="block text-[10px] text-[#6E6E73]">3D Commission (%)</span>
              <input
                type="number"
                step="0.01"
                value={activeRates.rate3dPercent}
                onChange={(e) => onRateChange('rate3dPercent', Number(e.target.value) || 0)}
                className="mt-0.5 w-full text-[12px] font-semibold font-mono-tabular text-[#1D1D1F] focus:outline-none"
              />
            </label>
            <label className="block bg-white border border-black/[0.07] rounded-lg px-2.5 py-1.5">
              <span className="block text-[10px] text-[#6E6E73]">2D Win Multiplier (×)</span>
              <input
                type="number"
                step="1"
                value={activeRates.mult2dWin}
                onChange={(e) => onRateChange('mult2dWin', Number(e.target.value) || 0)}
                className="mt-0.5 w-full text-[12px] font-semibold font-mono-tabular text-red-700 focus:outline-none"
              />
            </label>
            <label className="block bg-white border border-black/[0.07] rounded-lg px-2.5 py-1.5">
              <span className="block text-[10px] text-[#6E6E73]">3D Win Multiplier (×)</span>
              <input
                type="number"
                step="1"
                value={activeRates.mult3dWin}
                onChange={(e) => onRateChange('mult3dWin', Number(e.target.value) || 0)}
                className="mt-0.5 w-full text-[12px] font-semibold font-mono-tabular text-red-700 focus:outline-none"
              />
            </label>
          </div>

          {/* Rounding Mode Selector */}
          <div className="mt-3 pt-3 border-t border-black/[0.06] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div>
              <span className="block text-[11px] font-semibold text-[#1D1D1F]">
                Rounding Mode
              </span>
              <span className="block text-[10px] text-[#6E6E73] mt-0.5">
                {roundingMode === 'auto'
                  ? audit.effectiveRounding === 'nearest_100'
                    ? 'Auto active rule: Nearest 100៛ (ThinhNam / ឆ្នោតខ្មែរ / ឆ្នោតVN)'
                    : 'Auto active rule: Exact Riel (Multi-Page Agent Summary)'
                  : audit.effectiveRounding === 'nearest_100'
                    ? 'Manual override: Nearest 100៛ (0–49 ↓ / 50–99 ↑)'
                    : 'Manual override: Exact Riel (No Rounding)'}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Rounding Mode"
              className="inline-flex flex-wrap sm:flex-nowrap items-center gap-0.5 p-0.5 bg-[#E8E8ED]/80 rounded-lg border border-black/[0.05] self-start lg:self-auto"
            >
              {(
                [
                  { id: 'auto', label: 'Auto (By Template)' },
                  { id: 'nearest_100', label: 'Nearest 100៛ (0–49 ↓ / 50–99 ↑)' },
                  { id: 'exact', label: 'Exact (No Rounding)' },
                ] as const
              ).map((opt) => {
                const active = roundingMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onRoundingModeChange(opt.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
        </div>
      </div>

      {/* 4-Layer Audit Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* LAYER 1 */}
        <div className="bg-white border border-black/[0.07] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[12px] font-semibold text-[#1D1D1F]">
                Layer 1 · Row & Session Audit
              </h3>
              <p className="text-[11px] text-[#6E6E73] mt-0.5">
                {audit.layer1.mode === 'ROW_TOTALS'
                  ? 'Verifies every row សរុប equals 2លេខ + 3លេខ'
                  : audit.layer1.mode === 'SESSION_TOTALS'
                    ? 'Verifies each draw session matches its printed Total row'
                    : 'Single-sheet layout without intermediate subtotals'}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                !audit.layer1.applicable
                  ? 'text-[#6E6E73]'
                  : audit.layer1.passed
                    ? 'text-emerald-700'
                    : 'text-red-700'
              }`}
            >
              {!audit.layer1.applicable ? (
                <>
                  <MinusCircle className="w-3.5 h-3.5" />
                  Not Applicable
                </>
              ) : audit.layer1.passed ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Passed ({audit.layer1.totalChecked}/{audit.layer1.totalChecked})
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {audit.layer1.mismatchCount} Mismatch
                </>
              )}
            </span>
          </div>

          <div className="p-4">
            {audit.layer1.mode === 'NONE' && (
              <p className="text-[11px] text-[#6E6E73] leading-relaxed">
                Format B (ThinhNam / ឆ្នោតខ្មែរ) groups entries by time slot (<span className="font-mono-tabular">វេលា</span>) directly into the bottom summary without intermediate row totals or session subtotals.
              </p>
            )}

            {audit.layer1.mode === 'ROW_TOTALS' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] py-1 border-b border-black/[0.05]">
                  <span className="text-[#6E6E73]">Rows Audited (2លេខ + 3លេខ = សរុប)</span>
                  <span className="font-mono-tabular font-semibold text-[#1D1D1F]">
                    {audit.layer1.totalChecked} rows
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] py-1">
                  <span className="text-[#6E6E73]">Mismatched Rows</span>
                  <span
                    className={`font-mono-tabular font-semibold ${
                      audit.layer1.mismatchCount === 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {audit.layer1.mismatchCount}
                  </span>
                </div>
                {audit.layer1.mismatchCount > 0 && (
                  <div className="mt-2 pt-2 border-t border-black/[0.05] space-y-1">
                    {report.rows
                      .filter((r) => !audit.layer1.rowResults[r.id]?.passed)
                      .slice(0, 4)
                      .map((r) => {
                        const res = audit.layer1.rowResults[r.id];
                        return (
                          <div
                            key={r.id}
                            className="flex items-center justify-between text-[11px] bg-red-50/80 border border-red-200/70 rounded-lg px-2.5 py-1 text-red-900"
                          >
                            <span>
                              {r.sessionOrGroup} #{r.rowNumber} ({r.code || '—'})
                            </span>
                            <span className="font-mono-tabular font-semibold">
                              Printed {formatRiel(res.printedTotal)} vs {formatRiel(res.computedTotal)} ({formatRiel(res.diff, true)})
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}

            {audit.layer1.mode === 'SESSION_TOTALS' && (
              <div className="divide-y divide-black/[0.05] text-[11px]">
                {audit.layer1.sessionResults.map((s) => (
                  <div key={s.sessionId} className="py-1.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-medium text-[#1D1D1F]">{s.sessionName}</span>
                      <span className="text-[#86868B] ml-1.5 text-[10px]">({s.rowCount} tickets)</span>
                    </div>
                    {s.passed ? (
                      <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Match
                      </span>
                    ) : (
                      <span className="text-red-700 font-mono-tabular font-semibold">
                        Diff: {[
                          s.diffSales2d !== 0 ? `2D ${formatRiel(s.diffSales2d, true)}` : '',
                          s.diffSales3d !== 0 ? `3D ${formatRiel(s.diffSales3d, true)}` : '',
                          s.diffWin2d !== 0 ? `2D Win ${formatRiel(s.diffWin2d, true)}` : '',
                          s.diffWin3d !== 0 ? `3D Win ${formatRiel(s.diffWin3d, true)}` : '',
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* LAYER 2 */}
        <div className="bg-white border border-black/[0.07] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[12px] font-semibold text-[#1D1D1F]">
                Layer 2 · Column Grand Totals
              </h3>
              <p className="text-[11px] text-[#6E6E73] mt-0.5">
                Sum of all extracted rows vs printed summary totals
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                audit.layer2.passed ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {audit.layer2.passed ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Passed
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Mismatch
                </>
              )}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="bg-[#F5F5F7]/70 text-[#6E6E73] text-[10px] border-b border-black/[0.06]">
                  <th className="text-left font-medium px-4 py-1.5">Column</th>
                  <th className="text-right font-medium px-3 py-1.5">Computed Sum</th>
                  <th className="text-right font-medium px-3 py-1.5">Printed</th>
                  <th className="text-right font-medium px-4 py-1.5">Diff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {audit.layer2.columns.map((col) => (
                  <tr key={col.key} className={!col.passed ? 'bg-red-50/70' : undefined}>
                    <td className="px-4 py-2 font-medium text-[#1D1D1F]">{col.label}</td>
                    <td className="px-3 py-2 text-right font-mono-tabular text-[#1D1D1F]">
                      {formatRiel(col.computed)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-tabular text-[#6E6E73]">
                      {formatRiel(col.printed)}
                    </td>
                    <td
                      className={`px-4 py-2 text-right font-mono-tabular font-semibold ${
                        col.passed ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {col.passed ? '0៛' : formatRiel(col.diff, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* LAYER 3 */}
        <div className="bg-white border border-black/[0.07] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[12px] font-semibold text-[#1D1D1F]">
                Layer 3 · Commission & Payout Math
              </h3>
              <p className="text-[11px] text-[#6E6E73] mt-0.5">
                Sales × % and Win × Multiplier ({audit.effectiveRounding === 'nearest_100' ? 'Nearest 100៛ rounding' : 'Exact Riel'})
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                audit.layer3.passed ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {audit.layer3.passed ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Passed
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Mismatch
                </>
              )}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="bg-[#F5F5F7]/70 text-[#6E6E73] text-[10px] border-b border-black/[0.06]">
                  <th className="text-left font-medium px-4 py-1.5">Line Item</th>
                  <th className="text-right font-medium px-3 py-1.5">Rate</th>
                  <th className="text-right font-medium px-3 py-1.5">Expected</th>
                  <th className="text-right font-medium px-3 py-1.5">Printed</th>
                  <th className="text-right font-medium px-4 py-1.5">Diff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {audit.layer3.items.map((item) => (
                  <tr key={item.key} className={!item.passed ? 'bg-red-50/70' : undefined}>
                    <td className="px-4 py-2 font-medium text-[#1D1D1F]">{item.label}</td>
                    <td className="px-3 py-2 text-right font-mono-tabular text-[#6E6E73]">
                      {item.rateLabel}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-tabular text-[#1D1D1F]">
                      <div>{formatRiel(item.expectedFromPrintedBase)}</div>
                      {item.wasRounded && (
                        <div className="text-[10px] font-normal text-[#86868B] mt-0.5">
                          exact: {formatRiel(item.exactFromPrintedBase)}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-tabular text-[#6E6E73]">
                      {formatRiel(item.printedResult)}
                    </td>
                    <td
                      className={`px-4 py-2 text-right font-mono-tabular font-semibold ${
                        item.passed ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {item.passed ? '0៛' : formatRiel(item.diffPrintedMath, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* LAYER 4 */}
        <div className="bg-white border border-black/[0.07] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[12px] font-semibold text-[#1D1D1F]">
                Layer 4 · Final Net Balance
              </h3>
              <p className="text-[11px] text-[#6E6E73] mt-0.5">
                End-to-end audit from raw rows through net sales, payouts, and adjustments
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                audit.layer4.passed ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {audit.layer4.passed ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Passed
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Mismatch
                </>
              )}
            </span>
          </div>

          <div className="p-4 space-y-2 text-[11px]">
            <div className="flex items-center justify-between py-0.5">
              <span className="text-[#6E6E73]">Audited Net Sales (from rows)</span>
              <span className="font-mono-tabular font-medium text-[#1D1D1F]">
                {formatRiel(audit.layer3.computedTotalNetSales)}
              </span>
            </div>
            <div className="flex items-center justify-between py-0.5">
              <span className="text-[#6E6E73]">Audited Total Payout (from rows)</span>
              <span className="font-mono-tabular font-medium text-red-700">
                -{formatRiel(audit.layer3.computedTotalPayout)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-t border-black/[0.05]">
              <span className="text-[#1D1D1F] font-medium">
                {report.format === 'FORMAT_A'
                  ? 'Audited Gross Balance (សមតុល្យសរុប)'
                  : 'Audited Net Balance'}
              </span>
              <span className="font-mono-tabular font-semibold text-[#1D1D1F]">
                {formatRiel(audit.layer4.computedGrossBalance)}
              </span>
            </div>

            {report.format === 'FORMAT_A' && (
              <>
                <div className="flex items-center justify-between py-0.5">
                  <span className="text-[#6E6E73]">Old Balance (លុយចាស់)</span>
                  <span className="font-mono-tabular text-[#1D1D1F]">
                    {formatRiel(audit.layer4.oldBalance, true)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-0.5">
                  <span className="text-[#6E6E73]">Error Adjustment (លុយខុស)</span>
                  <span className="font-mono-tabular text-[#1D1D1F]">
                    {formatRiel(audit.layer4.errorAdjustment, true)}
                  </span>
                </div>
              </>
            )}

            <div className="pt-2.5 mt-1 border-t border-black/[0.06] grid grid-cols-3 gap-2">
              <div>
                <span className="block text-[10px] text-[#86868B]">Audited Final</span>
                <span className="block text-[13px] font-semibold font-mono-tabular text-[#1D1D1F] mt-0.5">
                  {formatRiel(audit.layer4.computedFinalBalance)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-[#86868B]">Printed Final</span>
                <span className="block text-[13px] font-semibold font-mono-tabular text-[#1D1D1F] mt-0.5">
                  {formatRiel(audit.layer4.printedFinalBalance)}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[10px] text-[#86868B]">Balance Diff</span>
                <span
                  className={`block text-[13px] font-semibold font-mono-tabular mt-0.5 ${
                    audit.layer4.diffFinalBalance === 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {audit.layer4.diffFinalBalance === 0
                    ? '0៛'
                    : formatRiel(audit.layer4.diffFinalBalance, true)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
