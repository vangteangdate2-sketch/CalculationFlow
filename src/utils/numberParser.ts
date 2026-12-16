/**
 * Strict number parsing for Khmer & Vietnamese lottery reports.
 * Handles Riel (៛), USD ($), commas, whitespace, and periods used as
 * thousand separators in red win cells (e.g. "6.000៛" -> 6000).
 */
export function parseRielAmount(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? Math.round(raw) : 0;
  }
  if (typeof raw !== 'string') {
    return 0;
  }

  let cleaned = raw.trim();
  if (!cleaned || cleaned === '-' || cleaned === '—' || cleaned === 'N/A') {
    return 0;
  }

  // Strip currency symbols and spaces
  cleaned = cleaned.replace(/[៛$₫\s]/g, '');

  // Handle parentheses negative format e.g. (50,000)
  let isNegative = false;
  if (cleaned.startsWith('(') && cleaned.endsWith(')')) {
    isNegative = true;
    cleaned = cleaned.slice(1, -1);
  }
  if (cleaned.startsWith('-')) {
    isNegative = true;
    cleaned = cleaned.slice(1);
  } else if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1);
  }

  // Remove commas
  cleaned = cleaned.replace(/,/g, '');

  // Handle dots used as thousand separators (e.g. "6.000", "1.250.000", "12.000")
  // In Khmer/Vietnamese Riel reports, dots followed by 3 digits are thousand separators.
  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, '');
  } else if ((cleaned.match(/\./g) || []).length > 1) {
    cleaned = cleaned.replace(/\./g, '');
  }

  // Strip any remaining non-numeric chars except decimal dot
  cleaned = cleaned.replace(/[^0-9.]/g, '');
  if (!cleaned) {
    return 0;
  }

  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) {
    return 0;
  }

  const rounded = Math.round(parsed);
  return isNegative ? -rounded : rounded;
}

/**
 * Parses commission percentage (e.g. "90.00%", "84%", "85") or payout multiplier (e.g. "*90", "x800", "800").
 */
export function parseRateValue(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : fallback;
  }
  if (typeof raw !== 'string') {
    return fallback;
  }

  const cleaned = raw
    .trim()
    .replace(/[%*x×\s,]/gi, '');
  if (!cleaned) {
    return fallback;
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function formatRiel(value: number, showSign = false): string {
  const rounded = Math.round(value);
  const absFormatted = Math.abs(rounded).toLocaleString('en-US');
  if (rounded < 0) {
    return `-${absFormatted}៛`;
  }
  if (showSign && rounded > 0) {
    return `+${absFormatted}៛`;
  }
  return `${absFormatted}៛`;
}

export function formatPlainNumber(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}
