import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { parseRielAmount, parseRateValue } from './src/utils/numberParser.ts';
import type {
  ExtractedReport,
  ReportFormat,
  ReportRow,
  SessionTotal,
} from './src/types/report.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

interface IncomingImage {
  mimeType: string;
  data: string;
  name?: string;
}

interface RawGeminiExtraction {
  format: ReportFormat;
  reportTitle?: string;
  agentOrHeader?: string;
  reportDate?: string;
  rows: Array<{
    rowNumber?: string;
    subNumber?: string;
    code?: string;
    sessionOrGroup?: string;
    timeSlot?: string;
    sales2d?: string;
    sales3d?: string;
    win2d?: string;
    win3d?: string;
    printedRowTotal?: string | null;
  }>;
  sessionTotals?: Array<{
    sessionName?: string;
    printedSales2d?: string;
    printedSales3d?: string;
    printedWin2d?: string;
    printedWin3d?: string;
  }>;
  rates: {
    rate2dPercent?: string;
    rate3dPercent?: string;
    mult2dWin?: string;
    mult3dWin?: string;
  };
  printedSummary: {
    grandTotalSales2d?: string;
    grandTotalSales3d?: string;
    grandTotalWin2d?: string;
    grandTotalWin3d?: string;
    net2dSales?: string;
    net3dSales?: string;
    payout2d?: string;
    payout3d?: string;
    totalNetSales?: string;
    totalPayout?: string;
    grossBalance?: string;
    oldBalance?: string;
    errorAdjustment?: string;
    finalBalance?: string;
  };
  extractionNotes?: string[];
}

