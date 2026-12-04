import { useState, useEffect } from 'react';
import { formatCurrency } from '../utils/calculations';

export default function CustomerSetup({
  customer,
  onSaveCustomer,
  onResetCustomer,
  onCancelNew,
  isNew,
}) {
  const isConfigured = Boolean(customer && customer.name && customer.rate > 0);

  const [isEditing, setIsEditing] = useState(isNew || !isConfigured);
  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [rate, setRate] = useState(customer?.rate ? String(customer.rate) : '');
  const [errors, setErrors] = useState({});
  const [confirmReset, setConfirmReset] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync form when customer changes or isNew changes
  useEffect(() => {
    if (isNew) {
      setName('');
      setPhone('');
      setRate('');
      setIsEditing(true);
    } else if (customer && customer.name) {
      setName(customer.name);
      setPhone(customer.phone || '');
      setRate(String(customer.rate));
      setIsEditing(false);
    }
    setErrors({});
    setConfirmReset(false);
  }, [customer, isNew]);

  const validate = () => {
    const nextErrors = {};
    const trimmedName = name.trim();
    const numericRate = Number(rate);

    if (!trimmedName) nextErrors.name = 'Customer name is required.';
    else if (trimmedName.length < 2)
      nextErrors.name = 'Please enter at least 2 characters.';

    if (rate === '' || rate === null)
      nextErrors.rate = 'Rate per bottle is required.';
    else if (Number.isNaN(numericRate) || numericRate <= 0)
      nextErrors.rate = 'Rate must be greater than 0.';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const saved = await onSaveCustomer({
        name: name.trim(),
        phone: phone.trim(),
        rate: Math.round(Number(rate) * 100) / 100,
      });
      if (saved !== false) {
        setIsEditing(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelEdit = () => {
    if (isNew) {
      setName('');
      setPhone('');
      setRate('');
      setErrors({});
      if (onCancelNew) {
        onCancelNew();
      } else {
        onSaveCustomer(null);
      }
      return;
    }
    if (!isConfigured) return;
    setName(customer.name);
    setPhone(customer.phone || '');
    setRate(String(customer.rate));
    setErrors({});
    setIsEditing(false);
  };

  const handleReset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setIsSubmitting(true);
    try {
      await onResetCustomer();
      setConfirmReset(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-cyan-200 bg-white/95 shadow-sm overflow-hidden">
      <div className="border-b border-cyan-100 bg-gradient-to-r from-cyan-50 to-sky-50 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-600 text-white shadow-sm">
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
              />
            </svg>
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {isNew ? 'Add New Customer' : 'Customer & Rate Setup'}
            </h2>
            <p className="text-xs text-slate-500">
              {isNew
                ? 'Enter details to create a new customer ledger'
                : 'Manage customer contact details and refill rate'}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            isConfigured && !isNew
              ? 'bg-teal-100 text-teal-800'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isConfigured && !isNew ? 'bg-teal-500' : 'bg-amber-500'
            }`}
          />
          {isNew ? 'New Entry' : isConfigured ? 'Active Customer' : 'Setup Required'}
        </span>
      </div>

      <div className="p-6">
        {!isEditing && isConfigured && !isNew ? (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 flex-1">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Customer Name
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900">
                  {customer.name}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Phone Number
                </p>
                <p className="mt-1 text-base font-medium text-slate-700">
                  {customer.phone ? customer.phone : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Rate per Bottle Refill
                </p>
                <p className="mt-1 text-lg font-semibold text-cyan-700">
                  {formatCurrency(customer.rate)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center justify-center rounded-xl border border-cyan-300 bg-cyan-50 px-4 py-2 text-sm font-medium text-cyan-800 transition hover:bg-cyan-100"
              >
                Edit Setup
              </button>

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-xl bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  Delete Customer
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="customer-name"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Customer Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="customer-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors({ ...errors, name: '' });
                  }}
                  placeholder="e.g., Ali Khan"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition focus:outline-none focus:ring-2 ${
                    errors.name
                      ? 'border-rose-400 focus:ring-rose-200'
                      : 'border-slate-300 focus:border-cyan-500 focus:ring-cyan-200'
                  }`}
                />
                {errors.name && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="customer-phone"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Phone Number <span className="text-xs text-slate-400">(Optional)</span>
                </label>
                <input
                  id="customer-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g., 0300-1234567"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-200"
                />
              </div>

              <div>
                <label
                  htmlFor="customer-rate"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Rate per Bottle Refill (Rs) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="customer-rate"
                  type="number"
                  step="1"
                  min="1"
                  value={rate}
                  onChange={(e) => {
                    setRate(e.target.value);
                    if (errors.rate) setErrors({ ...errors, rate: '' });
                  }}
                  placeholder="e.g., 150"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition focus:outline-none focus:ring-2 ${
                    errors.rate
                      ? 'border-rose-400 focus:ring-rose-200'
                      : 'border-slate-300 focus:border-cyan-500 focus:ring-cyan-200'
                  }`}
                />
                {errors.rate && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">
                    {errors.rate}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              {(isConfigured || isNew) && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting
                  ? 'Saving...'
                  : isNew
                  ? 'Create Customer'
                  : 'Update Customer & Rate'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
