import type {
  AuditSummary,
  ColumnComparison,
  ExtractedReport,
  LineItemAudit,
  ReportFormat,
  ReportRates,
  RoundingMode,
  RowAuditResult,
  SessionAuditResult,
} from '../types/report.ts';

export function resolveEffectiveRounding(
  mode: RoundingMode,
  format: ReportFormat
): 'floor_100' | 'nearest_100' | 'exact' {
  if (mode === 'floor_100') return 'floor_100';
  if (mode === 'nearest_100') return 'nearest_100';
  if (mode === 'exact') return 'exact';
  // Auto (By Template):
  // - Chhnot VN (FORMAT_C): Floor 100៛ (Always Round Down, 01–99 dropped to 00)
  // - ThinhNam & Khmer Lottery (FORMAT_B): Nearest 100៛ (0–49 ↓ / 50–99 ↑)
  // - Multi-Page Agent Summary (FORMAT_A): Exact Riel
  if (format === 'FORMAT_C') return 'floor_100';
  if (format === 'FORMAT_B') return 'nearest_100';
  return 'exact';
}

export function roundFloor100(value: number): number {
  return Math.floor(value / 100) * 100;
}

export function roundNearest100(value: number): number {
  return Math.round(value / 100) * 100;
}

export function computeAudit(
  report: ExtractedReport,
  activeRates: ReportRates,
  roundingMode: RoundingMode = 'auto'
): AuditSummary {
  const { format, rows, sessionTotals, printedSummary } = report;
  const effectiveRounding = resolveEffectiveRounding(roundingMode, format);

  // ---------------------------------------------------------------------------
  // LAYER 1: Row-level (Format C) & Session-level (Format A) Audit
  // ---------------------------------------------------------------------------
  const rowResults: Record<string, RowAuditResult> = {};
  const sessionResults: SessionAuditResult[] = [];
  let layer1Applicable = false;
  let layer1Mode: 'ROW_TOTALS' | 'SESSION_TOTALS' | 'NONE' = 'NONE';
  let layer1TotalChecked = 0;
  let layer1MismatchCount = 0;

  if (format === 'FORMAT_C') {
    for (const row of rows) {
      if (row.printedRowTotal === null || row.printedRowTotal === undefined) {
        continue;
      }
      const computedTotal = row.sales2d + row.sales3d;
      const printedTotal = row.printedRowTotal;
      const diff = printedTotal - computedTotal;
      const passed = diff === 0;
      rowResults[row.id] = {
        rowId: row.id,
        computedTotal,
        printedTotal,
        diff,
        passed,
      };
      layer1TotalChecked++;
      if (!passed) {
        layer1MismatchCount++;
      }
    }
    if (layer1TotalChecked > 0) {
      layer1Applicable = true;
      layer1Mode = 'ROW_TOTALS';
    } else {
      layer1Applicable = false;
      layer1Mode = 'NONE';
    }
  } else if (format === 'FORMAT_A') {
    layer1Applicable = true;
    layer1Mode = 'SESSION_TOTALS';

    // Group rows by sessionOrGroup preserving order
    const grouped = new Map<
      string,
      {
        displayName: string;
        rowCount: number;
        sales2d: number;
        sales3d: number;
        win2d: number;
        win3d: number;
      }
    >();

    for (const row of rows) {
      const rawName = (row.sessionOrGroup || 'Unassigned').trim();
      const key = rawName.toLowerCase();
      const existing = grouped.get(key) || {
        displayName: rawName,
        rowCount: 0,
        sales2d: 0,
        sales3d: 0,
        win2d: 0,
        win3d: 0,
      };
      existing.rowCount += 1;
      existing.sales2d += row.sales2d;
      existing.sales3d += row.sales3d;
      existing.win2d += row.win2d;
      existing.win3d += row.win3d;
      grouped.set(key, existing);
    }

    const matchedKeys = new Set<string>();

    for (const st of sessionTotals) {
      const key = st.sessionName.trim().toLowerCase();
      matchedKeys.add(key);
      const grp = grouped.get(key);
      const computedSales2d = grp?.sales2d ?? 0;
      const computedSales3d = grp?.sales3d ?? 0;
      const computedWin2d = grp?.win2d ?? 0;
      const computedWin3d = grp?.win3d ?? 0;

      const diffSales2d = st.printedSales2d - computedSales2d;
      const diffSales3d = st.printedSales3d - computedSales3d;
      const diffWin2d = st.printedWin2d - computedWin2d;
      const diffWin3d = st.printedWin3d - computedWin3d;

      const passed =
        diffSales2d === 0 &&
        diffSales3d === 0 &&
        diffWin2d === 0 &&
        diffWin3d === 0;

      sessionResults.push({
        sessionId: st.id,
        sessionName: st.sessionName,
        rowCount: grp?.rowCount ?? 0,
        computedSales2d,
        computedSales3d,
        computedWin2d,
        computedWin3d,
        printedSales2d: st.printedSales2d,
        printedSales3d: st.printedSales3d,
        printedWin2d: st.printedWin2d,
        printedWin3d: st.printedWin3d,
        diffSales2d,
        diffSales3d,
        diffWin2d,
        diffWin3d,
        passed,
      });

      layer1TotalChecked++;
      if (!passed) {
        layer1MismatchCount++;
      }
    }

    // Any row group that had no matching printed session total
    for (const [key, grp] of grouped.entries()) {
      if (!matchedKeys.has(key)) {
        sessionResults.push({
          sessionId: `missing-${key}`,
          sessionName: grp.displayName,
          rowCount: grp.rowCount,
          computedSales2d: grp.sales2d,
          computedSales3d: grp.sales3d,
          computedWin2d: grp.win2d,
          computedWin3d: grp.win3d,
          printedSales2d: 0,
          printedSales3d: 0,
          printedWin2d: 0,
          printedWin3d: 0,
          diffSales2d: -grp.sales2d,
          diffSales3d: -grp.sales3d,
          diffWin2d: -grp.win2d,
          diffWin3d: -grp.win3d,
          passed: false,
        });
        layer1TotalChecked++;
        layer1MismatchCount++;
      }
    }
  }

  const layer1Passed = !layer1Applicable || layer1MismatchCount === 0;

  // ---------------------------------------------------------------------------
  // LAYER 2: Column Grand Totals
  // ---------------------------------------------------------------------------
  const computedTotals = rows.reduce(
    (acc, r) => {
      acc.sales2d += r.sales2d;
      acc.sales3d += r.sales3d;
      acc.win2d += r.win2d;
      acc.win3d += r.win3d;
      return acc;
    },
    { sales2d: 0, sales3d: 0, win2d: 0, win3d: 0 }
  );

  const columns: ColumnComparison[] = [
    {
      key: 'sales2d',
      label: '2D Sales (2លេខ)',
      computed: computedTotals.sales2d,
      printed: printedSummary.grandTotals.sales2d,
      diff: printedSummary.grandTotals.sales2d - computedTotals.sales2d,
      passed: printedSummary.grandTotals.sales2d === computedTotals.sales2d,
    },
    {
      key: 'sales3d',
      label: '3D Sales (3លេខ)',
      computed: computedTotals.sales3d,
      printed: printedSummary.grandTotals.sales3d,
      diff: printedSummary.grandTotals.sales3d - computedTotals.sales3d,
      passed: printedSummary.grandTotals.sales3d === computedTotals.sales3d,
    },
    {
      key: 'win2d',
      label: '2D Win (លុយត្រូវ 2D)',
      computed: computedTotals.win2d,
      printed: printedSummary.grandTotals.win2d,
      diff: printedSummary.grandTotals.win2d - computedTotals.win2d,
      passed: printedSummary.grandTotals.win2d === computedTotals.win2d,
    },
    {
      key: 'win3d',
      label: '3D Win (លុយត្រូវ 3D)',
      computed: computedTotals.win3d,
      printed: printedSummary.grandTotals.win3d,
      diff: printedSummary.grandTotals.win3d - computedTotals.win3d,
      passed: printedSummary.grandTotals.win3d === computedTotals.win3d,
    },
  ];

  const layer2Passed = columns.every((c) => c.passed);

  // ---------------------------------------------------------------------------
  // LAYER 3: Commission & Payout Math (with format-specific Floor-100៛ / Nearest-100៛ support)
  // ---------------------------------------------------------------------------
  const applyRounding = (exactVal: number): number => {
    if (effectiveRounding === 'floor_100') return roundFloor100(exactVal);
    if (effectiveRounding === 'nearest_100') return roundNearest100(exactVal);
    return exactVal;
  };

  const exactNet2dFromPrinted = Math.round(
    printedSummary.grandTotals.sales2d * (activeRates.rate2dPercent / 100)
  );
  const exactNet3dFromPrinted = Math.round(
    printedSummary.grandTotals.sales3d * (activeRates.rate3dPercent / 100)
  );
  const exactPayout2dFromPrinted = Math.round(
    printedSummary.grandTotals.win2d * activeRates.mult2dWin
  );
  const exactPayout3dFromPrinted = Math.round(
    printedSummary.grandTotals.win3d * activeRates.mult3dWin
  );

  const expectedNet2dFromPrinted = applyRounding(exactNet2dFromPrinted);
  const expectedNet3dFromPrinted = applyRounding(exactNet3dFromPrinted);
  const expectedPayout2dFromPrinted = applyRounding(exactPayout2dFromPrinted);
  const expectedPayout3dFromPrinted = applyRounding(exactPayout3dFromPrinted);

  const exactNet2dFromComputed = Math.round(
    computedTotals.sales2d * (activeRates.rate2dPercent / 100)
  );
  const exactNet3dFromComputed = Math.round(
    computedTotals.sales3d * (activeRates.rate3dPercent / 100)
  );
  const exactPayout2dFromComputed = Math.round(
    computedTotals.win2d * activeRates.mult2dWin
  );
  const exactPayout3dFromComputed = Math.round(
    computedTotals.win3d * activeRates.mult3dWin
  );

  const expectedNet2dFromComputed = applyRounding(exactNet2dFromComputed);
  const expectedNet3dFromComputed = applyRounding(exactNet3dFromComputed);
  const expectedPayout2dFromComputed = applyRounding(exactPayout2dFromComputed);
  const expectedPayout3dFromComputed = applyRounding(exactPayout3dFromComputed);

  const items: LineItemAudit[] = [
    {
      key: 'net2dSales',
      label: 'Net 2D Sales',
      baseAmount: printedSummary.grandTotals.sales2d,
      rateLabel: `${activeRates.rate2dPercent}%`,
      exactFromPrintedBase: exactNet2dFromPrinted,
      expectedFromPrintedBase: expectedNet2dFromPrinted,
      exactFromComputedBase: exactNet2dFromComputed,
      expectedFromComputedBase: expectedNet2dFromComputed,
      wasRounded:
        effectiveRounding !== 'exact' &&
        expectedNet2dFromPrinted !== exactNet2dFromPrinted,
      printedResult: printedSummary.net2dSales,
      diffPrintedMath: printedSummary.net2dSales - expectedNet2dFromPrinted,
      diffEndToEnd: printedSummary.net2dSales - expectedNet2dFromComputed,
      passed: printedSummary.net2dSales === expectedNet2dFromPrinted,
    },
    {
      key: 'net3dSales',
      label: 'Net 3D Sales',
      baseAmount: printedSummary.grandTotals.sales3d,
      rateLabel: `${activeRates.rate3dPercent}%`,
      exactFromPrintedBase: exactNet3dFromPrinted,
      expectedFromPrintedBase: expectedNet3dFromPrinted,
      exactFromComputedBase: exactNet3dFromComputed,
      expectedFromComputedBase: expectedNet3dFromComputed,
      wasRounded:
        effectiveRounding !== 'exact' &&
        expectedNet3dFromPrinted !== exactNet3dFromPrinted,
      printedResult: printedSummary.net3dSales,
      diffPrintedMath: printedSummary.net3dSales - expectedNet3dFromPrinted,
      diffEndToEnd: printedSummary.net3dSales - expectedNet3dFromComputed,
      passed: printedSummary.net3dSales === expectedNet3dFromPrinted,
    },
    {
      key: 'payout2d',
      label: '2D Win Payout',
      baseAmount: printedSummary.grandTotals.win2d,
      rateLabel: `×${activeRates.mult2dWin}`,
      exactFromPrintedBase: exactPayout2dFromPrinted,
      expectedFromPrintedBase: expectedPayout2dFromPrinted,
      exactFromComputedBase: exactPayout2dFromComputed,
      expectedFromComputedBase: expectedPayout2dFromComputed,
      wasRounded:
        effectiveRounding !== 'exact' &&
        expectedPayout2dFromPrinted !== exactPayout2dFromPrinted,
      printedResult: printedSummary.payout2d,
      diffPrintedMath: printedSummary.payout2d - expectedPayout2dFromPrinted,
      diffEndToEnd: printedSummary.payout2d - expectedPayout2dFromComputed,
      passed: printedSummary.payout2d === expectedPayout2dFromPrinted,
    },
    {
      key: 'payout3d',
      label: '3D Win Payout',
      baseAmount: printedSummary.grandTotals.win3d,
      rateLabel: `×${activeRates.mult3dWin}`,
      exactFromPrintedBase: exactPayout3dFromPrinted,
      expectedFromPrintedBase: expectedPayout3dFromPrinted,
      exactFromComputedBase: exactPayout3dFromComputed,
      expectedFromComputedBase: expectedPayout3dFromComputed,
      wasRounded:
        effectiveRounding !== 'exact' &&
        expectedPayout3dFromPrinted !== exactPayout3dFromPrinted,
      printedResult: printedSummary.payout3d,
      diffPrintedMath: printedSummary.payout3d - expectedPayout3dFromPrinted,
      diffEndToEnd: printedSummary.payout3d - expectedPayout3dFromComputed,
      passed: printedSummary.payout3d === expectedPayout3dFromPrinted,
    },
  ];

  const computedTotalNetSales = expectedNet2dFromComputed + expectedNet3dFromComputed;
  const printedTotalNetSales =
    printedSummary.totalNetSales ?? printedSummary.net2dSales + printedSummary.net3dSales;
  const diffTotalNetSales =
    printedTotalNetSales - (printedSummary.net2dSales + printedSummary.net3dSales);

  const computedTotalPayout = expectedPayout2dFromComputed + expectedPayout3dFromComputed;
  const printedTotalPayout =
    printedSummary.totalPayout ?? printedSummary.payout2d + printedSummary.payout3d;
  const diffTotalPayout =
    printedTotalPayout - (printedSummary.payout2d + printedSummary.payout3d);

  const layer3Passed =
    items.every((i) => i.passed) &&
    diffTotalNetSales === 0 &&
    diffTotalPayout === 0;

  // ---------------------------------------------------------------------------
  // LAYER 4: Final Net Balance
  // ---------------------------------------------------------------------------
  const computedGrossBalance = computedTotalNetSales - computedTotalPayout;
  const expectedGrossFromPrinted = printedTotalNetSales - printedTotalPayout;
  const printedGrossBalance = printedSummary.grossBalance;
  const diffGrossBalance = printedGrossBalance - computedGrossBalance;

  const oldBalance = format === 'FORMAT_A' ? printedSummary.oldBalance : 0;
  const errorAdjustment = format === 'FORMAT_A' ? printedSummary.errorAdjustment : 0;

  const computedFinalBalance = computedGrossBalance + oldBalance + errorAdjustment;
  const expectedFinalFromPrinted = printedGrossBalance + oldBalance + errorAdjustment;
  const printedFinalBalance = printedSummary.finalBalance;
  const diffFinalBalance = printedFinalBalance - computedFinalBalance;

  const layer4Passed =
    diffFinalBalance === 0 &&
    diffGrossBalance === 0 &&
    printedGrossBalance === expectedGrossFromPrinted &&
    printedFinalBalance === expectedFinalFromPrinted;

  const allVerified = layer1Passed && layer2Passed && layer3Passed && layer4Passed;

  // Determine the clearest Riel discrepancy figure for the top banner
  let headlineDiffRiel = diffFinalBalance;
  if (!allVerified && headlineDiffRiel === 0) {
    // Find largest non-zero discrepancy in layers 2, 3, or 1
    const colDiff = columns.find((c) => c.diff !== 0)?.diff;
    const itemDiff = items.find((i) => i.diffPrintedMath !== 0)?.diffPrintedMath;
    const rowDiff = Object.values(rowResults).find((r) => r.diff !== 0)?.diff;
    const sessionDiff = sessionResults.find((s) => !s.passed);
    headlineDiffRiel =
      colDiff ??
      itemDiff ??
      rowDiff ??
      (sessionDiff
        ? sessionDiff.diffSales2d ||
          sessionDiff.diffSales3d ||
          sessionDiff.diffWin2d ||
          sessionDiff.diffWin3d
        : 0);
  }

  return {
    allVerified,
    headlineDiffRiel,
    effectiveRounding,
    layer1: {
      applicable: layer1Applicable,
      mode: layer1Mode,
      passed: layer1Passed,
      totalChecked: layer1TotalChecked,
      mismatchCount: layer1MismatchCount,
      rowResults,
      sessionResults,
    },
    layer2: {
      passed: layer2Passed,
      columns,
      computedTotals,
    },
    layer3: {
      passed: layer3Passed,
      items,
      computedTotalNetSales,
      printedTotalNetSales,
      diffTotalNetSales,
      computedTotalPayout,
      printedTotalPayout,
      diffTotalPayout,
    },
    layer4: {
      passed: layer4Passed,
      computedGrossBalance,
      expectedGrossFromPrinted,
      printedGrossBalance,
      diffGrossBalance,
      computedFinalBalance,
      expectedFinalFromPrinted,
      printedFinalBalance,
      diffFinalBalance,
      oldBalance,
      errorAdjustment,
    },
  };
}