const EXTRACTION_SYSTEM_INSTRUCTION = `You are a precision optical data extraction engine for Khmer and Vietnamese lottery & agent daily reports.
Your job is to inspect one or multiple sequential report screenshots, auto-detect which of the 3 supported report formats it belongs to, and extract EVERY single row, session subtotal (if present), rate/multiplier, and summary figure verbatim as printed.

SUPPORTED FORMATS:
1. FORMAT_A: Multi-Page Agent Summary ("របាយការណ៍សង្ខេបប្រចាំថ្ងៃតាមភ្នាក់ងារ")
   - Spans 1 to 3+ images. Grouped by draw sessions like "VN - ម៉ោង 10:30", "1:30", "4:30", "5:30", "6:30", each ending with a "Total" subtotal row.
   - Columns: "#", "No.", "លេខបង្កាន់ដៃ" (Ticket ID), "លក់សរុប (រៀល) 2D", "លក់សរុប (រៀល) 3D", "លុយត្រូវ (រៀល) 2D", "លុយត្រូវ (រៀល) 3D" (ignore USD "ដុល្លារ" columns if shown alongside Riel).
   - Extract EVERY regular row into "rows" with its exact "sessionOrGroup" (e.g. "VN - ម៉ោង 10:30"). Do NOT put "Total" rows inside "rows"; put each session's "Total" row into "sessionTotals".
   - Bottom summary table (usually on the last page):
     * "ប្រាក់សរុប" -> grandTotalSales2d, grandTotalSales3d, grandTotalWin2d, grandTotalWin3d
     * Multipliers row (e.g. 90.00%, 88.00%, 90, 800) -> rates
     * Calculated row -> net2dSales, net3dSales, payout2d, payout3d
     * "នៅសល់" row -> totalNetSales (net 2D + net 3D), totalPayout (payout 2D + payout 3D)
     * "សមតុល្យសរុប" -> grossBalance
     * "លុយចាស់" -> oldBalance, "លុយខុស" -> errorAdjustment
     * Final "នៅសល់" -> finalBalance

2. FORMAT_B: ThinhNam / ឆ្នោតខ្មែរ (Khmer Lottery) Single-Sheet Report
   - Recognize BOTH the "ThinhNam" header and the red/yellow "ឆ្នោតខ្មែរ" (Khmer Lottery) banner logo at top-left as FORMAT_B.
   - 6-column Time-Grouped Single-Sheet format: "វេលា" (Time), "Code" (Agent/Ticket Code), "2លេខ" (sales2d), "3លេខ" (sales3d), "2D" (win2d in red), "3D" (win3d in red) with NO intermediate session subtotals.
   - Support any draw time strings in "វេលា" (such as "10:35", "01:00", "01:15", "02:35", "06:00"). If "វេលា" is visually merged across multiple rows, propagate that time slot to each row in the group ("timeSlot" and "sessionOrGroup").
   - Ignore empty blank spacer rows at the bottom of the grid before the summary block.
   - CRITICAL: NEVER deduplicate or skip rows that share the same Code and amounts across different "វេលា" draw times (for example, "01:00" Code "671" and "06:00" Code "671" both having 805,000៛ and 244,000៛ MUST both be extracted as separate rows).
   - Bottom Summary Block (4 rows + Final Highlighted Box):
     * Row 1: [grandTotalSales2d] | [rate2dPercent e.g. "90%"] | [net2dSales]
     * Row 2: [grandTotalSales3d] | [rate3dPercent e.g. "85%"] | [net3dSales]
     * Row 3: [grandTotalWin2d] | [mult2dWin e.g. "*90"] | [payout2d]
     * Row 4: [grandTotalWin3d] | [mult3dWin e.g. "*800"] | [payout3d]
     * Final Highlighted Box -> grossBalance & finalBalance. (oldBalance = "0", errorAdjustment = "0").

3. FORMAT_C: Chhnot VN / B-Logo Report ("ឆ្នោតVN")
   - Supports BOTH 6-column (NO "សរុប" column) and 7-column (WITH "សរុប" column) variants:
     * 6-column variant: "ល.រ" | Code | "2លេខ" (sales2d) | "3លេខ" (sales3d) | "2D" (win2d in red) | "3D" (win3d in red)
     * 7-column variant: "ល.រ" | Code | "2លេខ" (sales2d) | "3លេខ" (sales3d) | "2D" (win2d in red) | "3D" (win3d in red) | "សរុប" (printedRowTotal)
   - If the sheet has NO "សរុប" column, or if a row's "សរុប" cell is blank, ALWAYS return "" (empty string) for "printedRowTotal". NEVER invent a "0" or compute it yourself.
   - Divided into Day rows ("01", "02", ...) and Night rows separated by EITHER "Đêm" OR Khmer "យប់". Set "sessionOrGroup" to "Day" for rows before the divider, and "យប់" (or "Đêm") for all rows after the divider. Extract EVERY Night row and NEVER deduplicate codes across Day and Night.
   - CRITICAL RIGHT-TO-LEFT COLUMN POSITIONING FOR "2D" (win2d) vs "3D" (win3d):
     * Count columns from RIGHT TO LEFT on every single row:
       - On a 6-column sheet (NO "សរុប"): the RIGHTMOST column is ALWAYS "3D" Win (win3d), and the SECOND-FROM-RIGHT column is ALWAYS "2D" Win (win2d).
       - On a 7-column sheet (WITH "សរុប"): the RIGHTMOST column is "សរុប" (printedRowTotal), the SECOND-FROM-RIGHT column is ALWAYS "3D" Win (win3d), and the THIRD-FROM-RIGHT column is ALWAYS "2D" Win (win2d).
     * When a row has only ONE red winning amount (e.g., "៛1,000") and the adjacent win cell is blank, carefully trace its horizontal x-position straight up to the "2D" vs "3D" column headers (and compare alignment against other rows that have 2D or 3D wins). If the red value sits in the rightmost column under "3D" on a 6-column sheet, it MUST go in "win3d" with "win2d": "". NEVER shift or default a single red winning amount left into "win2d".
   - Bottom Summary Block: Same 4-row + Final Highlighted Box as FORMAT_B. Always read the EXACT printed commission percentages (e.g., 84% vs 85%).

CRITICAL EXTRACTION RULES:
- Return ALL numeric/currency fields as EXACT strings copied verbatim from the image (for example "6.000", "1,250,000", "-45,000", or "" if the cell is empty). Do NOT convert dots to decimals or drop trailing zeros.
- Never hardcode percentages or multipliers. Read the exact percentage/multiplier printed on the sheet.
- Never invent or "fix" arithmetic errors in the image! If a printed total or row total has a mistake on the screenshot, extract the exact printed figure so our audit engine can catch the discrepancy.
- Never deduplicate identical rows across different draw times/sections.
- If multiple pages are provided, merge rows across all pages in order without skipping any row or duplicating overlapping boundary rows.`;

