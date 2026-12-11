import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { resolveImageSrc } from '../api/client';
import { formatRate, getInitials } from '../utils/formatters';
import StarRating from './StarRating';

export default function ProductCard({ product }) {
  const imgSrc = resolveImageSrc(product.imageUrl);
  const isFree = Number(product.dailyRate) === 0;

  return (
    <Link to={`/products/${product._id}`} className="card product-card">
      <div className="product-thumb">
        {imgSrc ? (
          <img src={imgSrc} alt={product.title} loading="lazy" />
        ) : (
          <div
            style={{
              height: '100%',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--text-muted)',
              fontWeight: 600,
              fontSize: '0.9rem',
            }}
          >
            {product.category}
          </div>
        )}
        <span className={`product-price-tag ${isFree ? 'free' : ''}`}>
          {formatRate(product.dailyRate)}
        </span>
      </div>

      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-blue">{product.category}</span>
          <span className={`badge ${
  product.title.startsWith('[DEMO]')
    ? 'badge-blue'
    : product.isAvailable
      ? 'badge-green'
      : 'badge-rose'
}`}>
  {product.title.startsWith('[DEMO]')
    ? 'Demo Only'
    : product.isAvailable
      ? 'Available'
      : 'In Use'}
</span>
        </div>

        <h3 style={{ margin: 0, fontSize: '1.03rem', lineHeight: 1.35 }}>{product.title}</h3>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            color: 'var(--text-muted)',
            fontSize: '0.84rem',
          }}
        >
          <MapPin size={14} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {product.campusLocation}
          </span>
        </div>

        <div
          style={{
            marginTop: 'auto',
            paddingTop: 10,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.83rem' }}>
            <span
              className="avatar-circle"
              style={{
                width: 24,
                height: 24,
                fontSize: '0.68rem',
                backgroundColor: product.owner?.avatarColor || '#2563eb',
              }}
            >
              {getInitials(product.owner?.name)}
            </span>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
              {product.owner?.name || 'Student'}
            </span>
          </div>

          <StarRating rating={product.averageRating} count={product.reviewCount} />
        </div>
      </div>
    </Link>
  );
}
