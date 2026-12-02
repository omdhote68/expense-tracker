import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import ExpenseTable from '../components/ExpenseTable.jsx';
import ExpenseForm from '../components/ExpenseForm.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Spinner from '../components/Spinner.jsx';
import { DEFAULT_CATEGORIES } from '../utils/format.js';

const PAGE_SIZE = 15;
const EMPTY_FILTERS = { q: '', category: '', from: '', to: '' };

export default function Expenses() {
  const toast = useToast();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedQ, setDebouncedQ] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // an expense, or {} for "new"
  const [deleting, setDeleting] = useState(null);
  const requestId = useRef(0);

  // Wait until the user stops typing before searching.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(filters.q), 300);
    return () => clearTimeout(t);
  }, [filters.q]);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const result = await api.listExpenses({
        q: debouncedQ.trim(),
        category: filters.category,
        from: filters.from,
        to: filters.to,
        page,
        size: PAGE_SIZE,
      });
      if (id !== requestId.current) return; // a newer request superseded this one
      // If the last item on a page was removed, step back a page.
      if (result.content.length === 0 && page > 0) {
        setPage(page - 1);
        return;
      }
      setData(result);
    } catch (err) {
      if (id === requestId.current) setError(err.message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [debouncedQ, filters.category, filters.from, filters.to, page]);

  useEffect(() => {
    load();
  }, [load]);

  const loadCategories = useCallback(() => api.categories().then(setCategories).catch(() => {}), []);
  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function changeFilter(field) {
    return (e) => {
      setFilters((f) => ({ ...f, [field]: e.target.value }));
      setPage(0);
    };
  }

  const hasFilters = Object.values(filters).some(Boolean);
  const dateRangeInvalid = filters.from && filters.to && filters.from > filters.to;

  async function handleSave(payload) {
    if (editing?.id) {
      await api.updateExpense(editing.id, payload);
      toast.success('Expense updated');
    } else {
      await api.createExpense(payload);
      toast.success('Expense added');
    }
    setEditing(null);
    load();
    loadCategories();
  }

  async function handleDelete() {
    try {
      await api.deleteExpense(deleting.id);
      toast.success('Expense deleted');
      setDeleting(null);
      load();
      loadCategories();
    } catch (err) {
      toast.error(err.message);
      setDeleting(null);
    }
  }

  const categoryOptions = Array.from(new Set([...categories, ...(filters.category ? [filters.category] : [])])).sort();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Expenses</h1>
          <p className="muted">{data ? `${data.totalElements} ${data.totalElements === 1 ? 'expense' : 'expenses'}${hasFilters ? ' match your filters' : ''}` : 'Loading…'}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>+ Add expense</button>
      </div>

      <section className="card filters" aria-label="Filters">
        <div className="field">
          <label htmlFor="f-q">Search</label>
          <input id="f-q" type="search" placeholder="Search by title" value={filters.q} onChange={changeFilter('q')} />
        </div>
        <div className="field">
          <label htmlFor="f-cat">Category</label>
          <select id="f-cat" value={filters.category} onChange={changeFilter('category')}>
            <option value="">All categories</option>
            {categoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-from">From</label>
          <input id="f-from" type="date" value={filters.from} max={filters.to || undefined} onChange={changeFilter('from')} />
        </div>
        <div className="field">
          <label htmlFor="f-to">To</label>
          <input id="f-to" type="date" value={filters.to} min={filters.from || undefined} onChange={changeFilter('to')} />
        </div>
        {hasFilters && (
          <button type="button" className="btn btn-ghost" onClick={() => { setFilters(EMPTY_FILTERS); setPage(0); }}>Clear</button>
        )}
      </section>

      {dateRangeInvalid && <div className="alert alert-error">"From" date must be on or before "To" date.</div>}

      <section className="card">
        {error ? (
          <div className="center">
            <p className="alert alert-error">{error}</p>
            <button type="button" className="btn btn-primary" onClick={load}>Try again</button>
          </div>
        ) : loading && !data ? (
          <Spinner />
        ) : data && data.content.length > 0 ? (
          <div className={loading ? 'is-loading' : undefined}>
            <ExpenseTable expenses={data.content} onEdit={setEditing} onDelete={setDeleting} />
            {data.totalPages > 1 && (
              <nav className="pager" aria-label="Pagination">
                <button type="button" className="btn btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}>← Previous</button>
                <span className="muted">Page {data.page + 1} of {data.totalPages}</span>
                <button type="button" className="btn btn-ghost btn-sm" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>Next →</button>
              </nav>
            )}
          </div>
        ) : (
          <div className="empty">
            <p>{hasFilters ? 'No expenses match those filters.' : 'No expenses yet.'}</p>
            {!hasFilters && <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>Add your first expense</button>}
          </div>
        )}
      </section>

      {editing && (
        <ExpenseForm
          expense={editing.id ? editing : null}
          categories={categories.length ? categories : DEFAULT_CATEGORIES}
          onSubmit={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete expense?"
          message={`"${deleting.title}" will be permanently removed. This can't be undone.`}
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
