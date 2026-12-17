import React, { useState } from 'react';
import type {
  AuditSummary,
  ExtractedReport,
  PrintedSummary,
  ReportRates,
} from '../types/report.ts';
import { formatRiel, parseRielAmount } from '../utils/numberParser.ts';

interface PrintedSummaryPanelProps {
  report: ExtractedReport;
  audit: AuditSummary;
  activeRates: ReportRates;
  onUpdatePrintedSummary: (patch: Partial<PrintedSummary>) => void;
  onUpdateGrandTotal: (
    key: keyof PrintedSummary['grandTotals'],
    value: number
  ) => void;
}

interface InlineAmountProps {
  value: number;
  isRed?: boolean;
  mismatch?: boolean;
  onCommit: (next: number) => void;
  label: string;
}

const InlineSummaryAmount: React.FC<InlineAmountProps> = ({
  value,
  isRed = false,
  mismatch = false,
  onCommit,
  label,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  if (editing) {
    return (
      <input
        type="text"
        inputMode="numeric"
        autoFocus
        aria-label={label}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          setEditing(false);
          onCommit(parseRielAmount(draft));
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            setEditing(false);
            onCommit(parseRielAmount(draft));
          } else if (e.key === 'Escape') {
            setEditing(false);
          }
        }}
        className="w-full max-w-[140px] min-h-[44px] px-2.5 py-1.5 text-right text-base font-mono-tabular border border-[#1D1D1F] rounded-lg bg-white text-[#1D1D1F] focus:outline-none"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setDraft(String(value));
        setEditing(true);
      }}
      title="Tap to edit printed summary figure"
      className={`min-h-[44px] inline-flex items-center justify-end px-2.5 py-1.5 rounded-lg text-[12px] font-mono-tabular font-semibold cursor-text transition-colors ${
        mismatch
          ? 'bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-100'
          : isRed
            ? 'text-red-700 hover:bg-[#F5F5F7]'
            : 'text-[#1D1D1F] hover:bg-[#F5F5F7]'
      }`}
    >
      {formatRiel(value)}
    </button>
  );
};

