import { formatMoney, formatMonth } from '../utils/format.js';

/** Last-N-months bar chart. `data` = [{month: 'yyyy-MM', total}]. The newest month is highlighted. */
export default function MonthlyBars({ data }) {
  const max = Math.max(...data.map((d) => Number(d.total)), 0);
  if (max <= 0) {
    return <p className="empty-note">Monthly trend appears once you have some expenses.</p>;
  }
  return (
    <div className="bars" role="img" aria-label="Spending per month for the last six months">
      {data.map((d, i) => {
        const pct = (Number(d.total) / max) * 100;
        const latest = i === data.length - 1;
        return (
          <div key={d.month} className="bar-col" title={`${formatMonth(d.month, true)}: ${formatMoney(d.total)}`}>
            <span className="bar-value">{Number(d.total) > 0 ? formatMoney(d.total) : ''}</span>
            <div className="bar-track">
              <div className={latest ? 'bar bar-latest' : 'bar'} style={{ height: `${Math.max(pct, Number(d.total) > 0 ? 3 : 0)}%` }} />
            </div>
            <span className="bar-label">{formatMonth(d.month)}</span>
          </div>
        );
      })}
    </div>
  );
}
