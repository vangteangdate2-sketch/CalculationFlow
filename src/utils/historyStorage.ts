import type {
  AuditSummary,
  ExtractedReport,
  ReportRates,
  RoundingMode,
  SavedReportEntry,
} from '../types/report.ts';

const STORAGE_KEY = 'ledgerverify_report_history_v1';
const MAX_ENTRIES = 50;

function isValidEntry(value: unknown): value is SavedReportEntry {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<SavedReportEntry>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.savedAt === 'string' &&
    typeof candidate.updatedAt === 'string' &&
    Boolean(candidate.report) &&
    Array.isArray(candidate.report?.rows) &&
    Boolean(candidate.activeRates)
  );
}

export function loadReportHistory(): SavedReportEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidEntry);
  } catch {
    return [];
  }
}

export function saveReportHistory(entries: SavedReportEntry[]): SavedReportEntry[] {
  const capped = entries.slice(0, MAX_ENTRIES);
  if (typeof window === 'undefined') return capped;

  let next = [...capped];
  while (next.length >= 0) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    } catch {
      if (next.length === 0) {
        return [];
      }
      // Trim oldest entries if storage quota is tight
      next = next.slice(0, Math.max(0, next.length - 1));
    }
  }
  return [];
}

export function buildSavedReportEntry(params: {
  id?: string;
  savedAt?: string;
  source: 'scan' | 'sample';
  report: ExtractedReport;
  activeRates: ReportRates;
  roundingMode: RoundingMode;
  audit: AuditSummary;
}): SavedReportEntry {
  const now = new Date().toISOString();
  return {
    id:
      params.id ??
      `rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    savedAt: params.savedAt ?? now,
    updatedAt: now,
    source: params.source,
    report: JSON.parse(JSON.stringify(params.report)) as ExtractedReport,
    activeRates: { ...params.activeRates },
    roundingMode: params.roundingMode,
    allVerified: params.audit.allVerified,
    headlineDiffRiel: params.audit.headlineDiffRiel,
    printedFinalBalance: params.audit.layer4.printedFinalBalance,
    computedFinalBalance: params.audit.layer4.computedFinalBalance,
    rowCount: params.report.rows.length,
  };
}

export function upsertReportEntry(
  entries: SavedReportEntry[],
  entry: SavedReportEntry
): SavedReportEntry[] {
  const existingIdx = entries.findIndex((item) => item.id === entry.id);
  let next: SavedReportEntry[];
  if (existingIdx >= 0) {
    const preservedSavedAt = entries[existingIdx].savedAt;
    const updated: SavedReportEntry = {
      ...entry,
      savedAt: preservedSavedAt,
    };
    next = [updated, ...entries.filter((item) => item.id !== entry.id)];
  } else {
    next = [entry, ...entries];
  }
  return saveReportHistory(next);
}

export function deleteReportEntry(
  entries: SavedReportEntry[],
  id: string
): SavedReportEntry[] {
  const next = entries.filter((item) => item.id !== id);
  return saveReportHistory(next);
}

export function clearReportHistory(): SavedReportEntry[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
  return [];
}
