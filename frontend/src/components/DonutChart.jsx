import { categoryColor, formatMoney } from '../utils/format.js';

const R = 62;
const C = 2 * Math.PI * R;

/** Category breakdown as an SVG donut plus a legend. `data` = [{category, total}]. */
export default function DonutChart({ data, total }) {
  const sum = data.reduce((acc, d) => acc + Number(d.total), 0);
  if (!data.length || sum <= 0) {
    return <p className="empty-note">No spending yet. Add an expense to see your breakdown.</p>;
  }

  let offset = 0;
  const segments = data.map((d) => {
    const fraction = Number(d.total) / sum;
    const seg = { ...d, fraction, dash: fraction * C, offset };
    offset += seg.dash;
    return seg;
  });

  return (
    <div className="donut">
      <svg viewBox="0 0 160 160" role="img" aria-label="Spending by category" className="donut-svg">
        <g transform="rotate(-90 80 80)">
          <circle cx="80" cy="80" r={R} fill="none" stroke="var(--track)" strokeWidth="22" />
          {segments.map((s) => (
            <circle
              key={s.category}
              cx="80"
              cy="80"
              r={R}
              fill="none"
              stroke={categoryColor(s.category)}
              strokeWidth="22"
              strokeDasharray={`${s.dash} ${C - s.dash}`}
              strokeDashoffset={-s.offset}
            >
              <title>{`${s.category}: ${formatMoney(s.total)}`}</title>
            </circle>
          ))}
        </g>
        <text x="80" y="76" textAnchor="middle" className="donut-caption">Total</text>
        <text x="80" y="94" textAnchor="middle" className="donut-total">{formatMoney(total ?? sum)}</text>
      </svg>

      <ul className="legend">
        {segments.map((s) => (
          <li key={s.category}>
            <span className="dot" style={{ background: categoryColor(s.category) }} aria-hidden="true" />
            <span className="legend-name">{s.category}</span>
            <span className="legend-pct">{Math.round(s.fraction * 100)}%</span>
            <span className="legend-amt">{formatMoney(s.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