const EXTRACTION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    format: {
      type: 'string',
      enum: ['FORMAT_A', 'FORMAT_B', 'FORMAT_C'],
      description: 'Detected report template format.',
    },
    reportTitle: {
      type: 'string',
      description: 'Header title printed on the report.',
    },
    agentOrHeader: {
      type: 'string',
      description: 'Agent name, code, or branch identifier printed at the top if visible.',
    },
    reportDate: {
      type: 'string',
      description: 'Report date printed on the sheet if visible.',
    },
    rows: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          rowNumber: { type: 'string' },
          subNumber: { type: 'string' },
          code: { type: 'string' },
          sessionOrGroup: { type: 'string' },
          timeSlot: { type: 'string' },
          sales2d: { type: 'string' },
          sales3d: { type: 'string' },
          win2d: { type: 'string' },
          win3d: { type: 'string' },
          printedRowTotal: {
            type: 'string',
            description:
              'Value of the សរុប column if present on the sheet; empty string "" if the sheet has no សរុប column or the cell is blank.',
          },
        },
        required: ['rowNumber', 'code', 'sessionOrGroup', 'sales2d', 'sales3d', 'win2d', 'win3d'],
      },
    },
    sessionTotals: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          sessionName: { type: 'string' },
          printedSales2d: { type: 'string' },
          printedSales3d: { type: 'string' },
          printedWin2d: { type: 'string' },
          printedWin3d: { type: 'string' },
        },
        required: ['sessionName', 'printedSales2d', 'printedSales3d', 'printedWin2d', 'printedWin3d'],
      },
    },
    rates: {
      type: 'object',
      properties: {
        rate2dPercent: { type: 'string' },
        rate3dPercent: { type: 'string' },
        mult2dWin: { type: 'string' },
        mult3dWin: { type: 'string' },
      },
      required: ['rate2dPercent', 'rate3dPercent', 'mult2dWin', 'mult3dWin'],
    },
    printedSummary: {
      type: 'object',
      properties: {
        grandTotalSales2d: { type: 'string' },
        grandTotalSales3d: { type: 'string' },
        grandTotalWin2d: { type: 'string' },
        grandTotalWin3d: { type: 'string' },
        net2dSales: { type: 'string' },
        net3dSales: { type: 'string' },
        payout2d: { type: 'string' },
        payout3d: { type: 'string' },
        totalNetSales: { type: 'string' },
        totalPayout: { type: 'string' },
        grossBalance: { type: 'string' },
        oldBalance: { type: 'string' },
        errorAdjustment: { type: 'string' },
        finalBalance: { type: 'string' },
      },
      required: [
        'grandTotalSales2d',
        'grandTotalSales3d',
        'grandTotalWin2d',
        'grandTotalWin3d',
        'net2dSales',
        'net3dSales',
        'payout2d',
        'payout3d',
        'finalBalance',
      ],
    },
    extractionNotes: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['format', 'rows', 'rates', 'printedSummary'],
};

function getFormatLabel(format: ReportFormat): string {
  switch (format) {
    case 'FORMAT_A':
      return 'Format A · Agent Multi-Page Summary (របាយការណ៍សង្ខេបប្រចាំថ្ងៃតាមភ្នាក់ងារ)';
    case 'FORMAT_B':
      return 'Format B · ThinhNam / ឆ្នោតខ្មែរ Single-Sheet';
    case 'FORMAT_C':
      return 'Format C · Chhnot VN / B-Logo (ឆ្នោតVN)';
  }
}

