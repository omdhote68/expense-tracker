import { categoryColor } from '../utils/format.js';

export default function CategoryBadge({ name }) {
  return (
    <span className="badge">
      <span className="dot" style={{ background: categoryColor(name) }} aria-hidden="true" />
      {name}
    </span>
  );
}
