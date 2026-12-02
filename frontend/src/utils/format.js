const CURRENCY = import.meta.env.VITE_CURRENCY || 'USD';

const moneyFormatter = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: CURRENCY,
});

export function formatMoney(value) {
  return moneyFormatter.format(Number(value) || 0);
}

function pad(n) {
  return String(n).padStart(2, '0');
}

/** Today's date as yyyy-MM-dd in the user's LOCAL timezone (toISOString would use UTC). */
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parse a yyyy-MM-dd string as a local date (avoids the off-by-one-day UTC trap). */
function parseISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(iso) {
  if (!iso) return '';
  return parseISODate(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** "2026-12" -> "Dec" (short) or "Dec 2026" (long). */
export function formatMonth(ym, long = false) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, long ? { month: 'short', year: 'numeric' } : { month: 'short' });
}

const PALETTE = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b'];

/** Stable colour per category name, so a category looks the same everywhere. */
export function categoryColor(name) {
  let hash = 0;
  for (const ch of String(name).toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

export const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Housing', 'Utilities', 'Health', 'Entertainment', 'Shopping', 'Education', 'Travel', 'Other'];
