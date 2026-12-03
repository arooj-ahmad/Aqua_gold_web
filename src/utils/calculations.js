/**
 * Formats a numeric value in PKR style: "Rs X,XXX" (or up to 2 decimals when fractional).
 *
 * @param {number} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  const numeric = Number(amount);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  const sign = safe < 0 ? '-' : '';
  const absFormatted = Math.abs(safe).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${sign}Rs ${absFormatted}`;
}

/**
 * Formats a ledger balance with dr/cr suffix (e.g., "Rs 1,500 dr" or "Rs 200 cr").
 *
 * @param {number} balance
 * @returns {string}
 */
export function formatLedgerBalance(balance) {
  const numeric = Math.round((Number(balance) || 0) * 100) / 100;
  if (numeric > 0) {
    return `${formatCurrency(numeric)} dr`;
  }
  if (numeric < 0) {
    return `${formatCurrency(Math.abs(numeric))} cr`;
  }
  return 'Rs 0';
}

/**
 * Calculates the daily delivery total (Debit) for a single entry.
 * Formula: refilled bottles * rate per bottle
 *
 * @param {number} refills
 * @param {number} rate
 * @returns {number}
 */
export function calculateDailyTotal(refills, rate) {
  const safeRefills = Number(refills) || 0;
  const safeRate = Number(rate) || 0;
  return Math.round(safeRefills * safeRate * 100) / 100;
}

/**
 * Returns the empty bottle count for an entry, supporting both `emptyBottles`
 * and legacy `empties` field names.
 *
 * @param {{ emptyBottles?: number, empties?: number }} entry
 * @returns {number}
 */
export function getEntryEmptyCount(entry) {
  return Number(entry?.emptyBottles ?? entry?.empties) || 0;
}

/**
 * Returns the payment amount (Credit) for an entry, defaulting to 0.
 *
 * @param {{ amountPaid?: number }} entry
 * @returns {number}
 */
export function getEntryAmountPaid(entry) {
  return Math.round((Number(entry?.amountPaid) || 0) * 100) / 100;
}

/**
 * Sorts entries chronologically (oldest first) and computes each row's
 * Debit, Credit, and Running Balance.
 *
 * @param {Array} entries
 * @returns {Array}
 */
export function buildLedgerEntries(entries = []) {
  const chronological = [...entries].sort((a, b) => {
    const dateCompare = (a.date || '').localeCompare(b.date || '');
    if (dateCompare !== 0) return dateCompare;
    return (a.createdAt || 0) - (b.createdAt || 0);
  });

  let runningBalance = 0;

  return chronological.map((entry, index) => {
    const refills = Number(entry.refills) || 0;
    const emptyBottles = getEntryEmptyCount(entry);
    const rate = Number(entry.rate) || 0;
    const debit =
      typeof entry.dailyTotal === 'number'
        ? Math.round(entry.dailyTotal * 100) / 100
        : calculateDailyTotal(refills, rate);
    const credit = getEntryAmountPaid(entry);
    const netEntry = Math.round((debit - credit) * 100) / 100;

    runningBalance = Math.round((runningBalance + debit - credit) * 100) / 100;

    return {
      ...entry,
      index: index + 1,
      refills,
      emptyBottles,
      rate,
      debit,
      credit,
      netEntry,
      runningBalance,
    };
  });
}

/**
 * Aggregates bottle and financial ledger totals across all logged entries.
 *
 * @param {Array} entries
 * @returns {{
 *   totalRefills: number,
 *   totalEmpties: number,
 *   totalDebit: number,
 *   totalCredit: number,
 *   grandTotal: number,
 *   netBalance: number,
 *   netBottleBalance: number
 * }}
 */
export function calculateSummary(entries = []) {
  const totals = entries.reduce(
    (acc, entry) => {
      const refills = Number(entry.refills) || 0;
      const empties = getEntryEmptyCount(entry);
      const debit =
        typeof entry.dailyTotal === 'number'
          ? entry.dailyTotal
          : calculateDailyTotal(refills, entry.rate);
      const credit = getEntryAmountPaid(entry);

      acc.totalRefills += refills;
      acc.totalEmpties += empties;
      acc.totalDebit += debit;
      acc.totalCredit += credit;
      return acc;
    },
    { totalRefills: 0, totalEmpties: 0, totalDebit: 0, totalCredit: 0 }
  );

  const totalDebit = Math.round(totals.totalDebit * 100) / 100;
  const totalCredit = Math.round(totals.totalCredit * 100) / 100;

  return {
    totalRefills: totals.totalRefills,
    totalEmpties: totals.totalEmpties,
    totalDebit,
    totalCredit,
    grandTotal: totalDebit,
    netBalance: Math.round((totalDebit - totalCredit) * 100) / 100,
    netBottleBalance: totals.totalRefills - totals.totalEmpties,
  };
}

/**
 * Returns today's local date formatted as YYYY-MM-DD for HTML date inputs.
 *
 * @returns {string}
 */
export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a YYYY-MM-DD string into a readable local date (e.g., Dec 3, 2026).
 *
 * @param {string} dateStr
 * @returns {string}
 */
export function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  const localDate = new Date(year, month - 1, day);
  return localDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Formats a YYYY-MM-DD string into "DD MMM YY" (e.g., "09 Aug 26") for PDF statements.
 *
 * @param {string} dateStr
 * @returns {string}
 */
export function formatPdfDate(dateStr) {
  if (!dateStr) return '-';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  const dd = String(day).padStart(2, '0');
  const mmm = SHORT_MONTHS[month - 1] || '';
  const yy = String(year).slice(-2);
  return `${dd} ${mmm} ${yy}`;
}
