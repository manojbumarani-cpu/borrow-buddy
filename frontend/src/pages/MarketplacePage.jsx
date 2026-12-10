import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, RotateCcw, Search } from 'lucide-react';
import api from '../api/client';
import ProductCard from '../components/ProductCard';
import { CATEGORIES, CONDITIONS } from '../utils/formatters';

export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [condition, setCondition] = useState(searchParams.get('condition') || 'All');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [freeOnly, setFreeOnly] = useState(searchParams.get('freeOnly') === 'true');
  const [availableOnly, setAvailableOnly] = useState(searchParams.get('availableOnly') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');

  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category !== 'All') params.set('category', category);
    if (condition !== 'All') params.set('condition', condition);
    if (maxPrice !== '') params.set('maxPrice', maxPrice);
    if (freeOnly) params.set('freeOnly', 'true');
    if (availableOnly) params.set('availableOnly', 'true');
    if (sort !== 'newest') params.set('sort', sort);
    setSearchParams(params, { replace: true });

    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .get(`/products?${params.toString()}`)
      .then((res) => {
        if (!cancelled) {
          setProducts(res.data.products || []);
          setTotal(res.data.total || 0);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to load marketplace items.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [q, category, condition, maxPrice, freeOnly, availableOnly, sort, setSearchParams]);

  function resetFilters() {
    setQ('');
    setCategory('All');
    setCondition('All');
    setMaxPrice('');
    setFreeOnly(false);
    setAvailableOnly(false);
    setSort('newest');
  }

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h2>Campus Marketplace</h2>
          <p className="section-subtitle">
            {total} {total === 1 ? 'resource' : 'resources'} found across campus
          </p>
        </div>
        <Link to="/list-item" className="btn btn-primary">
          <Plus size={16} />
          List Your Item
        </Link>
      </div>

      <div className="category-pills">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill-btn ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            type="text"
            className="form-control"
            style={{ paddingLeft: 36 }}
            placeholder="Search title, description, or campus spot..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <select
          className="form-control"
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
        >
          {CONDITIONS.map((cond) => (
            <option key={cond} value={cond}>
              Condition: {cond}
            </option>
          ))}
        </select>

        <input
          type="number"
          min="0"
          className="form-control"
          placeholder="Max ₹/day"
          value={maxPrice}
          disabled={freeOnly}
          onChange={(e) => setMaxPrice(e.target.value)}
        />

        <select className="form-control" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Sort: Newest</option>
          <option value="popular">Sort: Most Borrowed</option>
          <option value="rating">Sort: Highest Rated</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>

        <button type="button" onClick={resetFilters} className="btn btn-outline">
          <RotateCcw size={15} />
          Reset
        </button>
      </div>

      <div style={{ display: 'flex', gap: 18, marginBottom: 22, flexWrap: 'wrap' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.9rem' }}>
          <input
            type="checkbox"
            checked={freeOnly}
            onChange={(e) => setFreeOnly(e.target.checked)}
          />
          <span>Free Campus Share only (₹0/day)</span>
        </label>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.9rem' }}>
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
          />
          <span>Available right now only</span>
        </label>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="empty-state">Searching campus listings...</div>
      ) : products.length === 0 ? (
        <div className="card card-body empty-state">
          <h3 style={{ marginTop: 0 }}>No matching items found</h3>
          <p>Try clearing some filters or searching with different keywords.</p>
          <button type="button" onClick={resetFilters} className="btn btn-primary btn-sm">
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