function normalizeExtraction(raw: RawGeminiExtraction, pageCount: number): ExtractedReport {
  const format: ReportFormat =
    raw.format === 'FORMAT_A' || raw.format === 'FORMAT_B' || raw.format === 'FORMAT_C'
      ? raw.format
      : 'FORMAT_B';

  const rows: ReportRow[] = (raw.rows || [])
    .map((r, idx) => {
      const sales2d = parseRielAmount(r.sales2d);
      const sales3d = parseRielAmount(r.sales3d);
      const win2d = parseRielAmount(r.win2d);
      const win3d = parseRielAmount(r.win3d);
      const code = (r.code ?? '').trim();
      const rawPrintedRowTotal =
        typeof r.printedRowTotal === 'string' ? r.printedRowTotal.trim() : '';
      const printedRowTotal =
        format === 'FORMAT_C'
          ? rawPrintedRowTotal !== ''
            ? parseRielAmount(rawPrintedRowTotal)
            : null
          : undefined;

      return {
        id: `row-${idx + 1}`,
        rowNumber: (r.rowNumber ?? String(idx + 1)).trim(),
        subNumber: r.subNumber?.trim() || undefined,
        code,
        sessionOrGroup: (
          r.sessionOrGroup ?? (format === 'FORMAT_C' ? 'Day' : 'General')
        ).trim(),
        timeSlot: r.timeSlot?.trim() || undefined,
        sales2d,
        sales3d,
        win2d,
        win3d,
        printedRowTotal,
      } satisfies ReportRow;
    })
    // Ignore blank spacer rows at the bottom of the sheet while never deduplicating valid rows
    .filter(
      (row) =>
        row.code !== '' ||
        row.sales2d !== 0 ||
        row.sales3d !== 0 ||
        row.win2d !== 0 ||
        row.win3d !== 0 ||
        (row.printedRowTotal ?? 0) !== 0
    )
    .map((row, idx) => ({
      ...row,
      id: `row-${idx + 1}`,
    }));

  const sessionTotals: SessionTotal[] =
    format === 'FORMAT_A'
      ? (raw.sessionTotals || []).map((s, idx) => ({
          id: `session-${idx + 1}`,
          sessionName: (s.sessionName || `Session ${idx + 1}`).trim(),
          printedSales2d: parseRielAmount(s.printedSales2d),
          printedSales3d: parseRielAmount(s.printedSales3d),
          printedWin2d: parseRielAmount(s.printedWin2d),
          printedWin3d: parseRielAmount(s.printedWin3d),
        }))
      : [];

  const rate2dPercent = parseRateValue(raw.rates?.rate2dPercent, 90);
  const rate3dPercent = parseRateValue(
    raw.rates?.rate3dPercent,
    format === 'FORMAT_A' ? 88 : 85
  );
  const mult2dWin = parseRateValue(raw.rates?.mult2dWin, 90);
  const mult3dWin = parseRateValue(raw.rates?.mult3dWin, 800);

  const net2dSales = parseRielAmount(raw.printedSummary?.net2dSales);
  const net3dSales = parseRielAmount(raw.printedSummary?.net3dSales);
  const payout2d = Math.abs(parseRielAmount(raw.printedSummary?.payout2d));
  const payout3d = Math.abs(parseRielAmount(raw.printedSummary?.payout3d));

  const parsedTotalNetSales = parseRielAmount(raw.printedSummary?.totalNetSales);
  const parsedTotalPayout = Math.abs(parseRielAmount(raw.printedSummary?.totalPayout));
  const totalNetSales =
    raw.printedSummary?.totalNetSales && raw.printedSummary.totalNetSales.trim() !== ''
      ? parsedTotalNetSales
      : net2dSales + net3dSales;
  const totalPayout =
    raw.printedSummary?.totalPayout && raw.printedSummary.totalPayout.trim() !== ''
      ? parsedTotalPayout
      : payout2d + payout3d;

  const finalBalance = parseRielAmount(raw.printedSummary?.finalBalance);
  const parsedGross = parseRielAmount(raw.printedSummary?.grossBalance);
  const grossBalance =
    raw.printedSummary?.grossBalance && raw.printedSummary.grossBalance.trim() !== ''
      ? parsedGross
      : finalBalance;

  const oldBalance =
    format === 'FORMAT_A' ? parseRielAmount(raw.printedSummary?.oldBalance) : 0;
  const errorAdjustment =
    format === 'FORMAT_A' ? parseRielAmount(raw.printedSummary?.errorAdjustment) : 0;

  return {
    format,
    formatLabel: getFormatLabel(format),
    reportTitle:
      raw.reportTitle?.trim() ||
      (format === 'FORMAT_A'
        ? 'របាយការណ៍សង្ខេបប្រចាំថ្ងៃតាមភ្នាក់ងារ'
        : format === 'FORMAT_B'
          ? 'ThinhNam Daily Report'
          : 'ឆ្នោតVN Daily Report'),
    agentOrHeader: raw.agentOrHeader?.trim() || undefined,
    reportDate: raw.reportDate?.trim() || undefined,
    pageCount,
    rows,
    sessionTotals,
    extractedRates: {
      rate2dPercent,
      rate3dPercent,
      mult2dWin,
      mult3dWin,
    },
    printedSummary: {
      grandTotals: {
        sales2d: parseRielAmount(raw.printedSummary?.grandTotalSales2d),
        sales3d: parseRielAmount(raw.printedSummary?.grandTotalSales3d),
        win2d: parseRielAmount(raw.printedSummary?.grandTotalWin2d),
        win3d: parseRielAmount(raw.printedSummary?.grandTotalWin3d),
      },
      net2dSales,
      net3dSales,
      payout2d,
      payout3d,
      totalNetSales,
      totalPayout,
      grossBalance,
      oldBalance,
      errorAdjustment,
      finalBalance,
    },
    extractionNotes: (raw.extractionNotes || []).filter((n) => typeof n === 'string' && n.trim()),
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'] as const;

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  images: IncomingImage[]
): Promise<RawGeminiExtraction> {
  const inputBlocks: Array<
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'text'; text: string }
  > = [];

  images.forEach((img, idx) => {
    inputBlocks.push({
      type: 'text',
      text: `Report Screenshot Page ${idx + 1} of ${images.length}:`,
    });
    inputBlocks.push({
      type: 'image',
      mime_type: img.mimeType === 'image/jpg' ? 'image/jpeg' : img.mimeType,
      data: img.data,
    });
  });

  inputBlocks.push({
    type: 'text',
    text: `Analyze all ${images.length} page(s), auto-detect the exact template (FORMAT_A, FORMAT_B, or FORMAT_C), and extract every row, session subtotal (if Format A), dynamic commission percentages, payout multipliers, and printed bottom summary figures verbatim as strings.`,
  });

  let lastError: unknown;
  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const interaction = await ai.interactions.create({
          model,
          input: inputBlocks,
          system_instruction: EXTRACTION_SYSTEM_INSTRUCTION,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: EXTRACTION_RESPONSE_SCHEMA,
          },
          store: false,
        });

        let jsonText = interaction.output_text?.trim() || '';
        if (!jsonText) {
          throw new Error('Gemini returned an empty response for the uploaded screenshots.');
        }
        // Strip accidental markdown fences if present
        jsonText = jsonText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
        return JSON.parse(jsonText) as RawGeminiExtraction;
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        // Do not retry auth errors
        if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
          throw err;
        }
        const isTransient =
          msg.includes('503') ||
          msg.includes('500') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('ECONNRESET');
        if (isTransient && attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }
        // Break inner retry loop to try fallback model
        break;
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '50mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/extract', async (req, res) => {
    try {
      const body = req.body as { images?: IncomingImage[] };
      if (!body || !Array.isArray(body.images) || body.images.length === 0) {
        res.status(400).json({ error: 'Please upload at least one PNG or JPG report screenshot.' });
        return;
      }
      if (body.images.length > 10) {
        res.status(400).json({ error: 'Maximum 10 report screenshots can be processed in a single batch.' });
        return;
      }

      const sanitizedImages: IncomingImage[] = [];
      for (const img of body.images) {
        if (
          !img ||
          typeof img.mimeType !== 'string' ||
          typeof img.data !== 'string' ||
          !ALLOWED_MIME_TYPES.has(img.mimeType.toLowerCase())
        ) {
          res.status(400).json({ error: 'Only PNG, JPG, and WEBP image formats are supported.' });
          return;
        }
        const cleanedBase64 = img.data.replace(/^data:image\/[a-zA-Z+]+;base64,/, '').trim();
        if (!cleanedBase64) {
          res.status(400).json({ error: 'One of the uploaded images contained empty data.' });
          return;
        }
        sanitizedImages.push({
          mimeType: img.mimeType.toLowerCase(),
          data: cleanedBase64,
          name: img.name,
        });
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets or Render Environment Variables to scan live screenshots, or use the built-in Sample Presets.',
        });
        return;
      }

      const rawExtraction = await callGeminiWithRetry(ai, sanitizedImages);
      const normalized = normalizeExtraction(rawExtraction, sanitizedImages.length);
      res.json(normalized);
    } catch (err) {
      console.error('Gemini extraction failed:', err);
      const message = err instanceof Error ? err.message : 'Extraction failed.';
      const status =
        message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
            ? 429
            : 500;
      res.status(status).json({
        error:
          status === 403
            ? 'Invalid or unauthorized Gemini API key. Please check GEMINI_API_KEY in Settings > Secrets or Render Environment Variables.'
            : status === 429
              ? 'Gemini API rate limit reached. Please wait a moment and try again.'
              : `Could not extract report data: ${message}`,
      });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.RENDER === 'true' && fs.existsSync(path.join(distDir, 'index.html')));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
