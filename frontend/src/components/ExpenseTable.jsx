import CategoryBadge from './CategoryBadge.jsx';
import { formatDate, formatMoney } from '../utils/format.js';

export default function ExpenseTable({ expenses, onEdit, onDelete, compact = false }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Title</th>
            <th scope="col">Category</th>
            <th scope="col" className="num">Amount</th>
            {!compact && <th scope="col" className="actions-col"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {expenses.map((e) => (
            <tr key={e.id}>
              <td data-label="Date" className="nowrap">{formatDate(e.date)}</td>
              <td data-label="Title">
                <span className="title-cell">{e.title}</span>
                {e.note && <span className="note-cell">{e.note}</span>}
              </td>
              <td data-label="Category"><CategoryBadge name={e.category} /></td>
              <td data-label="Amount" className="num strong">{formatMoney(e.amount)}</td>
              {!compact && (
                <td className="actions-col">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(e)} aria-label={`Edit ${e.title}`}>Edit</button>
                  <button type="button" className="btn btn-ghost btn-sm danger-text" onClick={() => onDelete(e)} aria-label={`Delete ${e.title}`}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
