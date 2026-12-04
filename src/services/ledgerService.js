import { supabase } from '../lib/supabaseClient';
import { calculateDailyTotal } from '../utils/calculations';

function assertClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
    );
  }
  return supabase;
}

function mapEntryRow(row) {
  return {
    id: row.id,
    customerId: row.customer_id,
    date: row.date,
    refills: Number(row.refills) || 0,
    emptyBottles: Number(row.empty_bottles) || 0,
    rate: Number(row.rate) || 0,
    amountPaid: Number(row.amount_paid) || 0,
    dailyTotal: Number(row.daily_total) || 0,
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
  };
}

function mapCustomerRow(row, entries = []) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone || '',
    rate: Number(row.rate) || 0,
    entries,
  };
}

/**
 * Fetches all customers and their ledger entries from Supabase PostgreSQL.
 */
export async function fetchCustomersWithEntries() {
  const client = assertClient();

  const { data: customerRows, error: customerError } = await client
    .from('customers')
    .select('*')
    .order('created_at', { ascending: true });

  if (customerError) throw customerError;

  const { data: entryRows, error: entryError } = await client
    .from('entries')
    .select('*')
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });

  if (entryError) throw entryError;

  const entriesByCustomer = new Map();
  (entryRows || []).forEach((row) => {
    const mapped = mapEntryRow(row);
    const list = entriesByCustomer.get(mapped.customerId) || [];
    list.push(mapped);
    entriesByCustomer.set(mapped.customerId, list);
  });

  return (customerRows || []).map((row) =>
    mapCustomerRow(row, entriesByCustomer.get(row.id) || [])
  );
}

/**
 * Creates a new customer in Supabase.
 */
export async function createCustomer({ name, phone = '', rate }) {
  const client = assertClient();

  const { data, error } = await client
    .from('customers')
    .insert([
      {
        name: name.trim(),
        phone: phone.trim(),
        rate: Number(rate),
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return mapCustomerRow(data, []);
}

/**
 * Updates an existing customer's name, phone, and rate.
 */
export async function updateCustomer(customerId, { name, phone = '', rate }) {
  const client = assertClient();

  const { data, error } = await client
    .from('customers')
    .update({
      name: name.trim(),
      phone: phone.trim(),
      rate: Number(rate),
    })
    .eq('id', customerId)
    .select()
    .single();

  if (error) throw error;
  return mapCustomerRow(data);
}

/**
 * Deletes a customer (cascades their entries via FK).
 */
export async function deleteCustomer(customerId) {
  const client = assertClient();

  const { error } = await client
    .from('customers')
    .delete()
    .eq('id', customerId);

  if (error) throw error;
}

/**
 * Inserts a new daily refill/return/payment entry for a customer.
 */
export async function createEntry(
  customerId,
  { date, refills, emptyBottles = 0, rate, amountPaid = 0 }
) {
  const client = assertClient();

  const safeRefills = Number(refills) || 0;
  const safeEmpties = Number(emptyBottles) || 0;
  const safeRate = Number(rate) || 0;
  const safePaid = Math.round((Number(amountPaid) || 0) * 100) / 100;
  const dailyTotal = calculateDailyTotal(safeRefills, safeRate);

  const { data, error } = await client
    .from('entries')
    .insert([
      {
        customer_id: customerId,
        date,
        refills: safeRefills,
        empty_bottles: safeEmpties,
        rate: safeRate,
        amount_paid: safePaid,
        daily_total: dailyTotal,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return mapEntryRow(data);
}

/**
 * Deletes a single entry by ID.
 */
export async function deleteEntry(entryId) {
  const client = assertClient();

  const { error } = await client.from('entries').delete().eq('id', entryId);

  if (error) throw error;
}

/**
 * Deletes all entries belonging to a specific customer.
 */
export async function clearCustomerEntries(customerId) {
  const client = assertClient();

  const { error } = await client
    .from('entries')
    .delete()
    .eq('customer_id', customerId);

  if (error) throw error;
}
