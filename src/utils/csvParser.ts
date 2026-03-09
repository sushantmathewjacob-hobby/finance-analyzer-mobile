import type { RawTransaction, ColumnMapping } from '../types';
import { generateId } from './helpers';

// ---------------------------------------------------------------------------
// Header pattern matching — covers Chase, Bank of America, Wells Fargo, Citi,
// Capital One, Discover, USAA, Amex, US Bank, PNC, TD Bank, Schwab, Ally,
// UK banks (Barclays, HSBC, Lloyds, Monzo, Revolut), and generic exports.
// ---------------------------------------------------------------------------

const DATE_PATTERNS = [
  'transaction date', 'trans date', 'posting date', 'posted date',
  'settlement date', 'value date', 'trade date', 'effective date',
  'book date', 'process date', 'date posted', 'date of transaction',
  'date', 'trans. date',
];

const DESC_PATTERNS = [
  'description', 'transaction description', 'trans description',
  'memo', 'payee', 'merchant', 'merchant name', 'name',
  'details', 'narrative', 'particulars', 'reference',
  'original description', 'card member', 'payment detail',
];

const AMOUNT_PATTERNS = [
  'amount', 'transaction amount', 'trans amount', 'net amount',
  'payment amount', 'charge amount', 'value',
];

const DEBIT_PATTERNS = [
  'debit', 'debit amount', 'withdrawal', 'withdrawals',
  'money out', 'charges', 'paid out', 'expenses',
];

const CREDIT_PATTERNS = [
  'credit', 'credit amount', 'deposit', 'deposits',
  'money in', 'payments', 'paid in', 'income',
];

const CATEGORY_PATTERNS = [
  'category', 'transaction category', 'spending category',
  'type', 'transaction type', 'trans type',
];

// ---------------------------------------------------------------------------
// Column detection — exact match first, then substring match
// ---------------------------------------------------------------------------

function detectColumnMapping(headers: string[]): ColumnMapping {
  const normalized = headers.map(h => h.toLowerCase().trim());

  const findColumn = (patterns: string[]): string | undefined => {
    // Pass 1: exact match
    for (const pattern of patterns) {
      const idx = normalized.findIndex(h => h === pattern);
      if (idx !== -1) return headers[idx];
    }
    // Pass 2: substring match
    for (const pattern of patterns) {
      const idx = normalized.findIndex(h => h.includes(pattern));
      if (idx !== -1) return headers[idx];
    }
    return undefined;
  };

  const dateColumn = findColumn(DATE_PATTERNS);
  const descriptionColumn = findColumn(DESC_PATTERNS);
  const amountColumn = findColumn(AMOUNT_PATTERNS);
  const debitColumn = findColumn(DEBIT_PATTERNS);
  const creditColumn = findColumn(CREDIT_PATTERNS);
  const categoryColumn = findColumn(CATEGORY_PATTERNS);

  if (!dateColumn) {
    throw new Error(
      'Could not detect a date column. Expected headers like: Date, Transaction Date, Posting Date, Value Date'
    );
  }
  if (!descriptionColumn) {
    throw new Error(
      'Could not detect a description column. Expected headers like: Description, Memo, Payee, Merchant, Details, Narrative'
    );
  }
  if (!amountColumn && !debitColumn) {
    throw new Error(
      'Could not detect an amount column. Expected: Amount, Debit/Credit, Withdrawal/Deposit, Money Out/Money In'
    );
  }

  return {
    dateColumn,
    descriptionColumn,
    amountColumn: amountColumn || '',
    debitColumn,
    creditColumn,
    categoryColumn,
  };
}

// ---------------------------------------------------------------------------
// Amount parsing — handles currency symbols, accounting notation, DR/CR
// suffixes, and sign conventions
// ---------------------------------------------------------------------------

function stripCurrency(raw: string): string {
  return raw
    .replace(/[£€¥₹₩₽₺₴₿$]/g, '')
    .replace(/\b(USD|CAD|GBP|EUR|AUD|NZD|CHF|JPY|INR|CNY|HKD|SGD|SEK|NOK|DKK|ZAR|BRL|MXN)\b/gi, '')
    .replace(/,/g, '')
    .trim();
}

