import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, History, RefreshCw, Upload } from 'lucide-react';
import { AuditDashboard } from './components/AuditDashboard.tsx';
import { EditableLedger } from './components/EditableLedger.tsx';
import { HistoryDrawer } from './components/HistoryDrawer.tsx';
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
  SavedReportEntry,
  SessionTotal,
} from './types/report.ts';
import { computeAudit } from './utils/auditEngine.ts';
import {
  buildSavedReportEntry,
  clearReportHistory,
  deleteReportEntry,
  loadReportHistory,
  upsertReportEntry,
} from './utils/historyStorage.ts';

function cloneReport(sample: ExtractedReport): ExtractedReport {
  return JSON.parse(JSON.stringify(sample)) as ExtractedReport;
}

export default function App() {
  const [images, setImages] = useState<UploadedImageItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  const [report, setReport] = useState<ExtractedReport | null>(null);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [reportSource, setReportSource] = useState<'scan' | 'sample'>('scan');
  const [historyEntries, setHistoryEntries] = useState<SavedReportEntry[]>(() =>
    loadReportHistory()
  );
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const [roundingMode, setRoundingMode] = useState<RoundingMode>('auto');
  const [reverifiedFlash, setReverifiedFlash] = useState(false);
  const [activeRates, setActiveRates] = useState<ReportRates>({
    rate2dPercent: 90,
    rate3dPercent: 85,
    mult2dWin: 90,
    mult3dWin: 800,
  });

  const quickUploadRef = useRef<HTMLInputElement | null>(null);
  const justLoadedRef = useRef(false);

  const audit = useMemo(() => {
    if (!report) return null;
    return computeAudit(report, activeRates, roundingMode);
  }, [report, activeRates, roundingMode]);

  // Keep active saved report synchronized in localStorage whenever rows/summary/rates/rounding change
  useEffect(() => {
    if (!report || !audit || !activeHistoryId) return;
    if (justLoadedRef.current) {
      justLoadedRef.current = false;
      return;
    }
    setHistoryEntries((prev) => {
      const existing = prev.find((item) => item.id === activeHistoryId);
      const updated = buildSavedReportEntry({
        id: activeHistoryId,
        savedAt: existing?.savedAt,
        source: existing?.source ?? reportSource,
        report,
        activeRates,
        roundingMode,
        audit,
      });
      return upsertReportEntry(prev, updated);
    });
  }, [report, audit, activeRates, roundingMode, activeHistoryId, reportSource]);

  const persistActiveReportToHistory = () => {
    if (!report || !audit) return;
    const entry = buildSavedReportEntry({
      id: activeHistoryId ?? undefined,
      source: reportSource,
      report,
      activeRates,
      roundingMode,
      audit,
    });
    setActiveHistoryId(entry.id);
    setHistoryEntries((prev) => upsertReportEntry(prev, entry));
  };

  const loadSample = (sampleId: string, sample: ExtractedReport) => {
    const cloned = cloneReport(sample);
    setReport(cloned);
    setActiveSampleId(sampleId);
    setReportSource('sample');
    setActiveHistoryId(null);
    setActiveRates({ ...cloned.extractedRates });
    setExtractError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectHistoryEntry = (entry: SavedReportEntry) => {
    justLoadedRef.current = true;
    setReport(cloneReport(entry.report));
    setActiveSampleId(null);
    setReportSource(entry.source);
    setActiveHistoryId(entry.id);
    setActiveRates({ ...entry.activeRates });
    setRoundingMode(entry.roundingMode);
    setExtractError(null);
    setIsHistoryOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteHistoryEntry = (id: string) => {
    setHistoryEntries((prev) => deleteReportEntry(prev, id));
    if (activeHistoryId === id) {
      setActiveHistoryId(null);
    }
  };

  const handleClearHistory = () => {
    setHistoryEntries(clearReportHistory());
    setActiveHistoryId(null);
  };

  const handleResetWorkspace = () => {
    setReport(null);
    setActiveSampleId(null);
    setActiveHistoryId(null);
    setImages([]);
    setExtractError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReVerify = () => {
    persistActiveReportToHistory();
    setReverifiedFlash(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => setReverifiedFlash(false), 1400);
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
    const valid = Array.from(files).filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|heic|heif)$/i.test(f.name)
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

      const initialRates = { ...payload.extractedRates };
      const initialAudit = computeAudit(payload, initialRates, roundingMode);
      const savedEntry = buildSavedReportEntry({
        source: 'scan',
        report: payload,
        activeRates: initialRates,
        roundingMode,
        audit: initialAudit,
      });

      justLoadedRef.current = true;
      setReport(payload);
      setActiveSampleId(null);
      setReportSource('scan');
      setActiveHistoryId(savedEntry.id);
      setActiveRates(initialRates);
      setHistoryEntries((prev) => upsertReportEntry(prev, savedEntry));
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
      const hasFormatCRowTotals =
        prev.format === 'FORMAT_C' &&
        prev.rows.some(
          (r) => r.printedRowTotal !== null && r.printedRowTotal !== undefined
        );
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
        printedRowTotal:
          prev.format === 'FORMAT_C'
            ? hasFormatCRowTotals
              ? 0
              : null
            : undefined,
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

  const sampleButtons = [
    { id: 'format-a', label: '14/12 Agent', sample: SAMPLE_FORMAT_A },
    { id: 'thinhnam', label: 'ThinhNam', sample: SAMPLE_FORMAT_B },
    { id: 'vn', label: 'ឆ្នោតVN', sample: SAMPLE_FORMAT_C },
    { id: 'khmer', label: 'ឆ្នោតខ្មែរ', sample: SAMPLE_KHMER_LOTTERY_DEC13 },
  ] as const;

  const roundingOptions = [
    { id: 'auto', label: 'Auto' },
    { id: 'floor_100', label: 'Floor 100៛ ↓' },
    { id: 'nearest_100', label: 'Nearest 100៛' },
    { id: 'exact', label: 'Exact' },
  ] as const;

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] flex flex-col overflow-x-clip">
      <input
        ref={quickUploadRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleQuickFileUpload(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Responsive Header: Compact Stacked on Mobile, 3-Zone Top Bar on Desktop */}
      <header className="bg-white/90 backdrop-blur-md border-b border-black/[0.06] md:sticky md:top-0 z-30 pt-safe px-safe">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={handleResetWorkspace}
            className="min-h-[44px] inline-flex items-center text-[15px] md:text-[14px] font-semibold tracking-tight text-[#1D1D1F] whitespace-nowrap shrink-0 cursor-pointer font-display"
          >
            LedgerVerify
          </button>

          {/* Zone 2: Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-[12px] font-medium text-[#6E6E73]">
            {sampleButtons.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => loadSample(item.id, item.sample)}
                className="min-h-[44px] hover:text-[#1D1D1F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="min-h-[44px] hover:text-[#1D1D1F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {historyEntries.length > 0 ? `History (${historyEntries.length})` : 'History'}
            </button>
          </nav>

          {/* Zone 3: Mobile History + Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="md:hidden min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium text-[#1D1D1F] bg-[#F5F5F7] border border-black/[0.08] rounded-xl active:bg-[#E8E8ED] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Open saved report history"
            >
              <History className="w-3.5 h-3.5" />
              <span>{historyEntries.length > 0 ? `History (${historyEntries.length})` : 'History'}</span>
            </button>
            <button
              type="button"
              onClick={() => quickUploadRef.current?.click()}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold text-white bg-[#1D1D1F] rounded-xl hover:bg-[#333336] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload
            </button>
          </div>
        </div>

        {/* Mobile Header Stack (< md): 2x2 Sample Presets + Rounding Mode Toggle */}
        <div className="md:hidden px-4 pb-3 pt-1 space-y-2 border-t border-black/[0.04]">
          <div className="grid grid-cols-2 gap-2">
            {sampleButtons.map((item) => {
              const isSelected = activeSampleId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => loadSample(item.id, item.sample)}
                  className={`min-h-[44px] px-3 py-2 text-[12px] font-medium rounded-xl border transition-colors whitespace-nowrap truncate cursor-pointer ${
                    isSelected
                      ? 'bg-[#1D1D1F] text-white border-[#1D1D1F]'
                      : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.06] active:bg-[#E8E8ED]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div
            role="radiogroup"
            aria-label="Rounding Mode"
            className="grid grid-cols-2 gap-2 p-1 bg-[#E8E8ED]/80 rounded-xl border border-black/[0.05]"
          >
            {roundingOptions.map((opt) => {
              const active = roundingMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setRoundingMode(opt.id)}
                  className={`min-h-[44px] px-2 py-1.5 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-5 px-safe ${
          report && audit ? 'pb-28 sm:pb-6' : 'pb-8'
        }`}
      >
        {!report || !audit ? (
          <div className="max-w-4xl mx-auto space-y-4 sm:space-y-5 py-1">
            {/* Hero Intro */}
            <div className="space-y-1 max-w-xl">
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#1D1D1F] text-balance">
                Lottery & Agent Report Verifier
              </h1>
              <p className="text-[12px] text-[#6E6E73] leading-relaxed">
                Snap or upload report screenshots to auto-detect Format A, ThinhNam / ឆ្នោតខ្មែរ, or ឆ្នោតVN and verify all four calculation layers.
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
            <section className="bg-white border border-black/[0.07] rounded-2xl p-4">
              <div className="mb-3">
                <h2 className="text-[13px] font-semibold text-[#1D1D1F]">
                  Sample Presets
                </h2>
                <p className="text-[11px] text-[#6E6E73] mt-0.5">
                  Tap any template to inspect the 4-layer audit engine and mobile editor
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => loadSample('format-a', SAMPLE_FORMAT_A)}
                  className="min-h-[48px] text-left p-3.5 rounded-xl border border-black/[0.07] hover:border-black/25 hover:bg-[#F5F5F7]/60 transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="text-[10px] font-medium text-[#86868B]">
                      Format A · 90% / 88%
                    </div>
                    <div className="text-[12px] font-semibold text-[#1D1D1F] mt-0.5">
                      14/12 Agent Summary
                    </div>
                    <p className="text-[11px] text-[#6E6E73] mt-1 leading-relaxed">
                      5 sessions with subtotals, Old Balance, and Error Adjustments.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D1D1F]">
                    Load 14/12 Agent
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => loadSample('thinhnam', SAMPLE_FORMAT_B)}
                  className="min-h-[48px] text-left p-3.5 rounded-xl border border-black/[0.07] hover:border-black/25 hover:bg-[#F5F5F7]/60 transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="text-[10px] font-medium text-[#86868B]">
                      Format B · 90% / 85%
                    </div>
                    <div className="text-[12px] font-semibold text-[#1D1D1F] mt-0.5">
                      ThinhNam Time-Grouped
                    </div>
                    <p className="text-[11px] text-[#6E6E73] mt-1 leading-relaxed">
                      Time-slot rows, red win amounts, and nearest-100៛ rounding.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D1D1F]">
                    Load ThinhNam
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => loadSample('khmer', SAMPLE_KHMER_LOTTERY_DEC13)}
                  className="min-h-[48px] text-left p-3.5 rounded-xl border border-black/[0.07] hover:border-black/25 hover:bg-[#F5F5F7]/60 transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="text-[10px] font-medium text-[#86868B]">
                      Format B · 90% / 85%
                    </div>
                    <div className="text-[12px] font-semibold text-[#1D1D1F] mt-0.5">
                      ឆ្នោតខ្មែរ (13-Dec)
                    </div>
                    <p className="text-[11px] text-[#6E6E73] mt-1 leading-relaxed">
                      10:35, 01:00, and 06:00 slots with duplicate Code 671 preserved.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D1D1F]">
                    Load ឆ្នោតខ្មែរ
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => loadSample('vn', SAMPLE_FORMAT_C)}
                  className="min-h-[48px] text-left p-3.5 rounded-xl border border-black/[0.07] hover:border-black/25 hover:bg-[#F5F5F7]/60 transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="text-[10px] font-medium text-[#86868B]">
                      Format C · 90% / 84%
                    </div>
                    <div className="text-[12px] font-semibold text-[#1D1D1F] mt-0.5">
                      ឆ្នោតVN (Discrepancy)
                    </div>
                    <p className="text-[11px] text-[#6E6E73] mt-1 leading-relaxed">
                      Row សរុប checks, 84% 3D rate, and 10,000៛ discrepancy demo.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D1D1F]">
                    Load ឆ្នោតVN
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              </div>
            </section>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
            {/* Main Audit Viewport: First on mobile so Sticky Status Banner & Final Balance appear immediately */}
            <div className="order-1 xl:order-2 xl:col-span-8 space-y-4 sm:space-y-5">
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

            {/* Left Rail on Desktop / Below Ledger on Mobile: Printed Summary + Screenshots */}
            <div className="order-2 xl:order-1 xl:col-span-4 space-y-4 sm:space-y-5">
              <PrintedSummaryPanel
                report={report}
                audit={audit}
                activeRates={activeRates}
                onUpdatePrintedSummary={handleUpdatePrintedSummary}
                onUpdateGrandTotal={handleUpdateGrandTotal}
              />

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

              {report.extractionNotes && report.extractionNotes.length > 0 && (
                <section className="bg-white border border-black/[0.07] rounded-2xl p-4">
                  <h3 className="text-[12px] font-semibold text-[#1D1D1F] mb-1.5">
                    Extraction Notes
                  </h3>
                  <ul className="space-y-1 text-[11px] text-[#6E6E73] list-disc pl-4">
                    {report.extractionNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Sticky Bottom Action Bar on Mobile (< 640px) */}
      {report && audit && (
        <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-black/[0.08] px-4 pt-2.5 pb-safe px-safe">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleReVerify}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-semibold text-[#1D1D1F] bg-[#F5F5F7] border border-black/[0.08] rounded-xl active:bg-[#E8E8ED] transition-colors cursor-pointer"
            >
              {reverifiedFlash ? (
                <>
                  <Check className="w-4 h-4 text-emerald-700" />
                  <span>Verified</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Re-Verify</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleResetWorkspace}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-semibold text-white bg-[#1D1D1F] rounded-xl active:bg-[#333336] transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload New</span>
            </button>
          </div>
        </div>
      )}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        entries={historyEntries}
        activeHistoryId={activeHistoryId}
        hasUnsavedActiveReport={Boolean(report && audit && !activeHistoryId)}
        onClose={() => setIsHistoryOpen(false)}
        onSelectEntry={handleSelectHistoryEntry}
        onDeleteEntry={handleDeleteHistoryEntry}
        onClearAll={handleClearHistory}
        onSaveCurrentReport={persistActiveReportToHistory}
      />
    </div>
  );
}
