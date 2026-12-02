import { useState } from 'react';
import Modal from './Modal.jsx';
import { ApiError } from '../api/client.js';
import { DEFAULT_CATEGORIES, todayISO } from '../utils/format.js';

/**
 * Add / edit dialog. `expense` is null when adding.
 * `onSubmit(payload)` must return a promise; if it rejects with an ApiError the
 * message and per-field errors are shown inside the form.
 */
export default function ExpenseForm({ expense, categories = [], onSubmit, onClose }) {
  const [form, setForm] = useState({
    title: expense?.title ?? '',
    amount: expense?.amount != null ? String(expense.amount) : '',
    category: expense?.category ?? '',
    date: expense?.date ?? todayISO(),
    note: expense?.note ?? '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const suggestions = Array.from(new Set([...categories, ...DEFAULT_CATEGORIES]));
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  function validate() {
    const next = {};
    if (!form.title.trim()) next.title = 'Title is required';
    const amount = Number(form.amount);
    if (form.amount === '' || Number.isNaN(amount) || amount <= 0) next.amount = 'Enter an amount greater than 0';
    else if (!/^\d+(\.\d{1,2})?$/.test(form.amount.trim())) next.amount = 'Use at most 2 decimal places';
    if (!form.category.trim()) next.category = 'Category is required';
    if (!form.date) next.date = 'Date is required';
    return next;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        amount: Number(form.amount),
        category: form.category.trim(),
        date: form.date,
        note: form.note.trim() || null,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        setFormError(Object.keys(err.fieldErrors).length ? '' : err.message);
      } else {
        setFormError('Something went wrong. Please try again.');
      }
      setBusy(false);
    }
  }

  return (
    <Modal title={expense ? 'Edit expense' : 'Add expense'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        {formError && <div className="alert alert-error" role="alert">{formError}</div>}

        <div className="field">
          <label htmlFor="exp-title">Title</label>
          <input id="exp-title" value={form.title} onChange={set('title')} maxLength={120} placeholder="e.g. Lunch with team" aria-invalid={Boolean(errors.title)} />
          {errors.title && <p className="field-error">{errors.title}</p>}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="exp-amount">Amount</label>
            <input id="exp-amount" type="number" inputMode="decimal" step="0.01" min="0.01" value={form.amount} onChange={set('amount')} placeholder="0.00" aria-invalid={Boolean(errors.amount)} />
            {errors.amount && <p className="field-error">{errors.amount}</p>}
          </div>
          <div className="field">
            <label htmlFor="exp-date">Date</label>
            <input id="exp-date" type="date" value={form.date} onChange={set('date')} aria-invalid={Boolean(errors.date)} />
            {errors.date && <p className="field-error">{errors.date}</p>}
          </div>
        </div>

        <div className="field">
          <label htmlFor="exp-category">Category</label>
          <input id="exp-category" list="exp-category-list" value={form.category} onChange={set('category')} maxLength={50} placeholder="Pick one or type your own" aria-invalid={Boolean(errors.category)} />
          <datalist id="exp-category-list">
            {suggestions.map((c) => <option key={c} value={c} />)}
          </datalist>
          {errors.category && <p className="field-error">{errors.category}</p>}
        </div>

        <div className="field">
          <label htmlFor="exp-note">Note <span className="muted">(optional)</span></label>
          <textarea id="exp-note" rows={2} value={form.note} onChange={set('note')} maxLength={500} />
          {errors.note && <p className="field-error">{errors.note}</p>}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : expense ? 'Save changes' : 'Add expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
