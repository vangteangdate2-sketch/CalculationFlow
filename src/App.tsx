import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Upload } from 'lucide-react';
import { AuditDashboard } from './components/AuditDashboard.tsx';
import { EditableLedger } from './components/EditableLedger.tsx';
import { PrintedSummaryPanel } from './components/PrintedSummaryPanel.tsx';
import { UploadPanel, type UploadedImageItem } from './components/UploadPanel.tsx';
import {
  SAMPLE_FORMAT_A,
  SAMPLE_FORMAT_B,
  SAMPLE_FORMAT_C,
  SAMPLE_KHMER_LOTTERY_DEC13,
} from './data/samplePresets.ts';
import type {
  ExtractedReport,
  PrintedSummary,
  ReportRates,
  ReportRow,
  RoundingMode,
  SessionTotal,
} from './types/report.ts';
import { computeAudit } from './utils/auditEngine.ts';

function cloneReport(sample: ExtractedReport): ExtractedReport {
  return JSON.parse(JSON.stringify(sample)) as ExtractedReport;
}

export default function App() {
  const [images, setImages] = useState<UploadedImageItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  const [report, setReport] = useState<ExtractedReport | null>(null);
  const [roundingMode, setRoundingMode] = useState<RoundingMode>('auto');
  const [activeRates, setActiveRates] = useState<ReportRates>({
    rate2dPercent: 90,
    rate3dPercent: 85,
    mult2dWin: 90,
    mult3dWin: 800,
  });

  const quickUploadRef = useRef<HTMLInputElement | null>(null);

  const audit = useMemo(() => {
    if (!report) return null;
    return computeAudit(report, activeRates, roundingMode);
  }, [report, activeRates, roundingMode]);

  const loadSample = (sample: ExtractedReport) => {
    const cloned = cloneReport(sample);
    setReport(cloned);
    setActiveRates({ ...cloned.extractedRates });
    setExtractError(null);
  };

  const handleResetWorkspace = () => {
    setReport(null);
    setImages([]);
    setExtractError(null);
  };

  const handleAddImages = (items: UploadedImageItem[]) => {
    setExtractError(null);
    setImages((prev) => [...prev, ...items].slice(0, 10));
  };

  const handleRemoveImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleMoveImage = (id: string, direction: 'up' | 'down') => {
    setImages((prev) => {
      const idx = prev.findIndex((i) => i.id === id);
      if (idx < 0) return prev;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleQuickFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const valid = Array.from(files).filter((f) =>
      ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(f.type)
    );
    if (valid.length === 0) return;

    const loaded: UploadedImageItem[] = await Promise.all(
      valid.slice(0, 10 - images.length).map(
        (file) =>
          new Promise<UploadedImageItem>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const result = String(reader.result || '');
              const comma = result.indexOf(',');
              resolve({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                name: file.name,
                mimeType: file.type || 'image/png',
                base64: comma >= 0 ? result.slice(comma + 1) : result,
                previewUrl: result,
                sizeBytes: file.size,
              });
            };
            reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
            reader.readAsDataURL(file);
          })
      )
    );
    handleAddImages(loaded);
  };

  const handleAnalyze = async () => {
    if (images.length === 0) return;
    setIsAnalyzing(true);
    setExtractError(null);

    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: images.map((img) => ({
            mimeType: img.mimeType,
            data: img.base64,
            name: img.name,
          })),
        }),
      });

      const payload = (await response.json()) as ExtractedReport & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to analyze uploaded screenshots.');
      }

      setReport(payload);
      setActiveRates({ ...payload.extractedRates });
    } catch (err) {
      setExtractError(
        err instanceof Error ? err.message : 'Unexpected error during extraction.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpdateRow = (rowId: string, patch: Partial<ReportRow>) => {
    setReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        rows: prev.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
      };
    });
  };

  const handleAddRow = () => {
    setReport((prev) => {
      if (!prev) return prev;
      const lastRow = prev.rows[prev.rows.length - 1];
      const nextIndex = prev.rows.length + 1;
      const newRow: ReportRow = {
        id: `row-custom-${Date.now()}`,
        rowNumber: String(nextIndex),
        subNumber: prev.format === 'FORMAT_A' ? String(nextIndex).padStart(2, '0') : undefined,
        code: '',
        sessionOrGroup:
          lastRow?.sessionOrGroup ||
          (prev.format === 'FORMAT_C'
            ? 'Day'
            : prev.format === 'FORMAT_A'
              ? prev.sessionTotals[0]?.sessionName || 'VN - ម៉ោង 10:30'
              : '10:35'),
        timeSlot: prev.format === 'FORMAT_B' ? lastRow?.timeSlot || '10:35' : undefined,
        sales2d: 0,
        sales3d: 0,
        win2d: 0,
        win3d: 0,
        printedRowTotal: prev.format === 'FORMAT_C' ? 0 : undefined,
        edited: true,
      };
      return {
        ...prev,
        rows: [...prev.rows, newRow],
      };
    });
  };

  const handleDeleteRow = (rowId: string) => {
    setReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        rows: prev.rows.filter((r) => r.id !== rowId),
      };
    });
  };

  const handleUpdateSessionTotal = (
    sessionId: string,
    patch: Partial<SessionTotal>
  ) => {
    setReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sessionTotals: prev.sessionTotals.map((s) =>
          s.id === sessionId ? { ...s, ...patch } : s
        ),
      };
    });
  };

  const handleUpdatePrintedSummary = (patch: Partial<PrintedSummary>) => {
    setReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        printedSummary: {
          ...prev.printedSummary,
          ...patch,
        },
      };
    });
  };

  const handleUpdateGrandTotal = (
    key: keyof PrintedSummary['grandTotals'],
    value: number
  ) => {
    setReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        printedSummary: {
          ...prev.printedSummary,
          grandTotals: {
            ...prev.printedSummary.grandTotals,
            [key]: value,
          },
        },
      };
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={handleResetWorkspace}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer font-display"
          >
            LedgerVerify
          </button>

          {/* Zone 2: Clean single-line text links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => loadSample(SAMPLE_FORMAT_A)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Format A Sample
            </button>
            <button
              type="button"
              onClick={() => loadSample(SAMPLE_FORMAT_B)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ThinhNam Sample
            </button>
            <button
              type="button"
              onClick={() => loadSample(SAMPLE_KHMER_LOTTERY_DEC13)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ឆ្នោតខ្មែរ (13-Dec)
            </button>
            <button
              type="button"
              onClick={() => loadSample(SAMPLE_FORMAT_C)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ឆ្នោតVN Sample
            </button>
            <button
              type="button"
              onClick={handleResetWorkspace}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset Workspace
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <input
              ref={quickUploadRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleQuickFileUpload(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => quickUploadRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Screenshots
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6">
        {!report || !audit ? (
          <div className="max-w-5xl mx-auto space-y-6 py-2">
            {/* Hero Intro */}
            <div className="space-y-2 max-w-2xl">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Lottery & Agent Daily Report Arithmetic Verifier
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Upload one or multiple PNG/JPG report screenshots. The vision engine automatically identifies Format A, Format B (ThinhNam), or Format C (ឆ្នោតVN), extracts every row and dynamic rate, and audits all four calculation layers to the exact Riel.
              </p>
            </div>

            {/* Primary Upload Dropzone */}
            <UploadPanel
              images={images}
              onAddImages={handleAddImages}
              onRemoveImage={handleRemoveImage}
              onMoveImage={handleMoveImage}
              onClearImages={() => setImages([])}
              onAnalyze={() => void handleAnalyze()}
              isAnalyzing={isAnalyzing}
              error={extractError}
            />

            {/* Built-in Sample Presets */}
            <section className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Built-In Sample Presets
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Load any of the three supported report templates to inspect the 4-layer audit engine and inline editing
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => loadSample(SAMPLE_FORMAT_A)}
                  className="text-left p-4 rounded-lg border border-slate-200 hover:border-slate-900 hover:bg-slate-50/70 transition-colors cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-500">
                      Format A · Multi-Page · 90% / 88%
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-1">
                      របាយការណ៍សង្ខេបប្រចាំថ្ងៃតាមភ្នាក់ងារ
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      5 draw sessions with Total subtotals, Net Sales, Payouts, Old Balance (លុយចាស់), and Error Adjustments (លុយខុស).
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    Load Format A
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => loadSample(SAMPLE_FORMAT_B)}
                  className="text-left p-4 rounded-lg border border-slate-200 hover:border-slate-900 hover:bg-slate-50/70 transition-colors cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-500">
                      Format B · Single Sheet · 90% / 85%
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-1">
                      ThinhNam Time-Grouped Sheet
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      Time-slot grouped rows (វេលា 10:35 to 06:30), red 2D/3D win amounts, and nearest-100៛ rounding.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    Load ThinhNam
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => loadSample(SAMPLE_KHMER_LOTTERY_DEC13)}
                  className="text-left p-4 rounded-lg border border-slate-200 hover:border-slate-900 hover:bg-slate-50/70 transition-colors cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-500">
                      Format B · Khmer Lottery · 90% / 85%
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-1">
                      ឆ្នោតខ្មែរ (13-Dec)
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      10:35, 01:00, and 06:00 slots with duplicate Code 671 entries preserved and 946,220 → 946,200៛ rounding.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    Load Sample: ឆ្នោតខ្មែរ (13-Dec)
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => loadSample(SAMPLE_FORMAT_C)}
                  className="text-left p-4 rounded-lg border border-slate-200 hover:border-slate-900 hover:bg-slate-50/70 transition-colors cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-500">
                      Format C · Day & Đêm · 90% / 84%
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-1">
                      ឆ្នោតVN / B-Logo (Discrepancy Demo)
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      Includes row-level សរុប checks, dynamic 84% 3D rate, and a 10,000៛ discrepancy to test live inline correction.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    Load ឆ្នោតVN
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              </div>
            </section>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Rail: Screenshots + Editable Printed Summary */}
            <div className="xl:col-span-4 space-y-6">
              <UploadPanel
                compact
                images={images}
                onAddImages={handleAddImages}
                onRemoveImage={handleRemoveImage}
                onMoveImage={handleMoveImage}
                onClearImages={() => setImages([])}
                onAnalyze={() => void handleAnalyze()}
                isAnalyzing={isAnalyzing}
                error={extractError}
              />

              <PrintedSummaryPanel
                report={report}
                audit={audit}
                activeRates={activeRates}
                onUpdatePrintedSummary={handleUpdatePrintedSummary}
                onUpdateGrandTotal={handleUpdateGrandTotal}
              />

              {report.extractionNotes && report.extractionNotes.length > 0 && (
                <section className="bg-white border border-slate-200 rounded-lg p-4">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">
                    Extraction Notes
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                    {report.extractionNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {/* Main Audit Viewport */}
            <div className="xl:col-span-8 space-y-6">
              <AuditDashboard
                report={report}
                audit={audit}
                activeRates={activeRates}
                roundingMode={roundingMode}
                onRoundingModeChange={setRoundingMode}
                onRateChange={(key, value) =>
                  setActiveRates((prev) => ({ ...prev, [key]: value }))
                }
                onResetRates={() => setActiveRates({ ...report.extractedRates })}
              />

              <EditableLedger
                report={report}
                audit={audit}
                onUpdateRow={handleUpdateRow}
                onAddRow={handleAddRow}
                onDeleteRow={handleDeleteRow}
                onUpdateSessionTotal={handleUpdateSessionTotal}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
