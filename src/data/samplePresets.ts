import type { ExtractedReport } from '../types/report.ts';

export const SAMPLE_FORMAT_A: ExtractedReport = {
  format: 'FORMAT_A',
  formatLabel: 'Format A · Agent Multi-Page Summary (របាយការណ៍សង្ខេបប្រចាំថ្ងៃតាមភ្នាក់ងារ)',
  reportTitle: 'របាយការណ៍សង្ខេបប្រចាំថ្ងៃតាមភ្នាក់ងារ',
  agentOrHeader: 'Agent #A-104 (ភ្នំពេញ)',
  reportDate: '16/12/2026',
  pageCount: 2,
  rows: [
    // VN - ម៉ោង 10:30
    { id: 'fa-1', rowNumber: '1', subNumber: '01', code: 'TK-1030-001', sessionOrGroup: 'VN - ម៉ោង 10:30', sales2d: 185000, sales3d: 45000, win2d: 1200, win3d: 0 },
    { id: 'fa-2', rowNumber: '2', subNumber: '02', code: 'TK-1030-002', sessionOrGroup: 'VN - ម៉ោង 10:30', sales2d: 320000, sales3d: 90000, win2d: 0, win3d: 500 },
    { id: 'fa-3', rowNumber: '3', subNumber: '03', code: 'TK-1030-003', sessionOrGroup: 'VN - ម៉ោង 10:30', sales2d: 145000, sales3d: 35000, win2d: 2500, win3d: 0 },
    // VN - ម៉ោង 1:30
    { id: 'fa-4', rowNumber: '4', subNumber: '01', code: 'TK-0130-001', sessionOrGroup: 'VN - ម៉ោង 1:30', sales2d: 410000, sales3d: 120000, win2d: 3000, win3d: 0 },
    { id: 'fa-5', rowNumber: '5', subNumber: '02', code: 'TK-0130-002', sessionOrGroup: 'VN - ម៉ោង 1:30', sales2d: 275000, sales3d: 85000, win2d: 0, win3d: 1000 },
    { id: 'fa-6', rowNumber: '6', subNumber: '03', code: 'TK-0130-003', sessionOrGroup: 'VN - ម៉ោង 1:30', sales2d: 195000, sales3d: 60000, win2d: 1500, win3d: 0 },
    // VN - ម៉ោង 4:30
    { id: 'fa-7', rowNumber: '7', subNumber: '01', code: 'TK-0430-001', sessionOrGroup: 'VN - ម៉ោង 4:30', sales2d: 560000, sales3d: 180000, win2d: 6000, win3d: 0 },
    { id: 'fa-8', rowNumber: '8', subNumber: '02', code: 'TK-0430-002', sessionOrGroup: 'VN - ម៉ោង 4:30', sales2d: 490000, sales3d: 140000, win2d: 0, win3d: 1200 },
    { id: 'fa-9', rowNumber: '9', subNumber: '03', code: 'TK-0430-003', sessionOrGroup: 'VN - ម៉ោង 4:30', sales2d: 310000, sales3d: 95000, win2d: 2000, win3d: 0 },
    // VN - ម៉ោង 5:30
    { id: 'fa-10', rowNumber: '10', subNumber: '01', code: 'TK-0530-001', sessionOrGroup: 'VN - ម៉ោង 5:30', sales2d: 380000, sales3d: 110000, win2d: 1800, win3d: 0 },
    { id: 'fa-11', rowNumber: '11', subNumber: '02', code: 'TK-0530-002', sessionOrGroup: 'VN - ម៉ោង 5:30', sales2d: 260000, sales3d: 75000, win2d: 0, win3d: 0 },
    // VN - ម៉ោង 6:30
    { id: 'fa-12', rowNumber: '12', subNumber: '01', code: 'TK-0630-001', sessionOrGroup: 'VN - ម៉ោង 6:30', sales2d: 620000, sales3d: 210000, win2d: 4500, win3d: 1500 },
    { id: 'fa-13', rowNumber: '13', subNumber: '02', code: 'TK-0630-002', sessionOrGroup: 'VN - ម៉ោង 6:30', sales2d: 450000, sales3d: 155000, win2d: 2500, win3d: 0 },
  ],
  sessionTotals: [
    { id: 's-1', sessionName: 'VN - ម៉ោង 10:30', printedSales2d: 650000, printedSales3d: 170000, printedWin2d: 3700, printedWin3d: 500 },
    { id: 's-2', sessionName: 'VN - ម៉ោង 1:30', printedSales2d: 880000, printedSales3d: 265000, printedWin2d: 4500, printedWin3d: 1000 },
    { id: 's-3', sessionName: 'VN - ម៉ោង 4:30', printedSales2d: 1360000, printedSales3d: 415000, printedWin2d: 8000, printedWin3d: 1200 },
    { id: 's-4', sessionName: 'VN - ម៉ោង 5:30', printedSales2d: 640000, printedSales3d: 185000, printedWin2d: 1800, printedWin3d: 0 },
    { id: 's-5', sessionName: 'VN - ម៉ោង 6:30', printedSales2d: 1070000, printedSales3d: 365000, printedWin2d: 7000, printedWin3d: 1500 },
  ],
  extractedRates: {
    rate2dPercent: 90,
    rate3dPercent: 88,
    mult2dWin: 90,
    mult3dWin: 800,
  },
  printedSummary: {
    grandTotals: {
      sales2d: 4600000,
      sales3d: 1400000,
      win2d: 25000,
      win3d: 4200,
    },
    // 4,600,000 * 90% = 4,140,000; 1,400,000 * 88% = 1,232,000
    // 25,000 * 90 = 2,250,000; 4,200 * 800 = 3,360,000
    net2dSales: 4140000,
    net3dSales: 1232000,
    payout2d: 2250000,
    payout3d: 3360000,
    totalNetSales: 5372000,
    totalPayout: 5610000,
    grossBalance: -238000,
    oldBalance: 1250000,
    errorAdjustment: -12000,
    finalBalance: 1000000,
  },
  extractionNotes: [
    'Merged 5 draw sessions across 2 uploaded report pages.',
    'Verified Riel columns (រៀល) and excluded secondary USD reference columns.',
  ],
};

