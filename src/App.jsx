import { useMemo, useState, useEffect, useCallback } from 'react';
import { useLocalStorage } from './hooks/useLocalStorage';
import { isSupabaseConfigured } from './lib/supabaseClient';
import {
  fetchCustomersWithEntries,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  createEntry,
  deleteEntry,
  clearCustomerEntries,
} from './services/ledgerService';
import { calculateSummary } from './utils/calculations';
import { generateCustomerPdfStatement } from './utils/pdfGenerator';
import SummaryCard from './components/SummaryCard';
import CustomerSetup from './components/CustomerSetup';
import DailyEntryForm from './components/DailyEntryForm';
import EntryTable from './components/EntryTable';

const ACTIVE_ID_KEY = 'water_plant_active_id_v2';

export default function App() {
  const [customers, setCustomers] = useState([]);
  const [activeCustomerId, setActiveCustomerId] = useLocalStorage(
    ACTIVE_ID_KEY,
    null
  );
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [errorMessage, setErrorMessage] = useState('');

  const loadData = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMessage('');
    try {
      const loadedCustomers = await fetchCustomersWithEntries();
      setCustomers(loadedCustomers);
    } catch (error) {
      console.error('Failed to load data from Supabase:', error);
      setErrorMessage(
        error?.message || 'Unable to connect to Supabase PostgreSQL database.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeCustomer = useMemo(() => {
    return customers.find((c) => c.id === activeCustomerId) || null;
  }, [customers, activeCustomerId]);

  // Keep an active customer selected if customers exist and user is not adding a new one
  useEffect(() => {
    if (!isLoading && !isAddingNew && !activeCustomer && customers.length > 0) {
      setActiveCustomerId(customers[0].id);
    }
  }, [isLoading, isAddingNew, activeCustomer, customers, setActiveCustomerId]);

  const activeEntries = activeCustomer?.entries || [];
  const summary = useMemo(() => calculateSummary(activeEntries), [activeEntries]);

  const handleCancelNew = () => {
    setIsAddingNew(false);
    if (!activeCustomerId && customers.length > 0) {
      setActiveCustomerId(customers[0].id);
    }
  };

  const handleSaveCustomer = async (customerData) => {
    if (!customerData) {
      handleCancelNew();
      return true;
    }

    setErrorMessage('');
    try {
      if (activeCustomer && !isAddingNew) {
        const updated = await updateCustomer(activeCustomer.id, customerData);
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === activeCustomer.id
              ? { ...c, name: updated.name, phone: updated.phone, rate: updated.rate }
              : c
          )
        );
      } else {
        const created = await createCustomer(customerData);
        setCustomers((prev) => [...prev, created]);
        setActiveCustomerId(created.id);
        setIsAddingNew(false);
      }
      return true;
    } catch (error) {
      console.error('Failed to save customer:', error);
      setErrorMessage(error?.message || 'Failed to save customer to database.');
      return false;
    }
  };

  const handleResetCustomer = async () => {
    if (!activeCustomer) return;
    setErrorMessage('');
    try {
      await deleteCustomer(activeCustomer.id);
      const remaining = customers.filter((c) => c.id !== activeCustomer.id);
      setCustomers(remaining);
      setActiveCustomerId(remaining.length > 0 ? remaining[0].id : null);
      setIsAddingNew(false);
    } catch (error) {
      console.error('Failed to delete customer:', error);
      setErrorMessage(error?.message || 'Failed to delete customer from database.');
    }
  };

  const handleAddEntry = async (entryPayload) => {
    if (!activeCustomerId) return false;
    setErrorMessage('');
    try {
      const created = await createEntry(activeCustomerId, entryPayload);
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === activeCustomerId
            ? { ...c, entries: [created, ...c.entries] }
            : c
        )
      );
      return true;
    } catch (error) {
      console.error('Failed to add entry:', error);
      setErrorMessage(error?.message || 'Failed to save entry to database.');
      return false;
    }
  };

  const handleDeleteEntry = async (entryId) => {
    if (!activeCustomerId) return;
    setErrorMessage('');
    try {
      await deleteEntry(entryId);
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === activeCustomerId
            ? { ...c, entries: c.entries.filter((item) => item.id !== entryId) }
            : c
        )
      );
    } catch (error) {
      console.error('Failed to delete entry:', error);
      setErrorMessage(error?.message || 'Failed to delete entry from database.');
    }
  };

  const handleClearAll = async () => {
    if (!activeCustomerId) return;
    setErrorMessage('');
    try {
      await clearCustomerEntries(activeCustomerId);
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === activeCustomerId ? { ...c, entries: [] } : c
        )
      );
    } catch (error) {
      console.error('Failed to clear entries:', error);
      setErrorMessage(
        error?.message || 'Failed to clear customer entries from database.'
      );
    }
  };

  const handleSelectCustomer = (customerId) => {
    setActiveCustomerId(customerId);
    setIsAddingNew(false);
  };

  const handleCreateNew = () => {
    setIsAddingNew(true);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="border-b border-cyan-200/80 bg-white/85 backdrop-blur-sm sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-sm">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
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
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                AquaFlow Admin
              </h1>
              <p className="text-xs text-slate-500">
                Multi-Customer Water Plant Refill &amp; Return Tracker
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {customers.length > 0 && (
              <select
                aria-label="Select Customer"
                value={isAddingNew ? '' : activeCustomerId || ''}
                onChange={(e) => handleSelectCustomer(e.target.value)}
                className="rounded-xl border border-cyan-200 bg-cyan-50/50 px-3 py-2 text-sm font-medium text-cyan-900 outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="" disabled>
                  Select Customer
                </option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.entries?.length || 0})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              disabled={!isSupabaseConfigured || isLoading}
              onClick={handleCreateNew}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              + New Customer
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8">
        {!isSupabaseConfigured ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-8 shadow-sm">
            <h2 className="text-lg font-semibold text-amber-900 mb-2">
              Supabase Configuration Required
            </h2>
            <p className="text-sm text-amber-800 mb-4">
              Add your Supabase project credentials to{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                .env
              </code>{' '}
              and run{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                supabase/schema.sql
              </code>{' '}
              in your Supabase SQL Editor to enable cloud PostgreSQL storage.
            </p>
            <pre className="rounded-xl bg-slate-900 p-4 text-xs text-cyan-100 overflow-x-auto">
{`VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY`}
            </pre>
          </div>
        ) : (
          <>
            {errorMessage && (
              <div
                role="alert"
                className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                <span>
                  <strong>Database Error:</strong> {errorMessage}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={loadData}
                    className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => setErrorMessage('')}
                    className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white/80 rounded-2xl border border-cyan-200 shadow-sm">
                <div className="h-9 w-9 animate-spin rounded-full border-4 border-cyan-200 border-t-cyan-600" />
                <p className="mt-4 text-sm font-medium text-slate-600">
                  Loading customer ledgers from Supabase...
                </p>
              </div>
            ) : (
              <>
                {/* Quick Customer Switcher + Individual PDF Statement Pills */}
                {customers.length > 0 && (
                  <div className="mb-6 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 mr-1">
                      Customers ({customers.length}):
                    </span>
                    {customers.map((c) => {
                      const isSelected = !isAddingNew && c.id === activeCustomer?.id;
                      const hasEntries = (c.entries?.length || 0) > 0;
                      return (
                        <div
                          key={c.id}
                          className={`inline-flex items-center rounded-xl border text-xs font-medium transition ${
                            isSelected
                              ? 'border-cyan-600 bg-cyan-600 text-white shadow-sm'
                              : 'border-cyan-200 bg-white text-slate-700 hover:border-cyan-400 hover:bg-cyan-50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectCustomer(c.id)}
                            className="px-3 py-1.5 flex items-center gap-1.5"
                          >
                            <span>{c.name}</span>
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                isSelected
                                  ? 'bg-cyan-500 text-white'
                                  : 'bg-cyan-100 text-cyan-800'
                              }`}
                            >
                              {c.entries?.length || 0}
                            </span>
                          </button>
                          {hasEntries && (
                            <button
                              type="button"
                              onClick={() =>
                                generateCustomerPdfStatement({
                                  customer: c,
                                  entries: c.entries,
                                })
                              }
                              title={`Download ${c.name} PDF Statement`}
                              aria-label={`Download ${c.name} PDF Statement`}
                              className={`border-l px-2 py-1.5 rounded-r-xl transition ${
                                isSelected
                                  ? 'border-cyan-500 hover:bg-cyan-700 text-cyan-50'
                                  : 'border-cyan-200 hover:bg-cyan-100 text-cyan-700'
                              }`}
                            >
                              <svg
                                className="h-3.5 w-3.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={2}
                                stroke="currentColor"
                                aria-hidden="true"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                                />
                              </svg>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {!activeCustomer && !isAddingNew && customers.length === 0 && (
                  <div className="text-center py-16 px-6 bg-white/80 rounded-2xl border border-cyan-200 shadow-sm">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-cyan-100 text-cyan-700">
                      <svg
                        className="h-6 w-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM3 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 019.374 21c-2.331 0-4.512-.645-6.374-1.766z"
                        />
                      </svg>
                    </div>
                    <h2 className="text-xl font-semibold text-slate-800 mb-2">
                      No Customers Yet
                    </h2>
                    <p className="text-sm text-slate-500 mb-5 max-w-md mx-auto">
                      Add your first water delivery customer to configure their per-bottle rate, log daily refills, returns, and payments, and download A4 PDF ledger statements.
                    </p>
                    <button
                      type="button"
                      onClick={handleCreateNew}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700"
                    >
                      + Add First Customer
                    </button>
                  </div>
                )}

                {(activeCustomer || isAddingNew) && (
                  <div className="space-y-6">
                    {activeCustomer && !isAddingNew && (
                      <SummaryCard
                        customer={activeCustomer}
                        summary={summary}
                        entryCount={activeEntries.length}
                      />
                    )}

                    <CustomerSetup
                      customer={isAddingNew ? null : activeCustomer}
                      onSaveCustomer={handleSaveCustomer}
                      onResetCustomer={handleResetCustomer}
                      onCancelNew={handleCancelNew}
                      isNew={isAddingNew}
                    />

                    {activeCustomer && !isAddingNew ? (
                      <section className="rounded-2xl border border-cyan-200 bg-white/95 shadow-sm overflow-hidden">
                        <div className="border-b border-cyan-100 bg-gradient-to-r from-sky-50 to-teal-50 px-6 py-4 flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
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
                                d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z"
                              />
                            </svg>
                          </span>
                          <div>
                            <h2 className="text-lg font-semibold text-slate-900">
                              Daily Refill Log
                            </h2>
                            <p className="text-xs text-slate-500">
                              Record daily refilled deliveries for {activeCustomer.name}
                            </p>
                          </div>
                        </div>

                        <div className="p-6">
                          <DailyEntryForm
                            customer={activeCustomer}
                            onAddEntry={handleAddEntry}
                          />
                          <EntryTable
                            entries={activeEntries}
                            summary={summary}
                            onDeleteEntry={handleDeleteEntry}
                            onClearAll={handleClearAll}
                            customer={activeCustomer}
                          />
                        </div>
                      </section>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-cyan-300 bg-cyan-50/50 p-8 text-center">
                        <p className="text-sm text-cyan-800 font-medium">
                          Save the new customer details above to start logging daily refills and exporting records.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-cyan-100 bg-white/70 py-4 text-center text-xs text-slate-500">
        Synced with{' '}
        <code className="rounded bg-cyan-50 px-1.5 py-0.5 text-cyan-800">
          Supabase PostgreSQL
        </code>{' '}
        cloud database.
      </footer>
    </div>
  );
}
