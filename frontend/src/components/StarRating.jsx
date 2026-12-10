import { Star } from 'lucide-react';

export default function StarRating({ rating = 0, count, interactive = false, onChange }) {
  const rounded = Math.round(Number(rating) || 0);

  if (interactive) {
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            style={{
              background: 'none',
              border: 'none',
              padding: 2,
              cursor: 'pointer',
              display: 'inline-flex',
            }}
            aria-label={`Rate ${star} stars`}
          >
            <Star
              size={20}
              fill={star <= rating ? '#f59e0b' : 'none'}
              color={star <= rating ? '#f59e0b' : '#cbd5e1'}
            />
          </button>
        ))}
      </div>
    );
  }

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.85rem' }}>
      <Star size={15} fill={rounded > 0 ? '#f59e0b' : 'none'} color="#f59e0b" />
      <strong>{Number(rating || 0).toFixed(1)}</strong>
      {typeof count === 'number' && (
        <span style={{ color: 'var(--text-muted)' }}>({count})</span>
      )}
    </span>
  );
}