export const SAMPLE_FORMAT_B: ExtractedReport = {
  format: 'FORMAT_B',
  formatLabel: 'Format B · ThinhNam Single-Sheet',
  reportTitle: 'ThinhNam Daily Sheet',
  agentOrHeader: 'ThinhNam · Branch 07',
  reportDate: '16/12/2026',
  pageCount: 1,
  rows: [
    { id: 'fb-1', rowNumber: '1', code: 'TN-01', sessionOrGroup: '10:35', timeSlot: '10:35', sales2d: 240000, sales3d: 185100, win2d: 3000, win3d: 0 },
    { id: 'fb-2', rowNumber: '2', code: 'TN-02', sessionOrGroup: '10:35', timeSlot: '10:35', sales2d: 160000, sales3d: 140000, win2d: 0, win3d: 0 },
    { id: 'fb-3', rowNumber: '3', code: 'TN-03', sessionOrGroup: '01:15', timeSlot: '01:15', sales2d: 520000, sales3d: 250000, win2d: 6000, win3d: 1000 },
    { id: 'fb-4', rowNumber: '4', code: 'TN-04', sessionOrGroup: '01:15', timeSlot: '01:15', sales2d: 380000, sales3d: 230000, win2d: 2500, win3d: 0 },
    { id: 'fb-5', rowNumber: '5', code: 'TN-05', sessionOrGroup: '02:35', timeSlot: '02:35', sales2d: 450000, sales3d: 220000, win2d: 0, win3d: 500 },
    { id: 'fb-6', rowNumber: '6', code: 'TN-06', sessionOrGroup: '02:35', timeSlot: '02:35', sales2d: 250000, sales3d: 180000, win2d: 4500, win3d: 0 },
    { id: 'fb-7', rowNumber: '7', code: 'TN-07', sessionOrGroup: '04:30', timeSlot: '04:30', sales2d: 680000, sales3d: 320000, win2d: 8000, win3d: 1500 },
    { id: 'fb-8', rowNumber: '8', code: 'TN-08', sessionOrGroup: '06:30', timeSlot: '06:30', sales2d: 820000, sales3d: 240000, win2d: 4000, win3d: 0 },
  ],
  sessionTotals: [],
  extractedRates: {
    rate2dPercent: 90,
    rate3dPercent: 85,
    mult2dWin: 90,
    mult3dWin: 800,
  },
  printedSummary: {
    grandTotals: {
      sales2d: 3500000,
      sales3d: 1765100,
      win2d: 28000,
      win3d: 3000,
    },
    // 3,500,000 * 90% = 3,150,000
    // 1,765,100 * 85% = 1,500,335 -> nearest 100៛ rounds down to 1,500,300
    // 28,000 * 90 = 2,520,000; 3,000 * 800 = 2,400,000
    net2dSales: 3150000,
    net3dSales: 1500300,
    payout2d: 2520000,
    payout3d: 2400000,
    totalNetSales: 4650300,
    totalPayout: 4920000,
    grossBalance: -269700,
    oldBalance: 0,
    errorAdjustment: 0,
    finalBalance: -269700,
  },
  extractionNotes: [
    'Detected ThinhNam time-grouped layout (វេលា slots: 10:35, 01:15, 02:35, 04:30, 06:30).',
    'Applies nearest-100៛ rounding on 3D net sales (1,765,100 × 85% = 1,500,335 → 1,500,300៛).',
  ],
};

