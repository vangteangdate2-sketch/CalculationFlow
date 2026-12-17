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
      {/* Sticky Top Status Banner (compact on mobile, static card on desktop) */}
      <div
        className={`sticky top-0 z-30 pt-safe sm:static sm:pt-0 -mx-4 sm:mx-0 shadow-xs sm:shadow-none ${
          audit.allVerified
            ? 'bg-emerald-700 text-white sm:rounded-2xl'
            : 'bg-red-700 text-white sm:rounded-2xl'
        }`}
      >
        <div className="px-4 py-2.5 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              {audit.allVerified ? (
                <CheckCircle2 className="w-4 h-4 text-white" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-white" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-[12px] sm:text-[13px] font-bold tracking-tight truncate">
                {audit.allVerified ? 'VERIFIED · EXACT MATCH' : 'MISMATCH FOUND'}
              </h1>
              <p className="text-[11px] text-white/85 truncate">
                {audit.allVerified
                  ? `4 layers passed · ${report.rows.length} rows`
                  : `Off by ${formatRiel(audit.headlineDiffRiel, true)} · Check highlighted`}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="block text-[10px] text-white/80">
              នៅសល់ (Final)
            </span>
            <span className="block text-[15px] sm:text-base font-bold font-mono-tabular tracking-tight">
              {formatRiel(audit.layer4.printedFinalBalance)}
            </span>
          </div>
        </div>
      </div>

      {/* Report Metadata + Dynamic Rate Controls */}
      <div className="bg-white border border-black/[0.07] rounded-2xl divide-y divide-black/[0.06]">
        <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <div className="text-[13px] font-semibold text-[#1D1D1F]">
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
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[12px] font-medium text-amber-900 bg-amber-50 border border-amber-200/80 rounded-xl hover:bg-amber-100/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Rates
            </button>
          )}
        </div>

        {/* Dynamic Commission % and Payout Multiplier Overrides (16px inputs to prevent iOS zoom) */}
        <div className="px-4 py-3 bg-[#F5F5F7]/50">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[12px] font-semibold text-[#1D1D1F]">
              Active Commission & Win Multipliers
            </span>
            {ratesModified && (
              <span className="text-[11px] font-medium text-amber-700">
                Override active
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <label className="block bg-white border border-black/[0.08] rounded-xl px-3 py-2 min-h-[48px]">
              <span className="block text-[10px] text-[#6E6E73]">2D Rate (%)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                value={activeRates.rate2dPercent}
                onChange={(e) => onRateChange('rate2dPercent', Number(e.target.value) || 0)}
                className="mt-0.5 w-full min-h-[30px] text-base font-semibold font-mono-tabular text-[#1D1D1F] focus:outline-none bg-transparent"
              />
            </label>
            <label className="block bg-white border border-black/[0.08] rounded-xl px-3 py-2 min-h-[48px]">
              <span className="block text-[10px] text-[#6E6E73]">3D Rate (%)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                value={activeRates.rate3dPercent}
                onChange={(e) => onRateChange('rate3dPercent', Number(e.target.value) || 0)}
                className="mt-0.5 w-full min-h-[30px] text-base font-semibold font-mono-tabular text-[#1D1D1F] focus:outline-none bg-transparent"
              />
            </label>
            <label className="block bg-white border border-black/[0.08] rounded-xl px-3 py-2 min-h-[48px]">
              <span className="block text-[10px] text-[#6E6E73]">2D Win (×)</span>
              <input
                type="number"
                inputMode="numeric"
                step="1"
                value={activeRates.mult2dWin}
                onChange={(e) => onRateChange('mult2dWin', Number(e.target.value) || 0)}
                className="mt-0.5 w-full min-h-[30px] text-base font-semibold font-mono-tabular text-red-700 focus:outline-none bg-transparent"
              />
            </label>
            <label className="block bg-white border border-black/[0.08] rounded-xl px-3 py-2 min-h-[48px]">
              <span className="block text-[10px] text-[#6E6E73]">3D Win (×)</span>
              <input
                type="number"
                inputMode="numeric"
                step="1"
                value={activeRates.mult3dWin}
                onChange={(e) => onRateChange('mult3dWin', Number(e.target.value) || 0)}
                className="mt-0.5 w-full min-h-[30px] text-base font-semibold font-mono-tabular text-red-700 focus:outline-none bg-transparent"
              />
            </label>
          </div>

          {/* Rounding Mode Selector */}
          <div className="mt-3 pt-3 border-t border-black/[0.06] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div>
              <span className="block text-[12px] font-semibold text-[#1D1D1F]">
                Rounding Mode
              </span>
              <span className="block text-[11px] text-[#6E6E73] mt-0.5">
                {roundingMode === 'auto'
                  ? audit.effectiveRounding === 'floor_100'
                    ? 'Auto: Floor 100៛ ↓ (ឆ្នោតVN · always round down)'
                    : audit.effectiveRounding === 'nearest_100'
                      ? 'Auto: Nearest 100៛ (ThinhNam / ឆ្នោតខ្មែរ)'
                      : 'Auto: Exact Riel (Multi-Page Agent Summary)'
                  : audit.effectiveRounding === 'floor_100'
                    ? 'Override: Floor 100៛ ↓ (01–99 dropped to 00)'
                    : audit.effectiveRounding === 'nearest_100'
                      ? 'Override: Nearest 100៛ (0–49 ↓ / 50–99 ↑)'
                      : 'Override: Exact Riel (No Rounding)'}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Rounding Mode"
              className="grid grid-cols-2 sm:inline-flex items-center gap-2 p-1 bg-[#E8E8ED]/80 rounded-xl border border-black/[0.05] w-full sm:w-auto"
            >
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'floor_100', label: 'Floor 100៛ ↓' },
                  { id: 'nearest_100', label: 'Nearest 100៛' },
                  { id: 'exact', label: 'Exact' },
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
                    className={`min-h-[44px] px-3 py-2 text-[12px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
        <div className="bg-white border border-black/[0.07] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[12px] font-semibold text-[#1D1D1F]">
                Layer 1 · Draw Subtotals & Row Check
              </h3>
              <p className="text-[11px] text-[#6E6E73] mt-0.5">
                {audit.layer1.mode === 'ROW_TOTALS'
                  ? 'Verifies every row សរុប equals 2លេខ + 3លេខ'
                  : audit.layer1.mode === 'SESSION_TOTALS'
                    ? 'Verifies each draw session against its Total row'
                    : report.format === 'FORMAT_C'
                      ? 'N/A — No សរុប column on this 6-column sheet'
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
                  {report.format === 'FORMAT_C' ? 'N/A — No សរុប column' : 'N/A'}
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
                {report.format === 'FORMAT_C' ? (
                  <>
                    N/A — No <span className="font-medium text-[#1D1D1F]">សរុប</span> column on this 6-column ឆ្នោតVN sheet (<span className="font-mono-tabular">ល.រ · Code · 2លេខ · 3លេខ · 2D · 3D</span>). Rows total directly into the bottom summary.
                  </>
                ) : (
                  <>
                    Format B (ThinhNam / ឆ្នោតខ្មែរ) totals every time slot (<span className="font-mono-tabular">វេលា</span>) directly into the bottom summary.
                  </>
                )}
              </p>
            )}

            {audit.layer1.mode === 'ROW_TOTALS' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[12px] py-1.5 border-b border-black/[0.05]">
                  <div>
                    <div className="font-medium text-[#1D1D1F]">សរុប Row Verification</div>
                    <div className="text-[10px] text-[#6E6E73]">2លេខ + 3លេខ = សរុប</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-tabular font-semibold text-[#1D1D1F]">
                      {audit.layer1.totalChecked} rows
                    </div>
                    <div
                      className={`text-[10px] font-mono-tabular font-semibold ${
                        audit.layer1.mismatchCount === 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {audit.layer1.mismatchCount} mismatches
                    </div>
                  </div>
                </div>
                {audit.layer1.mismatchCount > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {report.rows
                      .filter((r) => !audit.layer1.rowResults[r.id]?.passed)
                      .slice(0, 4)
                      .map((r) => {
                        const res = audit.layer1.rowResults[r.id];
                        return (
                          <div
                            key={r.id}
                            className="flex items-center justify-between gap-2 text-[11px] bg-red-50/80 border border-red-200/70 rounded-xl px-3 py-2 text-red-900"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold truncate">
                                {r.sessionOrGroup} #{r.rowNumber} ({r.code || '—'})
                              </div>
                              <div className="text-[10px] text-red-700">
                                Calc {formatRiel(res.computedTotal)} vs Printed {formatRiel(res.printedTotal)}
                              </div>
                            </div>
                            <span className="font-mono-tabular font-bold shrink-0">
                              {formatRiel(res.diff, true)}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}

            {audit.layer1.mode === 'SESSION_TOTALS' && (
              <div className="divide-y divide-black/[0.05]">
                {audit.layer1.sessionResults.map((s) => (
                  <div key={s.sessionId} className="py-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[12px] font-medium text-[#1D1D1F] truncate">
                        {s.sessionName}
                      </div>
                      <div className="text-[10px] text-[#6E6E73]">
                        {s.rowCount} tickets · 2D {formatRiel(s.computedSales2d)} / 3D {formatRiel(s.computedSales3d)}
                      </div>
                    </div>
                    {s.passed ? (
                      <span className="text-[11px] text-emerald-700 font-semibold inline-flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Match
                      </span>
                    ) : (
                      <div className="text-right shrink-0">
                        <span className="text-[11px] text-red-700 font-mono-tabular font-semibold block">
                          Mismatch
                        </span>
                        <span className="text-[10px] text-red-700 font-mono-tabular">
                          {[
                            s.diffSales2d !== 0 ? `2D ${formatRiel(s.diffSales2d, true)}` : '',
                            s.diffSales3d !== 0 ? `3D ${formatRiel(s.diffSales3d, true)}` : '',
                            s.diffWin2d !== 0 ? `2W ${formatRiel(s.diffWin2d, true)}` : '',
                            s.diffWin3d !== 0 ? `3W ${formatRiel(s.diffWin3d, true)}` : '',
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* LAYER 2 */}
        <div className="bg-white border border-black/[0.07] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[12px] font-semibold text-[#1D1D1F]">
                Layer 2 · Column Grand Totals
              </h3>
              <p className="text-[11px] text-[#6E6E73] mt-0.5">
                ប្រាក់សរុប · Sum of rows vs printed totals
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

          {/* Mobile (< 640px): Stacked 2-column summary rows */}
          <div className="sm:hidden divide-y divide-black/[0.05]">
            {audit.layer2.columns.map((col) => (
              <div
                key={col.key}
                className={`px-4 py-2.5 flex items-center justify-between gap-3 ${
                  !col.passed ? 'bg-red-50/70' : ''
                }`}
              >
                <div>
                  <div className="text-[12px] font-medium text-[#1D1D1F]">{col.label}</div>
                  <div className="text-[10px] text-[#6E6E73] font-mono-tabular mt-0.5">
                    Printed: {formatRiel(col.printed)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[12px] font-mono-tabular font-semibold text-[#1D1D1F]">
                    {formatRiel(col.computed)}
                  </div>
                  <div
                    className={`text-[10px] font-mono-tabular font-semibold mt-0.5 ${
                      col.passed ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {col.passed ? 'Variance 0៛' : `Variance ${formatRiel(col.diff, true)}`}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop (>= 640px): 4-column table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="bg-[#F5F5F7]/70 text-[#6E6E73] text-[10px] border-b border-black/[0.06]">
                  <th className="text-left font-medium px-4 py-1.5">Column</th>
                  <th className="text-right font-medium px-3 py-1.5">Computed Sum</th>
                  <th className="text-right font-medium px-3 py-1.5">Printed</th>
                  <th className="text-right font-medium px-4 py-1.5">Variance</th>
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
        <div className="bg-white border border-black/[0.07] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[12px] font-semibold text-[#1D1D1F]">
                Layer 3 · Commission & Payout Math
              </h3>
              <p className="text-[11px] text-[#6E6E73] mt-0.5">
                {audit.effectiveRounding === 'floor_100'
                  ? 'Floor 100៛ ↓ (always round down)'
                  : audit.effectiveRounding === 'nearest_100'
                    ? 'Nearest 100៛ rounding active'
                    : 'Exact Riel calculation'}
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

          {/* Mobile (< 640px): Stacked 2-column summary rows */}
          <div className="sm:hidden divide-y divide-black/[0.05]">
            {audit.layer3.items.map((item) => (
              <div
                key={item.key}
                className={`px-4 py-2.5 flex items-center justify-between gap-3 ${
                  !item.passed ? 'bg-red-50/70' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-[#1D1D1F]">
                    {item.label} <span className="font-mono-tabular text-[#6E6E73]">({item.rateLabel})</span>
                  </div>
                  <div className="text-[10px] text-[#6E6E73] font-mono-tabular mt-0.5">
                    Printed: {formatRiel(item.printedResult)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[12px] font-mono-tabular font-semibold text-[#1D1D1F]">
                    {formatRiel(item.expectedFromPrintedBase)}
                  </div>
                  {item.wasRounded && (
                    <div className="text-[10px] font-mono-tabular text-[#86868B] mt-0.5">
                      exact: {formatRiel(item.exactFromPrintedBase)}
                    </div>
                  )}
                  <div
                    className={`text-[10px] font-mono-tabular font-semibold mt-0.5 ${
                      item.passed ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {item.passed ? 'Variance 0៛' : `Variance ${formatRiel(item.diffPrintedMath, true)}`}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop (>= 640px): 5-column table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="bg-[#F5F5F7]/70 text-[#6E6E73] text-[10px] border-b border-black/[0.06]">
                  <th className="text-left font-medium px-4 py-1.5">Line Item</th>
                  <th className="text-right font-medium px-3 py-1.5">Rate</th>
                  <th className="text-right font-medium px-3 py-1.5">Expected</th>
                  <th className="text-right font-medium px-3 py-1.5">Printed</th>
                  <th className="text-right font-medium px-4 py-1.5">Variance</th>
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
        <div className="bg-white border border-black/[0.07] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[12px] font-semibold text-[#1D1D1F]">
                Layer 4 · Final Net Balance
              </h3>
              <p className="text-[11px] text-[#6E6E73] mt-0.5">
                នៅសល់ · End-to-end balance reconciliation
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

          <div className="p-4 space-y-2 text-[12px]">
            <div className="flex items-center justify-between py-1">
              <div>
                <div className="text-[#1D1D1F] font-medium">Net Sales</div>
                <div className="text-[10px] text-[#6E6E73]">ប្រាក់លក់នៅសល់ (2D + 3D)</div>
              </div>
              <span className="font-mono-tabular font-semibold text-[#1D1D1F]">
                {formatRiel(audit.layer3.computedTotalNetSales)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <div>
                <div className="text-[#1D1D1F] font-medium">Total Payout</div>
                <div className="text-[10px] text-[#6E6E73]">សរុបលុយត្រូវ (2D + 3D)</div>
              </div>
              <span className="font-mono-tabular font-semibold text-red-700">
                -{formatRiel(audit.layer3.computedTotalPayout)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-t border-black/[0.05]">
              <div>
                <div className="text-[#1D1D1F] font-medium">
                  {report.format === 'FORMAT_A' ? 'សមតុល្យសរុប (Gross)' : 'Net Balance'}
                </div>
                <div className="text-[10px] text-[#6E6E73]">Net Sales − Total Payout</div>
              </div>
              <span className="font-mono-tabular font-semibold text-[#1D1D1F]">
                {formatRiel(audit.layer4.computedGrossBalance)}
              </span>
            </div>

            {report.format === 'FORMAT_A' && (
              <>
                <div className="flex items-center justify-between py-1">
                  <div>
                    <div className="text-[#6E6E73]">លុយចាស់</div>
                    <div className="text-[10px] text-[#86868B]">Old Balance</div>
                  </div>
                  <span className="font-mono-tabular text-[#1D1D1F]">
                    {formatRiel(audit.layer4.oldBalance, true)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <div>
                    <div className="text-[#6E6E73]">លុយខុស</div>
                    <div className="text-[10px] text-[#86868B]">Error Adjustment</div>
                  </div>
                  <span className="font-mono-tabular text-[#1D1D1F]">
                    {formatRiel(audit.layer4.errorAdjustment, true)}
                  </span>
                </div>
              </>
            )}

            <div className="pt-3 mt-1 border-t border-black/[0.06] grid grid-cols-3 gap-2">
              <div>
                <span className="block text-[10px] text-[#86868B]">Computed</span>
                <span className="block text-[13px] font-semibold font-mono-tabular text-[#1D1D1F] mt-0.5">
                  {formatRiel(audit.layer4.computedFinalBalance)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-[#86868B]">Printed</span>
                <span className="block text-[13px] font-semibold font-mono-tabular text-[#1D1D1F] mt-0.5">
                  {formatRiel(audit.layer4.printedFinalBalance)}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[10px] text-[#86868B]">Variance</span>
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
