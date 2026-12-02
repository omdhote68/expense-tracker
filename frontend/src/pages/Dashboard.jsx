import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import StatCard from '../components/StatCard.jsx';
import DonutChart from '../components/DonutChart.jsx';
import MonthlyBars from '../components/MonthlyBars.jsx';
import ExpenseTable from '../components/ExpenseTable.jsx';
import ExpenseForm from '../components/ExpenseForm.jsx';
import Spinner from '../components/Spinner.jsx';
import { formatMoney } from '../utils/format.js';

function monthDelta(thisMonth, lastMonth) {
  const cur = Number(thisMonth);
  const prev = Number(lastMonth);
  if (prev <= 0) return cur > 0 ? { text: 'No spending last month', tone: '' } : { text: 'Nothing spent yet', tone: '' };
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) return { text: 'Same as last month', tone: '' };
  return pct > 0
    ? { text: `${pct}% more than last month`, tone: 'bad' }
    : { text: `${Math.abs(pct)}% less than last month`, tone: 'good' };
}

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [recent, setRecent] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [a, list, cats] = await Promise.all([
        api.analytics(),
        api.listExpenses({ page: 0, size: 6 }),
        api.categories(),
      ]);
      setAnalytics(a);
      setRecent(list.content);
      setCategories(cats);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(payload) {
    await api.createExpense(payload);
    setAdding(false);
    toast.success('Expense added');
    load();
  }

  if (loading) return <Spinner />;

  if (error) {
    return (
      <div className="card center">
        <p className="alert alert-error">{error}</p>
        <button type="button" className="btn btn-primary" onClick={() => { setLoading(true); load(); }}>Try again</button>
      </div>
    );
  }

  const topCategory = analytics.breakdown[0];
  const delta = monthDelta(analytics.thisMonthTotal, analytics.lastMonthTotal);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Hi, {user.username.split(' ')[0]} 👋</h1>
          <p className="muted">Here's your spending at a glance.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>+ Add expense</button>
      </div>

      <section className="grid-stats" aria-label="Summary">
        <StatCard label="This month" value={formatMoney(analytics.thisMonthTotal)} hint={delta.text} tone={delta.tone} />
        <StatCard label="Total spent" value={formatMoney(analytics.totalSpent)} hint="All time" />
        <StatCard label="Transactions" value={analytics.expenseCount} hint="All time" />
        <StatCard
          label="Top category"
          value={topCategory ? topCategory.category : '—'}
          hint={topCategory ? formatMoney(topCategory.total) : 'No data yet'}
        />
      </section>

      <section className="grid-charts">
        <div className="card">
          <h2>Spending by category</h2>
          <DonutChart data={analytics.breakdown} total={analytics.totalSpent} />
        </div>
        <div className="card">
          <h2>Last 6 months</h2>
          <MonthlyBars data={analytics.monthly} />
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Recent expenses</h2>
          <Link to="/expenses" className="link">View all →</Link>
        </div>
        {recent.length ? (
          <ExpenseTable expenses={recent} compact />
        ) : (
          <div className="empty">
            <p>No expenses yet.</p>
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>Add your first expense</button>
          </div>
        )}
      </section>

      {adding && <ExpenseForm categories={categories} onSubmit={handleCreate} onClose={() => setAdding(false)} />}
    </>
  );
}