export const SAMPLE_FORMAT_C: ExtractedReport = {
  format: 'FORMAT_C',
  formatLabel: 'Format C · Chhnot VN / B-Logo (ឆ្នោតVN)',
  reportTitle: 'ឆ្នោតVN Daily Settlement',
  agentOrHeader: 'B-Logo · Desk 12',
  reportDate: '16/12/2026',
  pageCount: 1,
  rows: [
    { id: 'fc-1', rowNumber: '01', code: 'VN-101', sessionOrGroup: 'Day', sales2d: 220000, sales3d: 60000, win2d: 2000, win3d: 0, printedRowTotal: 280000 },
    { id: 'fc-2', rowNumber: '02', code: 'VN-102', sessionOrGroup: 'Day', sales2d: 340000, sales3d: 90000, win2d: 0, win3d: 500, printedRowTotal: 430000 },
    { id: 'fc-3', rowNumber: '03', code: 'VN-103', sessionOrGroup: 'Day', sales2d: 480000, sales3d: 120000, win2d: 6000, win3d: 0, printedRowTotal: 600000 },
    { id: 'fc-4', rowNumber: '04', code: 'VN-104', sessionOrGroup: 'Day', sales2d: 190000, sales3d: 50000, win2d: 1500, win3d: 0, printedRowTotal: 240000 },
    { id: 'fc-5', rowNumber: '05', code: 'VN-105', sessionOrGroup: 'Day', sales2d: 510000, sales3d: 180000, win2d: 0, win3d: 1000, printedRowTotal: 690000 },
    // Intentional 10,000៛ discrepancy in row 06 printedRowTotal & printed grand total to demonstrate live discrepancy detection + inline fix!
    { id: 'fc-6', rowNumber: '01', code: 'VN-201', sessionOrGroup: 'Đêm', sales2d: 620000, sales3d: 210000, win2d: 4500, win3d: 0, printedRowTotal: 820000 },
    { id: 'fc-7', rowNumber: '02', code: 'VN-202', sessionOrGroup: 'Đêm', sales2d: 390000, sales3d: 140000, win2d: 3000, win3d: 500, printedRowTotal: 530000 },
    { id: 'fc-8', rowNumber: '03', code: 'VN-203', sessionOrGroup: 'Đêm', sales2d: 250000, sales3d: 150000, win2d: 0, win3d: 0, printedRowTotal: 400000 },
  ],
  sessionTotals: [],
  extractedRates: {
    rate2dPercent: 90,
    rate3dPercent: 84,
    mult2dWin: 90,
    mult3dWin: 800,
  },
  printedSummary: {
    grandTotals: {
      // Actual row sum for 2D sales = 3,000,000; printed has 2,990,000 (-10,000 discrepancy!)
      sales2d: 2990000,
      sales3d: 1000000,
      win2d: 17000,
      win3d: 2000,
    },
    // Printed math based on 2,990,000 * 90% = 2,691,000; 1,000,000 * 84% = 840,000
    // 17,000 * 90 = 1,530,000; 2,000 * 800 = 1,600,000
    net2dSales: 2691000,
    net3dSales: 840000,
    payout2d: 1530000,
    payout3d: 1600000,
    totalNetSales: 3531000,
    totalPayout: 3130000,
    grossBalance: 401000,
    oldBalance: 0,
    errorAdjustment: 0,
    finalBalance: 401000,
  },
  extractionNotes: [
    'Detected Chhnot VN (ឆ្នោតVN) Day & Night (Đêm) layout with dynamic 84% 3D commission.',
    'Sample includes a 10,000៛ discrepancy in Night Row 01 (សរុប) and 2D Sales Grand Total so you can test inline cell editing.',
  ],
};