function parseAmountString(raw: string): number {
  if (!raw || !raw.trim()) return 0;

  let str = raw.trim();
  let sign = 1;

  // Accounting notation: (123.45) means negative
  const parenMatch = str.match(/^\((.+)\)$/);
  if (parenMatch) {
    str = parenMatch[1];
    sign = -1;
  }

  // DR/CR suffix (common in UK/Indian bank statements)
  if (/\s*DR\.?\s*$/i.test(str)) {
    str = str.replace(/\s*DR\.?\s*$/i, '');
    sign = -1;
  } else if (/\s*CR\.?\s*$/i.test(str)) {
    str = str.replace(/\s*CR\.?\s*$/i, '');
    sign = 1;
  }

  // Leading minus
  if (str.startsWith('-')) {
    sign *= -1;
    str = str.slice(1);
  }

  str = stripCurrency(str);
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num * sign;
}

function parseAmount(row: Record<string, string>, mapping: ColumnMapping): number {
  if (mapping.amountColumn) {
    return parseAmountString(row[mapping.amountColumn] || '');
  }

  // Separate debit/credit columns
  const debit = Math.abs(parseAmountString(row[mapping.debitColumn ?? ''] || ''));
  const credit = Math.abs(parseAmountString(row[mapping.creditColumn ?? ''] || ''));

  if (debit > 0) return -debit;
  if (credit > 0) return credit;
  return 0;
}

// ---------------------------------------------------------------------------
// Date parsing — US (MM/DD/YYYY), ISO (YYYY-MM-DD), UK/EU (DD/MM/YYYY),
// named months, 2-digit years, various separators
// ---------------------------------------------------------------------------

function parseDate(dateStr: string): Date | null {
  const cleaned = dateStr.trim();
  if (!cleaned) return null;

  // ISO format: YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = cleaned.match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch.map(Number);
    const date = new Date(y, m - 1, d);
    if (!isNaN(date.getTime())) return date;
  }

  // Two-or-four-digit year: M/D/Y or D/M/Y
  const parts = cleaned.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (parts) {
    let [, a, b, c] = parts.map(Number);
    if (c < 100) c += c < 50 ? 2000 : 1900;

    // Disambiguate MM/DD vs DD/MM
    if (a > 12 && b <= 12) {
      // a must be day → DD/MM/YYYY
      const date = new Date(c, b - 1, a);
      if (!isNaN(date.getTime())) return date;
    }
    if (b > 12 && a <= 12) {
      // b must be day → MM/DD/YYYY
      const date = new Date(c, a - 1, b);
      if (!isNaN(date.getTime())) return date;
    }
    // Both ≤ 12: assume MM/DD/YYYY (US convention)
    if (a <= 12 && b <= 12) {
      const date = new Date(c, a - 1, b);
      if (!isNaN(date.getTime())) return date;
    }
  }

  // Named month formats: "Jan 15, 2025", "15 Jan 2025", "January 15 2025"
  const namedMonth = new Date(cleaned);
  if (!isNaN(namedMonth.getTime())) {
    const year = namedMonth.getFullYear();
    if (year >= 1990 && year <= 2100) return namedMonth;
  }

  return null;
}

// ---------------------------------------------------------------------------
// Preamble stripping — banks often prepend account summaries, disclaimers,
// or blank lines before the actual CSV data
// ---------------------------------------------------------------------------

const HEADER_KEYWORDS = [
  'date', 'amount', 'description', 'debit', 'credit', 'memo',
  'payee', 'merchant', 'withdrawal', 'deposit', 'narrative',
  'transaction', 'details', 'posting',
];

function looksLikeHeader(line: string): boolean {
  const lower = line.toLowerCase();
  let matches = 0;
  for (const kw of HEADER_KEYWORDS) {
    if (lower.includes(kw)) matches++;
  }
  return matches >= 2;
}

function stripPreamble(text: string): string {
  const lines = text.split(/\r?\n/);

  const firstNonEmpty = lines.findIndex(l => l.trim().length > 0);
  if (firstNonEmpty < 0) return text;

  if (looksLikeHeader(lines[firstNonEmpty])) {
    return lines.slice(firstNonEmpty).join('\n');
  }

  // Scan first 20 lines for a header row
  const limit = Math.min(lines.length, 20);
  for (let i = 1; i < limit; i++) {
    if (looksLikeHeader(lines[i])) {
      return lines.slice(i).join('\n');
    }
  }

  return text;
}

// ---------------------------------------------------------------------------
// Sign convention detection
// ---------------------------------------------------------------------------

