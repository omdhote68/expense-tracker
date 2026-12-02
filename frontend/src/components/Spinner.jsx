export default function Spinner({ full = false, label = 'Loading' }) {
  return (
    <div className={full ? 'spinner-wrap spinner-full' : 'spinner-wrap'} role="status" aria-label={label}>
      <div className="spinner" />
    </div>
  );
}