export const SAMPLE_KHMER_LOTTERY_DEC13: ExtractedReport = {
  format: 'FORMAT_B',
  formatLabel: 'Format B · ឆ្នោតខ្មែរ (Khmer Lottery) Single-Sheet',
  reportTitle: 'ឆ្នោតខ្មែរ (13-Dec) Daily Report',
  agentOrHeader: 'ឆ្នោតខ្មែរ · Khmer Lottery',
  reportDate: '13/12/2026',
  pageCount: 1,
  rows: [
    // 10:35
    { id: 'kl-1', rowNumber: '1', code: '42', sessionOrGroup: '10:35', timeSlot: '10:35', sales2d: 4000, sales3d: 5200, win2d: 0, win3d: 0 },
    { id: 'kl-2', rowNumber: '2', code: '611', sessionOrGroup: '10:35', timeSlot: '10:35', sales2d: 404000, sales3d: 250000, win2d: 3000, win3d: 0 },
    { id: 'kl-3', rowNumber: '3', code: '16', sessionOrGroup: '10:35', timeSlot: '10:35', sales2d: 207000, sales3d: 0, win2d: 0, win3d: 0 },
    { id: 'kl-4', rowNumber: '4', code: '759', sessionOrGroup: '10:35', timeSlot: '10:35', sales2d: 230000, sales3d: 48000, win2d: 0, win3d: 0 },
    { id: 'kl-5', rowNumber: '5', code: '3-8', sessionOrGroup: '10:35', timeSlot: '10:35', sales2d: 481000, sales3d: 254000, win2d: 5000, win3d: 0 },
    { id: 'kl-6', rowNumber: '6', code: '324', sessionOrGroup: '10:35', timeSlot: '10:35', sales2d: 0, sales3d: 20000, win2d: 0, win3d: 0 },
    // 01:00
    { id: 'kl-7', rowNumber: '7', code: '671', sessionOrGroup: '01:00', timeSlot: '01:00', sales2d: 805000, sales3d: 244000, win2d: 11000, win3d: 0 },
    { id: 'kl-8', rowNumber: '8', code: '759', sessionOrGroup: '01:00', timeSlot: '01:00', sales2d: 232000, sales3d: 48000, win2d: 0, win3d: 0 },
    // 06:00 (same Code 671 & amounts as 01:00 — kept distinct per draw time)
    { id: 'kl-9', rowNumber: '9', code: '671', sessionOrGroup: '06:00', timeSlot: '06:00', sales2d: 805000, sales3d: 244000, win2d: 4000, win3d: 1500 },
  ],
  sessionTotals: [],
  extractedRates: {
    rate2dPercent: 90,
    rate3dPercent: 85,
    mult2dWin: 90,
    mult3dWin: 800,
  },
  printedSummary: {
    grandTotals: {
      sales2d: 3168000,
      sales3d: 1113200,
      win2d: 23000,
      win3d: 1500,
    },
    // 3,168,000 * 90% = 2,851,200
    // 1,113,200 * 85% = 946,220 -> nearest 100៛ rounds down to 946,200
    // 23,000 * 90 = 2,070,000; 1,500 * 800 = 1,200,000
    net2dSales: 2851200,
    net3dSales: 946200,
    payout2d: 2070000,
    payout3d: 1200000,
    totalNetSales: 3797400,
    totalPayout: 3270000,
    grossBalance: 527400,
    oldBalance: 0,
    errorAdjustment: 0,
    finalBalance: 527400,
  },
  extractionNotes: [
    'Recognized ឆ្នោតខ្មែរ (Khmer Lottery) 6-column single-sheet format across 10:35, 01:00, and 06:00 draw times.',
    'Preserved duplicate Code 671 entries across 01:00 and 06:00 without deduplication.',
    'Applied nearest-100៛ rounding on 3D net sales (1,113,200 × 85% = 946,220 → 946,200៛).',
  ],
};