function detectAndFixSignConvention(transactions: RawTransaction[], accountType: 'card' | 'bank'): RawTransaction[] {
  if (transactions.length === 0) return transactions;

  // 1. Fix trailing negative signs in description (common in some bank exports)
  // "PAYMENT -", amount 500  -> amount -500
  const fixedTrailing = transactions.map(t => {
    if (t.description.trim().endsWith('-') && t.amount > 0) {
      return {
        ...t,
        description: t.description.replace(/-$/, '').trim(),
        amount: -t.amount
      };
    }
    return t;
  });

  // 2. Account Type specific logic

  // BANK: Typically Expenses are Negative, Income is Positive.
  // We want to KEEP it that way (Aggregator expects negative for spend).
  if (accountType === 'bank') {
    return fixedTrailing;
  }

  // CARD: Typically Expenses are Positive, Payments are Negative.
  // We want to FLIP Expenses to Negative for the Aggregator.
  // Strategy: If majority (>50%) are positive, we assume they are expenses and flip everything.
  const positiveCount = fixedTrailing.filter(t => t.amount > 0).length;
  const negativeCount = fixedTrailing.filter(t => t.amount < 0).length;
  const total = positiveCount + negativeCount;

  if (total > 0 && positiveCount / total > 0.5) {
    return fixedTrailing.map(t => ({ ...t, amount: -t.amount }));
  }

  return fixedTrailing;
}

// ---------------------------------------------------------------------------
// Description cleanup — normalize merchant names for better categorization
// ---------------------------------------------------------------------------

function cleanDescription(desc: string): string {
  let cleaned = desc;
  cleaned = cleaned.replace(/\s+REF[:\s]*\S+$/i, '');
  cleaned = cleaned.replace(/\s+ending\s+in\s+\d+$/i, '');
  cleaned = cleaned.replace(/^(Purchase|POS|POS Purchase|Debit Card|Visa|Mastercard)\s*[-–—]\s*/i, '');
  cleaned = cleaned.replace(/\s{2,}/g, ' ').trim();
  return cleaned;
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++; // skip escaped quote
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
  }
  result.push(current);
  return result;
}

export async function parseCSVFile(rawText: string, accountType: 'card' | 'bank'): Promise<RawTransaction[]> {
  try {
    const cleanedText = stripPreamble(rawText);
    const lines = cleanedText.split(/\r?\n/).filter(l => l.trim().length > 0);

    if (lines.length === 0) {
      throw new Error('CSV appears to have no headers or data.');
    }

    const headers = parseCSVLine(lines[0]);
    const validHeaders = headers.map(h => h.trim());
    const mapping = detectColumnMapping(validHeaders);

    const transactions: RawTransaction[] = [];

    for (let i = 1; i < lines.length; i++) {
      const rowArr = parseCSVLine(lines[i]);
      if (rowArr.every(v => !v || !v.trim())) continue;

      const row: Record<string, string> = {};
      for (let j = 0; j < validHeaders.length; j++) {
        row[validHeaders[j]] = rowArr[j] || '';
      }

      const dateStr = row[mapping.dateColumn];
      if (!dateStr || !dateStr.trim()) continue;

      const date = parseDate(dateStr);
      if (!date) continue;

      const amount = parseAmount(row, mapping);

      let description = (row[mapping.descriptionColumn] || '').trim();
      if (!description) continue;

      description = cleanDescription(description);

      const category = mapping.categoryColumn
        ? (row[mapping.categoryColumn] || '').trim() || undefined
        : undefined;

      transactions.push({
        id: generateId(),
        date: date.toISOString(),
        description,
        amount,
        category,
      });
    }

    if (transactions.length === 0) {
      throw new Error(
        'No valid transactions found. Check that your CSV has recognizable column headers (Date, Description, Amount) and contains transaction data.'
      );
    }

    return detectAndFixSignConvention(transactions, accountType);
  } catch (err: any) {
    throw new Error(`CSV parsing failed: ${err.message}`);
  }
}

// ---------------------------------------------------------------------------
// CSV export — convert transactions to standardized Date,Description,Amount
// ---------------------------------------------------------------------------

export function transactionsToCSV(transactions: RawTransaction[]): string {
  const header = 'Date,Description,Amount';
  const rows = transactions.map(tx => {
    const date = formatDateForCSV(tx.date);
    const desc = escapeCSVField(tx.description);
    const amount = tx.amount.toFixed(2);
    return `${date},${desc},${amount}`;
  });
  return [header, ...rows].join('\n');
}

function formatDateForCSV(isoDate: string): string {
  const d = new Date(isoDate);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

function escapeCSVField(field: string): string {
  if (field.includes(',') || field.includes('"') || field.includes('\n')) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}
