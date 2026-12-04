import { useState, useEffect } from 'react';
import {
  calculateDailyTotal,
  formatCurrency,
  formatLedgerBalance,
  getTodayDateString,
} from '../utils/calculations';

export default function DailyEntryForm({ customer, onAddEntry }) {
  const isLocked = !(customer && customer.name && customer.rate > 0);

  const [date, setDate] = useState(getTodayDateString);
  const [refills, setRefills] = useState('');
  const [emptyBottles, setEmptyBottles] = useState('0');
  const [amountPaid, setAmountPaid] = useState('');
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setRefills('');
    setEmptyBottles('0');
    setAmountPaid('');
    setErrors({});
  }, [customer?.id]);

  const previewDebit = !isLocked
    ? calculateDailyTotal(Number(refills) || 0, customer.rate)
    : 0;
  const previewCredit = Number(amountPaid) || 0;
  const previewNet = previewDebit - previewCredit;

  const validate = () => {
    const nextErrors = {};

    if (!date) {
      nextErrors.date = 'Please select a delivery date.';
    }

    if (refills === '' || refills === null) {
      nextErrors.refills = 'Refilled bottles count is required (enter 0 for payment-only entry).';
    } else {
      const refillsNum = Number(refills);
      if (Number.isNaN(refillsNum) || refillsNum < 0) {
        nextErrors.refills = 'Refills cannot be negative.';
      } else if (!Number.isInteger(refillsNum)) {
        nextErrors.refills = 'Please enter a whole number of bottles.';
      }
    }

    if (emptyBottles !== '') {
      const emptiesNum = Number(emptyBottles);
      if (Number.isNaN(emptiesNum) || emptiesNum < 0) {
        nextErrors.emptyBottles = 'Empty bottles returned cannot be negative.';
      } else if (!Number.isInteger(emptiesNum)) {
        nextErrors.emptyBottles = 'Please enter a whole number of bottles.';
      }
    }

    if (amountPaid !== '') {
      const paidNum = Number(amountPaid);
      if (Number.isNaN(paidNum) || paidNum < 0) {
        nextErrors.amountPaid = 'Amount paid cannot be negative.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isLocked || isSubmitting || !validate()) return;

    const refillCount = Number(refills);
    const emptyCount = emptyBottles === '' ? 0 : Number(emptyBottles);
    const paidAmount =
      amountPaid === '' ? 0 : Math.round(Number(amountPaid) * 100) / 100;

    setIsSubmitting(true);
    try {
      const saved = await onAddEntry({
        date,
        refills: refillCount,
        emptyBottles: emptyCount,
        rate: customer.rate,
        amountPaid: paidAmount,
        dailyTotal: calculateDailyTotal(refillCount, customer.rate),
      });

      if (saved !== false) {
        setRefills('');
        setEmptyBottles('0');
        setAmountPaid('');
        setErrors({});
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative">
      {isLocked && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <svg
            className="h-5 w-5 shrink-0 text-amber-600"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
            />
          </svg>
          <span>
            <strong>Daily entry is locked.</strong> Save a customer name and bottle rate above to start logging deliveries.
          </span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className={`space-y-4 ${
          isLocked ? 'opacity-60 pointer-events-none select-none' : ''
        }`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
          {/* Date Field */}
          <div>
            <label
              htmlFor="entry-date"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Delivery Date <span className="text-rose-500">*</span>
            </label>
            <input
              id="entry-date"
              type="date"
              disabled={isLocked}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
              }}
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition focus:outline-none focus:ring-2 ${
                errors.date
                  ? 'border-rose-400 focus:ring-rose-200'
                  : 'border-slate-300 focus:border-cyan-500 focus:ring-cyan-200'
              }`}
            />
            {errors.date && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.date}</p>
            )}
          </div>

          {/* Refills Field */}
          <div>
            <label
              htmlFor="refilled-bottles"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Refilled Bottles <span className="text-rose-500">*</span>
            </label>
            <input
              id="refilled-bottles"
              type="number"
              min="0"
              step="1"
              disabled={isLocked}
              value={refills}
              onChange={(e) => {
                setRefills(e.target.value);
                if (errors.refills) setErrors((prev) => ({ ...prev, refills: '' }));
              }}
              placeholder="e.g., 10"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition focus:outline-none focus:ring-2 ${
                errors.refills
                  ? 'border-rose-400 focus:ring-rose-200'
                  : 'border-slate-300 focus:border-cyan-500 focus:ring-cyan-200'
              }`}
            />
            {errors.refills && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.refills}</p>
            )}
          </div>

          {/* Empty Bottles Field */}
          <div>
            <label
              htmlFor="empty-bottles"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Empty Bottles Returned
            </label>
            <input
              id="empty-bottles"
              type="number"
              min="0"
              step="1"
              disabled={isLocked}
              value={emptyBottles}
              onChange={(e) => {
                setEmptyBottles(e.target.value);
                if (errors.emptyBottles)
                  setErrors((prev) => ({ ...prev, emptyBottles: '' }));
              }}
              placeholder="e.g., 8"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition focus:outline-none focus:ring-2 ${
                errors.emptyBottles
                  ? 'border-rose-400 focus:ring-rose-200'
                  : 'border-slate-300 focus:border-cyan-500 focus:ring-cyan-200'
              }`}
            />
            {errors.emptyBottles && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.emptyBottles}
              </p>
            )}
          </div>
        </div>

        {/* Amount Paid (Rs) below Empty Bottles + Live Balance Preview + Submit */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="sm:col-start-3">
            <label
              htmlFor="amount-paid"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Amount Paid (Rs){' '}
              <span className="text-xs font-normal text-slate-400">(Optional)</span>
            </label>
            <input
              id="amount-paid"
              type="number"
              min="0"
              step="1"
              disabled={isLocked}
              value={amountPaid}
              onChange={(e) => {
                setAmountPaid(e.target.value);
                if (errors.amountPaid)
                  setErrors((prev) => ({ ...prev, amountPaid: '' }));
              }}
              placeholder="e.g., 500 (or leave 0)"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition focus:outline-none focus:ring-2 ${
                errors.amountPaid
                  ? 'border-rose-400 focus:ring-rose-200'
                  : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-200'
              }`}
            />
            {errors.amountPaid && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.amountPaid}
              </p>
            )}
          </div>

          <div className="sm:col-start-1 sm:col-span-2 sm:row-start-1 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-cyan-100 bg-cyan-50/60 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span>
                Delivery Debit:{' '}
                <strong className="text-rose-700">
                  {formatCurrency(previewDebit)}
                </strong>
              </span>
              <span>
                Payment Credit:{' '}
                <strong className="text-emerald-700">
                  {formatCurrency(previewCredit)}
                </strong>
              </span>
              <span>
                Entry Net:{' '}
                <strong className="text-cyan-800">
                  {formatLedgerBalance(previewNet)}
                </strong>
              </span>
            </div>

            <button
              type="submit"
              disabled={isLocked || isSubmitting}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-cyan-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2.5}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4.5v15m7.5-7.5h-15"
                />
              </svg>
              {isSubmitting ? 'Saving...' : 'Add Entry'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
