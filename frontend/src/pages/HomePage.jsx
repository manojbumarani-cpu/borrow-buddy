import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Handshake, Search, Shield, Sparkles } from 'lucide-react';
import api from '../api/client';
import ProductCard from '../components/ProductCard';
import { CATEGORIES } from '../utils/formatters';

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/products?limit=6&sort=popular')
      .then((res) => {
        setFeatured(res.data.products || []);
        setTotalItems(res.data.total || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/marketplace?q=${encodeURIComponent(q)}` : '/marketplace');
  }

  return (
    <div>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-pill">
              <Sparkles size={15} />
              Smart Campus Rental &amp; Resource Sharing
            </div>
            <h1>Borrow what you need on campus. Share what sits idle.</h1>
            <p>
              Calculators, DSLR cameras, lab coats, guitars, and textbooks — borrow from verified
              peers nearby with zero online payment fees. Request online, meet on campus, and return
              with trust.
            </p>

            <form onSubmit={handleSearch} className="hero-search">
              <input
                type="text"
                placeholder="Search calculators, cameras, Arduino kits, books..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                <Search size={17} />
                Search
              </button>
            </form>

            <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
              <Link to="/marketplace" className="btn btn-emerald">
                Explore Marketplace
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/list-item"
                className="btn"
                style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}
              >
                Lend an Item
              </Link>
            </div>
          </div>

          <div className="hero-card">
            <h3 style={{ margin: '0 0 6px', fontSize: '1.15rem' }}>Why students use BorrowBuddy</h3>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)' }}>
              Built for hostels, clubs, and academic departments — simple offline handover with
              transparent approval tracking.
            </p>
            <div className="hero-stat-grid">
              <div className="hero-stat">
                <strong>{totalItems || '8+'}</strong>
                <span>Active Campus Listings</span>
              </div>
              <div className="hero-stat">
                <strong>₹0</strong>
                <span>Platform &amp; Gateway Fees</span>
              </div>
              <div className="hero-stat">
                <strong>In-Person</strong>
                <span>Campus Pickup &amp; Return</span>
              </div>
              <div className="hero-stat">
                <strong>Rated</strong>
                <span>Peer Reviews &amp; Trust</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2>Browse by Category</h2>
              <p className="section-subtitle">Jump straight to the gear you need this week</p>
            </div>
            <Link to="/marketplace" className="btn btn-outline btn-sm">
              View All
            </Link>
          </div>

          <div className="category-pills">
            {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
              <Link
                key={cat}
                to={`/marketplace?category=${encodeURIComponent(cat)}`}
                className="pill-btn"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <h2>Popular on Campus</h2>
              <p className="section-subtitle">Top-borrowed and highly rated student listings</p>
            </div>
            <Link to="/marketplace" className="btn btn-primary btn-sm">
              Open Marketplace
              <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div className="empty-state">Loading campus listings...</div>
          ) : featured.length === 0 ? (
            <div className="card card-body empty-state">
              No items listed yet. Be the first to share a resource on campus!
            </div>
          ) : (
            <div className="product-grid">
              {featured.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <h2>How BorrowBuddy Works</h2>
              <p className="section-subtitle">No credit cards or online gateways — just 3 simple steps</p>
            </div>
          </div>

          <div className="grid-3">
            <div className="card card-body">
              <div className="badge badge-blue" style={{ marginBottom: 12 }}>
                <Search size={14} /> Step 1
              </div>
              <h3 style={{ margin: '0 0 8px' }}>Request Dates Online</h3>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                Pick your start and return dates, see the estimated daily total (or Free Share), and
                send a booking request to the owner.
              </p>
            </div>

            <div className="card card-body">
              <div className="badge badge-green" style={{ marginBottom: 12 }}>
                <Handshake size={14} /> Step 2
              </div>
              <h3 style={{ margin: '0 0 8px' }}>Owner Approves &amp; Handover</h3>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                Once approved, meet at the campus pickup spot (library, hostel, or lab). Settle any
                rental fee directly in person if applicable.
              </p>
            </div>

            <div className="card card-body">
              <div className="badge badge-indigo" style={{ marginBottom: 12 }}>
                <CheckCircle2 size={14} /> Step 3
              </div>
              <h3 style={{ margin: '0 0 8px' }}>Return &amp; Rate</h3>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                The owner marks the item as returned with condition notes, freeing it for others, and
                you leave a helpful campus review.
              </p>
            </div>
          </div>

          <div
            className="card card-body"
            style={{
              marginTop: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
              background: 'var(--primary-soft)',
              borderColor: '#bfdbfe',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Shield size={24} color="#1d4ed8" />
              <div>
                <strong>Safe Campus Sharing</strong>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  Verify student IDs at handover and keep all approvals logged in your BorrowBuddy
                  dashboard.
                </div>
              </div>
            </div>
            <Link to="/register" className="btn btn-primary btn-sm">
              Create Free Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