export const PrintedSummaryPanel: React.FC<PrintedSummaryPanelProps> = ({
  report,
  audit,
  activeRates,
  onUpdatePrintedSummary,
  onUpdateGrandTotal,
}) => {
  const { printedSummary, format } = report;

  return (
    <section className="bg-white border border-black/[0.07] rounded-xl sm:rounded-2xl overflow-hidden">
      <div className="px-2.5 py-2 sm:px-4 sm:py-3 border-b border-black/[0.06] flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[12px] sm:text-[13px] font-semibold text-[#1D1D1F]">
            Printed Summary Block
          </h2>
          <p className="text-[10px] sm:text-[11px] text-[#6E6E73] sm:mt-0.5">
            Tap any printed value to fix an OCR misread
          </p>
        </div>
      </div>

      {format === 'FORMAT_A' ? (
        <>
          {/* Mobile (< 640px): Compact 2-column summary blocks */}
          <div className="sm:hidden divide-y divide-black/[0.06]">
            {/* Grand Totals */}
            <div className="p-2.5 space-y-1.5">
              <div className="text-[11px] font-semibold text-[#6E6E73]">
                ប្រាក់សរុប (Printed Grand Totals)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#F5F5F7]/60 rounded-xl p-2 flex flex-col justify-between">
                  <span className="text-[10px] text-[#6E6E73] px-1">2D Sales</span>
                  <div className="text-right">
                    <InlineSummaryAmount
                      label="Printed 2D Sales Grand Total"
                      value={printedSummary.grandTotals.sales2d}
                      mismatch={!audit.layer2.columns[0].passed}
                      onCommit={(v) => onUpdateGrandTotal('sales2d', v)}
                    />
                  </div>
                </div>
                <div className="bg-[#F5F5F7]/60 rounded-xl p-2 flex flex-col justify-between">
                  <span className="text-[10px] text-[#6E6E73] px-1">3D Sales</span>
                  <div className="text-right">
                    <InlineSummaryAmount
                      label="Printed 3D Sales Grand Total"
                      value={printedSummary.grandTotals.sales3d}
                      mismatch={!audit.layer2.columns[1].passed}
                      onCommit={(v) => onUpdateGrandTotal('sales3d', v)}
                    />
                  </div>
                </div>
                <div className="bg-[#F5F5F7]/60 rounded-xl p-2 flex flex-col justify-between">
                  <span className="text-[10px] text-red-700 px-1">2D Win</span>
                  <div className="text-right">
                    <InlineSummaryAmount
                      label="Printed 2D Win Grand Total"
                      value={printedSummary.grandTotals.win2d}
                      isRed
                      mismatch={!audit.layer2.columns[2].passed}
                      onCommit={(v) => onUpdateGrandTotal('win2d', v)}
                    />
                  </div>
                </div>
                <div className="bg-[#F5F5F7]/60 rounded-xl p-2 flex flex-col justify-between">
                  <span className="text-[10px] text-red-700 px-1">3D Win</span>
                  <div className="text-right">
                    <InlineSummaryAmount
                      label="Printed 3D Win Grand Total"
                      value={printedSummary.grandTotals.win3d}
                      isRed
                      mismatch={!audit.layer2.columns[3].passed}
                      onCommit={(v) => onUpdateGrandTotal('win3d', v)}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Calculated Net & Payouts */}
            <div className="p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#6E6E73]">Calculated Net & Payouts</span>
                <span className="font-mono-tabular text-[#86868B]">
                  {activeRates.rate2dPercent.toFixed(0)}% / {activeRates.rate3dPercent.toFixed(0)}% · ×{activeRates.mult2dWin} / ×{activeRates.mult3dWin}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#F5F5F7]/60 rounded-xl p-2 flex flex-col justify-between">
                  <span className="text-[10px] text-[#6E6E73] px-1">Net 2D</span>
                  <div className="text-right">
                    <InlineSummaryAmount
                      label="Printed Net 2D Sales"
                      value={printedSummary.net2dSales}
                      mismatch={!audit.layer3.items[0].passed}
                      onCommit={(v) => onUpdatePrintedSummary({ net2dSales: v })}
                    />
                  </div>
                </div>
                <div className="bg-[#F5F5F7]/60 rounded-xl p-2 flex flex-col justify-between">
                  <span className="text-[10px] text-[#6E6E73] px-1">Net 3D</span>
                  <div className="text-right">
                    <InlineSummaryAmount
                      label="Printed Net 3D Sales"
                      value={printedSummary.net3dSales}
                      mismatch={!audit.layer3.items[1].passed}
                      onCommit={(v) => onUpdatePrintedSummary({ net3dSales: v })}
                    />
                  </div>
                </div>
                <div className="bg-[#F5F5F7]/60 rounded-xl p-2 flex flex-col justify-between">
                  <span className="text-[10px] text-red-700 px-1">2D Payout</span>
                  <div className="text-right">
                    <InlineSummaryAmount
                      label="Printed 2D Payout"
                      value={printedSummary.payout2d}
                      isRed
                      mismatch={!audit.layer3.items[2].passed}
                      onCommit={(v) => onUpdatePrintedSummary({ payout2d: Math.abs(v) })}
                    />
                  </div>
                </div>
                <div className="bg-[#F5F5F7]/60 rounded-xl p-2 flex flex-col justify-between">
                  <span className="text-[10px] text-red-700 px-1">3D Payout</span>
                  <div className="text-right">
                    <InlineSummaryAmount
                      label="Printed 3D Payout"
                      value={printedSummary.payout3d}
                      isRed
                      mismatch={!audit.layer3.items[3].passed}
                      onCommit={(v) => onUpdatePrintedSummary({ payout3d: Math.abs(v) })}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Adjustments & Balances */}
            <div className="divide-y divide-black/[0.05] text-[12px]">
              <div className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-[#1D1D1F]">នៅសល់ · Total Net Sales</div>
                  <div className="text-[10px] text-[#6E6E73]">Net 2D + Net 3D</div>
                </div>
                <InlineSummaryAmount
                  label="Printed Total Net Sales"
                  value={
                    printedSummary.totalNetSales ??
                    printedSummary.net2dSales + printedSummary.net3dSales
                  }
                  mismatch={audit.layer3.diffTotalNetSales !== 0}
                  onCommit={(v) => onUpdatePrintedSummary({ totalNetSales: v })}
                />
              </div>

              <div className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-red-700">Total Payout</div>
                  <div className="text-[10px] text-[#6E6E73]">2D Payout + 3D Payout</div>
                </div>
                <InlineSummaryAmount
                  label="Printed Total Payout"
                  value={
                    printedSummary.totalPayout ??
                    printedSummary.payout2d + printedSummary.payout3d
                  }
                  isRed
                  mismatch={audit.layer3.diffTotalPayout !== 0}
                  onCommit={(v) => onUpdatePrintedSummary({ totalPayout: Math.abs(v) })}
                />
              </div>

              <div className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-[#1D1D1F]">សមតុល្យសរុប</div>
                  <div className="text-[10px] text-[#6E6E73]">Gross Balance</div>
                </div>
                <InlineSummaryAmount
                  label="Printed Gross Balance"
                  value={printedSummary.grossBalance}
                  mismatch={audit.layer4.diffGrossBalance !== 0}
                  onCommit={(v) => onUpdatePrintedSummary({ grossBalance: v })}
                />
              </div>

              <div className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[#6E6E73]">លុយចាស់</div>
                  <div className="text-[10px] text-[#86868B]">Old Balance</div>
                </div>
                <InlineSummaryAmount
                  label="Old Balance"
                  value={printedSummary.oldBalance}
                  onCommit={(v) => onUpdatePrintedSummary({ oldBalance: v })}
                />
              </div>

              <div className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[#6E6E73]">លុយខុស</div>
                  <div className="text-[10px] text-[#86868B]">Error Adjustment</div>
                </div>
                <InlineSummaryAmount
                  label="Error Adjustment"
                  value={printedSummary.errorAdjustment}
                  onCommit={(v) => onUpdatePrintedSummary({ errorAdjustment: v })}
                />
              </div>

              <div className="px-2.5 py-2 flex items-center justify-between gap-2 bg-[#F5F5F7]">
                <div>
                  <div className="font-semibold text-[#1D1D1F]">នៅសល់ចុងក្រោយ</div>
                  <div className="text-[10px] text-[#6E6E73]">Final Net Balance</div>
                </div>
                <InlineSummaryAmount
                  label="Printed Final Balance"
                  value={printedSummary.finalBalance}
                  mismatch={audit.layer4.diffFinalBalance !== 0}
                  onCommit={(v) => onUpdatePrintedSummary({ finalBalance: v })}
                />
              </div>
            </div>
          </div>

          {/* Desktop (>= 640px): 5-column table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="bg-[#F5F5F7]/70 text-[#6E6E73] text-[10px] border-b border-black/[0.06]">
                  <th className="text-left font-medium px-3.5 py-2">Summary Row</th>
                  <th className="text-right font-medium px-2.5 py-2">2D Sales</th>
                  <th className="text-right font-medium px-2.5 py-2">3D Sales</th>
                  <th className="text-right font-medium px-2.5 py-2 text-red-700">2D Win</th>
                  <th className="text-right font-medium px-3.5 py-2 text-red-700">3D Win</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                <tr>
                  <td className="px-3.5 py-1.5 font-medium text-[#1D1D1F]">
                    ប្រាក់សរុប (Grand Totals)
                  </td>
                  <td className="px-2.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Printed 2D Sales Grand Total"
                      value={printedSummary.grandTotals.sales2d}
                      mismatch={!audit.layer2.columns[0].passed}
                      onCommit={(v) => onUpdateGrandTotal('sales2d', v)}
                    />
                  </td>
                  <td className="px-2.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Printed 3D Sales Grand Total"
                      value={printedSummary.grandTotals.sales3d}
                      mismatch={!audit.layer2.columns[1].passed}
                      onCommit={(v) => onUpdateGrandTotal('sales3d', v)}
                    />
                  </td>
                  <td className="px-2.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Printed 2D Win Grand Total"
                      value={printedSummary.grandTotals.win2d}
                      isRed
                      mismatch={!audit.layer2.columns[2].passed}
                      onCommit={(v) => onUpdateGrandTotal('win2d', v)}
                    />
                  </td>
                  <td className="px-3.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Printed 3D Win Grand Total"
                      value={printedSummary.grandTotals.win3d}
                      isRed
                      mismatch={!audit.layer2.columns[3].passed}
                      onCommit={(v) => onUpdateGrandTotal('win3d', v)}
                    />
                  </td>
                </tr>

                <tr className="bg-[#F5F5F7]/50 text-[#6E6E73]">
                  <td className="px-3.5 py-2 font-medium">Rates & Multipliers</td>
                  <td className="px-2.5 py-2 text-right font-mono-tabular">
                    {activeRates.rate2dPercent.toFixed(2)}%
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono-tabular">
                    {activeRates.rate3dPercent.toFixed(2)}%
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono-tabular text-red-700">
                    ×{activeRates.mult2dWin}
                  </td>
                  <td className="px-3.5 py-2 text-right font-mono-tabular text-red-700">
                    ×{activeRates.mult3dWin}
                  </td>
                </tr>

                <tr>
                  <td className="px-3.5 py-1.5 font-medium text-[#1D1D1F]">
                    Calculated Net & Payouts
                  </td>
                  <td className="px-2.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Printed Net 2D Sales"
                      value={printedSummary.net2dSales}
                      mismatch={!audit.layer3.items[0].passed}
                      onCommit={(v) => onUpdatePrintedSummary({ net2dSales: v })}
                    />
                  </td>
                  <td className="px-2.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Printed Net 3D Sales"
                      value={printedSummary.net3dSales}
                      mismatch={!audit.layer3.items[1].passed}
                      onCommit={(v) => onUpdatePrintedSummary({ net3dSales: v })}
                    />
                  </td>
                  <td className="px-2.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Printed 2D Payout"
                      value={printedSummary.payout2d}
                      isRed
                      mismatch={!audit.layer3.items[2].passed}
                      onCommit={(v) => onUpdatePrintedSummary({ payout2d: Math.abs(v) })}
                    />
                  </td>
                  <td className="px-3.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Printed 3D Payout"
                      value={printedSummary.payout3d}
                      isRed
                      mismatch={!audit.layer3.items[3].passed}
                      onCommit={(v) => onUpdatePrintedSummary({ payout3d: Math.abs(v) })}
                    />
                  </td>
                </tr>

                <tr>
                  <td className="px-3.5 py-1.5 font-medium text-[#1D1D1F]">
                    នៅសល់ (Net Sales / Payout)
                  </td>
                  <td colSpan={2} className="px-2.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Printed Total Net Sales"
                      value={
                        printedSummary.totalNetSales ??
                        printedSummary.net2dSales + printedSummary.net3dSales
                      }
                      mismatch={audit.layer3.diffTotalNetSales !== 0}
                      onCommit={(v) => onUpdatePrintedSummary({ totalNetSales: v })}
                    />
                  </td>
                  <td colSpan={2} className="px-3.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Printed Total Payout"
                      value={
                        printedSummary.totalPayout ??
                        printedSummary.payout2d + printedSummary.payout3d
                      }
                      isRed
                      mismatch={audit.layer3.diffTotalPayout !== 0}
                      onCommit={(v) => onUpdatePrintedSummary({ totalPayout: Math.abs(v) })}
                    />
                  </td>
                </tr>

                <tr>
                  <td className="px-3.5 py-1.5 font-medium text-[#1D1D1F]">
                    សមតុល្យសរុប (Gross Balance)
                  </td>
                  <td colSpan={4} className="px-3.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Printed Gross Balance"
                      value={printedSummary.grossBalance}
                      mismatch={audit.layer4.diffGrossBalance !== 0}
                      onCommit={(v) => onUpdatePrintedSummary({ grossBalance: v })}
                    />
                  </td>
                </tr>

                <tr>
                  <td className="px-3.5 py-1.5 text-[#6E6E73]">លុយចាស់ (Old Balance)</td>
                  <td colSpan={4} className="px-3.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Old Balance"
                      value={printedSummary.oldBalance}
                      onCommit={(v) => onUpdatePrintedSummary({ oldBalance: v })}
                    />
                  </td>
                </tr>

                <tr>
                  <td className="px-3.5 py-1.5 text-[#6E6E73]">លុយខុស (Error Adjustment)</td>
                  <td colSpan={4} className="px-3.5 py-1 text-right">
                    <InlineSummaryAmount
                      label="Error Adjustment"
                      value={printedSummary.errorAdjustment}
                      onCommit={(v) => onUpdatePrintedSummary({ errorAdjustment: v })}
                    />
                  </td>
                </tr>

                <tr className="bg-[#F5F5F7] text-[#1D1D1F] border-t border-black/[0.08]">
                  <td className="px-3.5 py-2 font-semibold">
                    នៅសល់ចុងក្រោយ (Final Net Balance)
                  </td>
                  <td colSpan={4} className="px-3.5 py-2 text-right">
                    <InlineSummaryAmount
                      label="Printed Final Balance"
                      value={printedSummary.finalBalance}
                      mismatch={audit.layer4.diffFinalBalance !== 0}
                      onCommit={(v) => onUpdatePrintedSummary({ finalBalance: v })}
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="divide-y divide-black/[0.05] text-[12px]">
          {/* 4-row Format B / Format C Summary Block */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 px-2.5 sm:px-4 py-1">
            <div className="text-left flex items-center gap-1 min-w-0">
              <span className="text-[#6E6E73] text-[11px] shrink-0">2លេខ:</span>
              <InlineSummaryAmount
                label="Printed Total 2D Sales"
                value={printedSummary.grandTotals.sales2d}
                mismatch={!audit.layer2.columns[0].passed}
                onCommit={(v) => onUpdateGrandTotal('sales2d', v)}
              />
            </div>
            <div className="text-center font-mono-tabular text-[11px] font-semibold text-[#6E6E73] px-1">
              {activeRates.rate2dPercent}%
            </div>
            <div className="text-right">
              <InlineSummaryAmount
                label="Printed Net 2D Sales"
                value={printedSummary.net2dSales}
                mismatch={!audit.layer3.items[0].passed}
                onCommit={(v) => onUpdatePrintedSummary({ net2dSales: v })}
              />
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 px-2.5 sm:px-4 py-1">
            <div className="text-left flex items-center gap-1 min-w-0">
              <span className="text-[#6E6E73] text-[11px] shrink-0">3លេខ:</span>
              <InlineSummaryAmount
                label="Printed Total 3D Sales"
                value={printedSummary.grandTotals.sales3d}
                mismatch={!audit.layer2.columns[1].passed}
                onCommit={(v) => onUpdateGrandTotal('sales3d', v)}
              />
            </div>
            <div className="text-center font-mono-tabular text-[11px] font-semibold text-[#6E6E73] px-1">
              {activeRates.rate3dPercent}%
            </div>
            <div className="text-right">
              <InlineSummaryAmount
                label="Printed Net 3D Sales"
                value={printedSummary.net3dSales}
                mismatch={!audit.layer3.items[1].passed}
                onCommit={(v) => onUpdatePrintedSummary({ net3dSales: v })}
              />
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 px-2.5 sm:px-4 py-1">
            <div className="text-left flex items-center gap-1 min-w-0">
              <span className="text-red-700 text-[11px] shrink-0">2D Win:</span>
              <InlineSummaryAmount
                label="Printed Total 2D Win"
                value={printedSummary.grandTotals.win2d}
                isRed
                mismatch={!audit.layer2.columns[2].passed}
                onCommit={(v) => onUpdateGrandTotal('win2d', v)}
              />
            </div>
            <div className="text-center font-mono-tabular text-[11px] font-semibold text-red-700 px-1">
              *{activeRates.mult2dWin}
            </div>
            <div className="text-right inline-flex items-center justify-end">
              <span className="text-red-700 font-mono-tabular">-</span>
              <InlineSummaryAmount
                label="Printed 2D Payout"
                value={printedSummary.payout2d}
                isRed
                mismatch={!audit.layer3.items[2].passed}
                onCommit={(v) => onUpdatePrintedSummary({ payout2d: Math.abs(v) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 px-2.5 sm:px-4 py-1">
            <div className="text-left flex items-center gap-1 min-w-0">
              <span className="text-red-700 text-[11px] shrink-0">3D Win:</span>
              <InlineSummaryAmount
                label="Printed Total 3D Win"
                value={printedSummary.grandTotals.win3d}
                isRed
                mismatch={!audit.layer2.columns[3].passed}
                onCommit={(v) => onUpdateGrandTotal('win3d', v)}
              />
            </div>
            <div className="text-center font-mono-tabular text-[11px] font-semibold text-red-700 px-1">
              *{activeRates.mult3dWin}
            </div>
            <div className="text-right inline-flex items-center justify-end">
              <span className="text-red-700 font-mono-tabular">-</span>
              <InlineSummaryAmount
                label="Printed 3D Payout"
                value={printedSummary.payout3d}
                isRed
                mismatch={!audit.layer3.items[3].passed}
                onCommit={(v) => onUpdatePrintedSummary({ payout3d: Math.abs(v) })}
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-2.5 sm:px-4 py-1.5 sm:py-2 bg-[#F5F5F7] text-[#1D1D1F] border-t border-black/[0.08]">
            <div>
              <span className="font-semibold block">Printed Final Net Balance</span>
              <span className="text-[10px] text-[#6E6E73]">នៅសល់ចុងក្រោយ</span>
            </div>
            <InlineSummaryAmount
              label="Printed Final Balance"
              value={printedSummary.finalBalance}
              mismatch={audit.layer4.diffFinalBalance !== 0}
              onCommit={(v) =>
                onUpdatePrintedSummary({ grossBalance: v, finalBalance: v })
              }
            />
          </div>
        </div>
      )}
    </section>
  );
};
