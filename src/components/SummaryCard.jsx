import { formatCurrency, formatLedgerBalance } from '../utils/calculations';

/**
 * Displays high-level delivery & ledger KPIs at the top of the dashboard:
 * Total Refills & Empties, Total Debit (-), Total Credit (+), and Net Balance.
 *
 * @param {Object} props
 * @param {{ name: string, rate: number } | null} props.customer
 * @param {{
 *   totalRefills: number,
 *   totalEmpties: number,
 *   totalDebit: number,
 *   totalCredit: number,
 *   netBalance: number,
 *   netBottleBalance: number
 * }} props.summary
 * @param {number} props.entryCount
 */
export default function SummaryCard({ customer, summary, entryCount }) {
  const {
    totalRefills,
    totalEmpties,
    totalDebit,
    totalCredit,
    netBalance,
    netBottleBalance,
  } = summary;

  const bottleBalanceText =
    netBottleBalance > 0
      ? `${netBottleBalance} bottles with customer`
      : netBottleBalance < 0
      ? `${Math.abs(netBottleBalance)} extra empties returned`
      : 'All bottles balanced';

  const stats = [
    {
      label: 'Total Refills / Empties',
      value: `${totalRefills.toLocaleString()} / ${totalEmpties.toLocaleString()}`,
      subtext: `${bottleBalanceText} (${entryCount} ${
        entryCount === 1 ? 'entry' : 'entries'
      })`,
      accent: 'text-sky-700 bg-sky-50 border-sky-200',
    },
    {
      label: 'Total Debit (-)',
      value: formatCurrency(totalDebit),
      subtext: customer
        ? `Rate: ${formatCurrency(customer.rate)}/bottle`
        : 'Total billed deliveries',
      accent: 'text-rose-700 bg-rose-50 border-rose-200',
    },
    {
      label: 'Total Credit (+)',
      value: formatCurrency(totalCredit),
      subtext: 'Payments received',
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      label: 'Net Balance',
      value: formatLedgerBalance(netBalance),
      subtext:
        netBalance > 0
          ? 'Amount receivable from customer'
          : netBalance < 0
          ? 'Advance credit balance'
          : 'Account settled',
      accent:
        'text-white bg-gradient-to-br from-cyan-600 to-blue-700 border-cyan-700',
      isPrimary: true,
    },
  ];

  return (
    <section aria-label="Delivery Summary" className="mb-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((item) => (
          <div
            key={item.label}
            className={`rounded-2xl border p-5 shadow-sm transition-shadow hover:shadow-md ${item.accent}`}
          >
            <p
              className={`text-xs font-semibold uppercase tracking-wider ${
                item.isPrimary ? 'text-cyan-100' : 'text-slate-500'
              }`}
            >
              {item.label}
            </p>
            <p
              className={`mt-2 text-2xl sm:text-3xl font-bold tracking-tight ${
                item.isPrimary ? 'text-white' : 'text-slate-900'
              }`}
            >
              {item.value}
            </p>
            <p
              className={`mt-1.5 text-xs font-medium ${
                item.isPrimary ? 'text-cyan-100' : 'text-slate-500'
              }`}
            >
              {item.subtext}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
