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
  onDark?: boolean;
  onCommit: (next: number) => void;
  label: string;
}

const InlineSummaryAmount: React.FC<InlineAmountProps> = ({
  value,
  isRed = false,
  mismatch = false,
  onDark = false,
  onCommit,
  label,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  if (editing) {
    return (
      <input
        type="text"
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
        className="w-32 px-2 py-1 text-right text-xs font-mono-tabular border border-slate-900 rounded bg-white text-slate-900 focus:outline-none"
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
      title="Click to correct extracted printed summary figure"
      className={`px-2 py-1 rounded text-xs font-mono-tabular font-semibold cursor-text transition-colors ${
        onDark
          ? mismatch
            ? 'bg-red-600 text-white ring-1 ring-red-400 hover:bg-red-500'
            : 'text-white hover:bg-slate-800'
          : mismatch
            ? 'bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-100'
            : isRed
              ? 'text-red-700 hover:bg-slate-100'
              : 'text-slate-900 hover:bg-slate-100'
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
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Printed Bottom Summary Block (Editable)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Mirrors the bottom settlement table on the screenshot — click any printed value to fix an OCR misread
          </p>
        </div>
      </div>

      {format === 'FORMAT_A' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <th className="text-left font-medium px-4 py-2.5">Summary Row</th>
                <th className="text-right font-medium px-3 py-2.5">2D Sales</th>
                <th className="text-right font-medium px-3 py-2.5">3D Sales</th>
                <th className="text-right font-medium px-3 py-2.5 text-red-700">2D Win</th>
                <th className="text-right font-medium px-4 py-2.5 text-red-700">3D Win</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-800">
                  ប្រាក់សរុប (Printed Grand Totals)
                </td>
                <td className="px-3 py-2 text-right">
                  <InlineSummaryAmount
                    label="Printed 2D Sales Grand Total"
                    value={printedSummary.grandTotals.sales2d}
                    mismatch={!audit.layer2.columns[0].passed}
                    onCommit={(v) => onUpdateGrandTotal('sales2d', v)}
                  />
                </td>
                <td className="px-3 py-2 text-right">
                  <InlineSummaryAmount
                    label="Printed 3D Sales Grand Total"
                    value={printedSummary.grandTotals.sales3d}
                    mismatch={!audit.layer2.columns[1].passed}
                    onCommit={(v) => onUpdateGrandTotal('sales3d', v)}
                  />
                </td>
                <td className="px-3 py-2 text-right">
                  <InlineSummaryAmount
                    label="Printed 2D Win Grand Total"
                    value={printedSummary.grandTotals.win2d}
                    isRed
                    mismatch={!audit.layer2.columns[2].passed}
                    onCommit={(v) => onUpdateGrandTotal('win2d', v)}
                  />
                </td>
                <td className="px-4 py-2 text-right">
                  <InlineSummaryAmount
                    label="Printed 3D Win Grand Total"
                    value={printedSummary.grandTotals.win3d}
                    isRed
                    mismatch={!audit.layer2.columns[3].passed}
                    onCommit={(v) => onUpdateGrandTotal('win3d', v)}
                  />
                </td>
              </tr>

              <tr className="bg-slate-50/60 text-slate-600">
                <td className="px-4 py-2 font-medium">Rates & Multipliers</td>
                <td className="px-3 py-2 text-right font-mono-tabular">
                  {activeRates.rate2dPercent.toFixed(2)}%
                </td>
                <td className="px-3 py-2 text-right font-mono-tabular">
                  {activeRates.rate3dPercent.toFixed(2)}%
                </td>
                <td className="px-3 py-2 text-right font-mono-tabular text-red-700">
                  ×{activeRates.mult2dWin}
                </td>
                <td className="px-4 py-2 text-right font-mono-tabular text-red-700">
                  ×{activeRates.mult3dWin}
                </td>
              </tr>

              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-800">
                  Calculated Net & Payouts
                </td>
                <td className="px-3 py-2 text-right">
                  <InlineSummaryAmount
                    label="Printed Net 2D Sales"
                    value={printedSummary.net2dSales}
                    mismatch={!audit.layer3.items[0].passed}
                    onCommit={(v) => onUpdatePrintedSummary({ net2dSales: v })}
                  />
                </td>
                <td className="px-3 py-2 text-right">
                  <InlineSummaryAmount
                    label="Printed Net 3D Sales"
                    value={printedSummary.net3dSales}
                    mismatch={!audit.layer3.items[1].passed}
                    onCommit={(v) => onUpdatePrintedSummary({ net3dSales: v })}
                  />
                </td>
                <td className="px-3 py-2 text-right">
                  <InlineSummaryAmount
                    label="Printed 2D Payout"
                    value={printedSummary.payout2d}
                    isRed
                    mismatch={!audit.layer3.items[2].passed}
                    onCommit={(v) => onUpdatePrintedSummary({ payout2d: Math.abs(v) })}
                  />
                </td>
                <td className="px-4 py-2 text-right">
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
                <td className="px-4 py-2.5 font-semibold text-slate-800">
                  នៅសល់ (Net Sales / Total Payout)
                </td>
                <td colSpan={2} className="px-3 py-2 text-right">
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
                <td colSpan={2} className="px-4 py-2 text-right">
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
                <td className="px-4 py-2.5 font-semibold text-slate-800">
                  សមតុល្យសរុប (Gross Balance)
                </td>
                <td colSpan={4} className="px-4 py-2 text-right">
                  <InlineSummaryAmount
                    label="Printed Gross Balance"
                    value={printedSummary.grossBalance}
                    mismatch={audit.layer4.diffGrossBalance !== 0}
                    onCommit={(v) => onUpdatePrintedSummary({ grossBalance: v })}
                  />
                </td>
              </tr>

              <tr>
                <td className="px-4 py-2.5 text-slate-700">លុយចាស់ (Old Balance)</td>
                <td colSpan={4} className="px-4 py-2 text-right">
                  <InlineSummaryAmount
                    label="Old Balance"
                    value={printedSummary.oldBalance}
                    onCommit={(v) => onUpdatePrintedSummary({ oldBalance: v })}
                  />
                </td>
              </tr>

              <tr>
                <td className="px-4 py-2.5 text-slate-700">លុយខុស (Error Adjustment)</td>
                <td colSpan={4} className="px-4 py-2 text-right">
                  <InlineSummaryAmount
                    label="Error Adjustment"
                    value={printedSummary.errorAdjustment}
                    onCommit={(v) => onUpdatePrintedSummary({ errorAdjustment: v })}
                  />
                </td>
              </tr>

              <tr className="bg-slate-900 text-white">
                <td className="px-4 py-3 font-semibold">
                  នៅសល់ចុងក្រោយ (Final Net Balance)
                </td>
                <td colSpan={4} className="px-4 py-3 text-right">
                  <InlineSummaryAmount
                    label="Printed Final Balance"
                    value={printedSummary.finalBalance}
                    onDark
                    mismatch={audit.layer4.diffFinalBalance !== 0}
                    onCommit={(v) => onUpdatePrintedSummary({ finalBalance: v })}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 text-xs">
          {/* 4-row Format B / Format C Summary Block */}
          <div className="grid grid-cols-3 items-center px-5 py-2.5">
            <div className="text-left">
              <span className="text-slate-500 mr-2">2លេខ:</span>
              <InlineSummaryAmount
                label="Printed Total 2D Sales"
                value={printedSummary.grandTotals.sales2d}
                mismatch={!audit.layer2.columns[0].passed}
                onCommit={(v) => onUpdateGrandTotal('sales2d', v)}
              />
            </div>
            <div className="text-center font-mono-tabular font-semibold text-slate-700">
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

          <div className="grid grid-cols-3 items-center px-5 py-2.5">
            <div className="text-left">
              <span className="text-slate-500 mr-2">3លេខ:</span>
              <InlineSummaryAmount
                label="Printed Total 3D Sales"
                value={printedSummary.grandTotals.sales3d}
                mismatch={!audit.layer2.columns[1].passed}
                onCommit={(v) => onUpdateGrandTotal('sales3d', v)}
              />
            </div>
            <div className="text-center font-mono-tabular font-semibold text-slate-700">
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

          <div className="grid grid-cols-3 items-center px-5 py-2.5">
            <div className="text-left">
              <span className="text-red-700 mr-2">2D Win:</span>
              <InlineSummaryAmount
                label="Printed Total 2D Win"
                value={printedSummary.grandTotals.win2d}
                isRed
                mismatch={!audit.layer2.columns[2].passed}
                onCommit={(v) => onUpdateGrandTotal('win2d', v)}
              />
            </div>
            <div className="text-center font-mono-tabular font-semibold text-red-700">
              *{activeRates.mult2dWin}
            </div>
            <div className="text-right">
              <span className="text-red-700 font-mono-tabular mr-1">-</span>
              <InlineSummaryAmount
                label="Printed 2D Payout"
                value={printedSummary.payout2d}
                isRed
                mismatch={!audit.layer3.items[2].passed}
                onCommit={(v) => onUpdatePrintedSummary({ payout2d: Math.abs(v) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 items-center px-5 py-2.5">
            <div className="text-left">
              <span className="text-red-700 mr-2">3D Win:</span>
              <InlineSummaryAmount
                label="Printed Total 3D Win"
                value={printedSummary.grandTotals.win3d}
                isRed
                mismatch={!audit.layer2.columns[3].passed}
                onCommit={(v) => onUpdateGrandTotal('win3d', v)}
              />
            </div>
            <div className="text-center font-mono-tabular font-semibold text-red-700">
              *{activeRates.mult3dWin}
            </div>
            <div className="text-right">
              <span className="text-red-700 font-mono-tabular mr-1">-</span>
              <InlineSummaryAmount
                label="Printed 3D Payout"
                value={printedSummary.payout3d}
                isRed
                mismatch={!audit.layer3.items[3].passed}
                onCommit={(v) => onUpdatePrintedSummary({ payout3d: Math.abs(v) })}
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-5 py-3.5 bg-slate-900 text-white">
            <span className="font-semibold">
              Printed Final Net Balance Box
            </span>
            <InlineSummaryAmount
              label="Printed Final Balance"
              value={printedSummary.finalBalance}
              onDark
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
