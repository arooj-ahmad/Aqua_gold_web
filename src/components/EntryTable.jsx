import { useState, useEffect, useMemo } from 'react';
import {
  buildLedgerEntries,
  formatCurrency,
  formatDisplayDate,
  formatLedgerBalance,
} from '../utils/calculations';
import { generateCustomerPdfStatement } from '../utils/pdfGenerator';

/**
 * Displays all logged daily refill, empty return, payment, and running balance
 * records for the active customer, plus PDF statement download and clear-all actions.
 *
 * @param {Object} props
 * @param {Array} props.entries
 * @param {{
 *   totalRefills: number,
 *   totalEmpties: number,
 *   totalDebit: number,
 *   totalCredit: number,
 *   netBalance: number
 * }} props.summary
 * @param {Function} props.onDeleteEntry
 * @param {Function} props.onClearAll
 * @param {{ id: string, name: string, phone?: string, rate: number } | null} props.customer
 */
export default function EntryTable({
  entries,
  summary,
  onDeleteEntry,
  onClearAll,
  customer,
}) {
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setConfirmClear(false);
  }, [customer?.id]);

  // Compute running balance chronologically, then show newest rows at the top
  const displayEntries = useMemo(() => {
    const ledger = buildLedgerEntries(entries);
    return [...ledger].reverse();
  }, [entries]);

  const handleClearClick = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    await onClearAll();
    setConfirmClear(false);
  };

  const handleDownloadPdf = () => {
    if (!customer || entries.length === 0) return;
    generateCustomerPdfStatement({ customer, entries });
  };

  return (
    <div className="mt-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Daily Ledger Records
          </h3>
          <p className="text-xs text-slate-500">
            Running balance updates automatically from deliveries (Debit) and payments (Credit)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={!customer || entries.length === 0}
            title={
              entries.length === 0
                ? 'Add at least one entry to download statement'
                : `Download ${customer?.name || 'customer'} PDF statement`
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-cyan-700 hover:to-teal-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
              />
            </svg>
            Download PDF Statement
          </button>

          {entries.length > 0 && (
            <>
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={handleClearClick}
                    className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    Confirm Clear All ({entries.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleClearClick}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-400"
                >
                  Clear All
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-cyan-200 bg-cyan-50/40 px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cyan-100 text-cyan-600">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3.75c-2.5 3.6-6 7.05-6 10.5a6 6 0 1012 0c0-3.45-3.5-6.9-6-10.5z"
              />
            </svg>
          </div>
          <h4 className="mt-3 text-sm font-semibold text-slate-800">
            No delivery or payment entries logged yet
          </h4>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Enter refilled bottles, empty returns, and any payment received above to build this customer&apos;s statement.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-cyan-100 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-cyan-100 text-left text-sm">
            <thead className="bg-gradient-to-r from-cyan-50 to-sky-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th scope="col" className="px-3.5 py-3.5 text-center">
                  #
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Date
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Refills
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Empties
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Rate
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Debit (-)
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Credit (+)
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Balance
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {displayEntries.map((entry) => (
                <tr
                  key={entry.id}
                  className="transition-colors hover:bg-cyan-50/40"
                >
                  <td className="whitespace-nowrap px-3.5 py-3.5 text-center text-xs font-medium text-slate-400">
                    {entry.index}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
                    {formatDisplayDate(entry.date)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-sky-700">
                    {entry.refills}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium text-teal-700">
                    {entry.emptyBottles}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right text-slate-600">
                    {formatCurrency(entry.rate)}
                  </td>
                  <td className="whitespace-nowrap bg-rose-50/70 px-4 py-3.5 text-right font-semibold text-rose-700">
                    {entry.debit > 0 ? formatCurrency(entry.debit) : '—'}
                  </td>
                  <td className="whitespace-nowrap bg-emerald-50/70 px-4 py-3.5 text-right font-semibold text-emerald-700">
                    {entry.credit > 0 ? formatCurrency(entry.credit) : '—'}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3.5 text-right font-bold ${
                      entry.runningBalance > 0
                        ? 'text-amber-700'
                        : entry.runningBalance < 0
                        ? 'text-teal-700'
                        : 'text-slate-700'
                    }`}
                  >
                    {formatLedgerBalance(entry.runningBalance)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete entry for ${formatDisplayDate(entry.date)}`}
                      className="inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-400"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-cyan-200 bg-cyan-50/70 font-semibold text-slate-900">
              <tr>
                <td
                  colSpan={2}
                  className="px-4 py-3.5 text-xs uppercase tracking-wider text-slate-600"
                >
                  Totals ({entries.length}{' '}
                  {entries.length === 1 ? 'record' : 'records'})
                </td>
                <td className="px-4 py-3.5 text-right text-sky-800">
                  {summary.totalRefills}
                </td>
                <td className="px-4 py-3.5 text-right text-teal-800">
                  {summary.totalEmpties}
                </td>
                <td className="px-4 py-3.5 text-right text-slate-400">—</td>
                <td className="px-4 py-3.5 text-right text-rose-700">
                  {formatCurrency(summary.totalDebit)}
                </td>
                <td className="px-4 py-3.5 text-right text-emerald-700">
                  {formatCurrency(summary.totalCredit)}
                </td>
                <td className="px-4 py-3.5 text-right text-cyan-900 text-base">
                  {formatLedgerBalance(summary.netBalance)}
                </td>
                <td className="px-4 py-3.5" />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
