export type ReportFormat = 'FORMAT_A' | 'FORMAT_B' | 'FORMAT_C';

export type RoundingMode = 'auto' | 'floor_100' | 'nearest_100' | 'exact';

export interface ReportRow {
  id: string;
  rowNumber: string;
  subNumber?: string;
  code: string;
  sessionOrGroup: string;
  timeSlot?: string;
  sales2d: number;
  sales3d: number;
  win2d: number;
  win3d: number;
  printedRowTotal?: number | null;
  edited?: boolean;
}

export interface SessionTotal {
  id: string;
  sessionName: string;
  printedSales2d: number;
  printedSales3d: number;
  printedWin2d: number;
  printedWin3d: number;
}

export interface ReportRates {
  rate2dPercent: number;
  rate3dPercent: number;
  mult2dWin: number;
  mult3dWin: number;
}

export interface PrintedSummary {
  grandTotals: {
    sales2d: number;
    sales3d: number;
    win2d: number;
    win3d: number;
  };
  net2dSales: number;
  net3dSales: number;
  payout2d: number;
  payout3d: number;
  totalNetSales?: number;
  totalPayout?: number;
  grossBalance: number;
  oldBalance: number;
  errorAdjustment: number;
  finalBalance: number;
}

export interface ExtractedReport {
  format: ReportFormat;
  formatLabel: string;
  reportTitle: string;
  agentOrHeader?: string;
  reportDate?: string;
  pageCount: number;
  rows: ReportRow[];
  sessionTotals: SessionTotal[];
  extractedRates: ReportRates;
  printedSummary: PrintedSummary;
  extractionNotes?: string[];
}

export interface RowAuditResult {
  rowId: string;
  computedTotal: number;
  printedTotal: number;
  diff: number;
  passed: boolean;
}

export interface SessionAuditResult {
  sessionId: string;
  sessionName: string;
  rowCount: number;
  computedSales2d: number;
  computedSales3d: number;
  computedWin2d: number;
  computedWin3d: number;
  printedSales2d: number;
  printedSales3d: number;
  printedWin2d: number;
  printedWin3d: number;
  diffSales2d: number;
  diffSales3d: number;
  diffWin2d: number;
  diffWin3d: number;
  passed: boolean;
}

export interface ColumnComparison {
  key: 'sales2d' | 'sales3d' | 'win2d' | 'win3d';
  label: string;
  computed: number;
  printed: number;
  diff: number;
  passed: boolean;
}

export interface LineItemAudit {
  key: 'net2dSales' | 'net3dSales' | 'payout2d' | 'payout3d';
  label: string;
  baseAmount: number;
  rateLabel: string;
  exactFromPrintedBase: number;
  expectedFromPrintedBase: number;
  exactFromComputedBase: number;
  expectedFromComputedBase: number;
  wasRounded: boolean;
  printedResult: number;
  diffPrintedMath: number;
  diffEndToEnd: number;
  passed: boolean;
}

export interface AuditSummary {
  allVerified: boolean;
  headlineDiffRiel: number;
  effectiveRounding: 'floor_100' | 'nearest_100' | 'exact';
  layer1: {
    applicable: boolean;
    mode: 'ROW_TOTALS' | 'SESSION_TOTALS' | 'NONE';
    passed: boolean;
    totalChecked: number;
    mismatchCount: number;
    rowResults: Record<string, RowAuditResult>;
    sessionResults: SessionAuditResult[];
  };
  layer2: {
    passed: boolean;
    columns: ColumnComparison[];
    computedTotals: {
      sales2d: number;
      sales3d: number;
      win2d: number;
      win3d: number;
    };
  };
  layer3: {
    passed: boolean;
    items: LineItemAudit[];
    computedTotalNetSales: number;
    printedTotalNetSales: number;
    diffTotalNetSales: number;
    computedTotalPayout: number;
    printedTotalPayout: number;
    diffTotalPayout: number;
  };
  layer4: {
    passed: boolean;
    computedGrossBalance: number;
    expectedGrossFromPrinted: number;
    printedGrossBalance: number;
    diffGrossBalance: number;
    computedFinalBalance: number;
    expectedFinalFromPrinted: number;
    printedFinalBalance: number;
    diffFinalBalance: number;
    oldBalance: number;
    errorAdjustment: number;
  };
}

export interface SavedReportEntry {
  id: string;
  savedAt: string;
  updatedAt: string;
  source: 'scan' | 'sample';
  report: ExtractedReport;
  activeRates: ReportRates;
  roundingMode: RoundingMode;
  allVerified: boolean;
  headlineDiffRiel: number;
  printedFinalBalance: number;
  computedFinalBalance: number;
  rowCount: number;
}
