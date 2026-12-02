export default function StatCard({ label, value, hint, tone }) {
  return (
    <div className="card stat">
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
      {hint && <p className={tone ? `stat-hint ${tone}` : 'stat-hint'}>{hint}</p>}
    </div>
  );
}
