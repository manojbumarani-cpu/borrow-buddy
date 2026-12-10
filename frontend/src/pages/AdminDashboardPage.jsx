import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate, formatRate } from '../utils/formatters';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);

  const loadAdmin = useCallback(async () => {
    try {
      setLoading(true);
      const [statsRes, usersRes, productsRes, rentalsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/products'),
        api.get('/admin/rentals'),
      ]);
      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users || []);
      setProducts(productsRes.data.products || []);
      setRentals(rentalsRes.data.rentals || []);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load admin metrics.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  async function toggleUserActive(u) {
    setMsg(null);
    try {
      await api.patch(`/admin/users/${u._id}`, { isActive: !u.isActive });
      setMsg({ type: 'success', text: `Updated status for ${u.name}.` });
      await loadAdmin();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Action failed.' });
    }
  }

  async function toggleProductApproved(p) {
    setMsg(null);
    try {
      await api.patch(`/admin/products/${p._id}/moderate`, { isApproved: !p.isApproved });
      setMsg({ type: 'success', text: `Updated visibility for "${p.title}".` });
      await loadAdmin();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Action failed.' });
    }
  }

  async function deleteProductAdmin(productId) {
    if (!window.confirm('Remove this listing from BorrowBuddy?')) return;
    try {
      await api.delete(`/products/${productId}`);
      setMsg({ type: 'success', text: 'Listing removed.' });
      await loadAdmin();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Delete failed.' });
    }
  }

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <div className="badge badge-indigo" style={{ marginBottom: 8 }}>
            <ShieldCheck size={14} /> Campus Admin Console
          </div>
          <h2>Platform Overview &amp; Moderation</h2>
        </div>
      </div>

      {msg && (
        <div className={`alert alert-${msg.type === 'success' ? 'success' : 'error'}`}>{msg.text}</div>
      )}

      {loading ? (
        <div className="empty-state">Loading admin analytics...</div>
      ) : (
        <>
          <div className="grid-4" style={{ marginBottom: 24 }}>
            <div className="card card-body">
              <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>Registered Users</div>
              <strong style={{ fontSize: '1.65rem' }}>{stats?.totalUsers ?? 0}</strong>
            </div>
            <div className="card card-body">
              <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>Total Listings</div>
              <strong style={{ fontSize: '1.65rem', color: 'var(--primary)' }}>
                {stats?.totalProducts ?? 0}
              </strong>
            </div>
            <div className="card card-body">
              <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>Total Rentals</div>
              <strong style={{ fontSize: '1.65rem', color: 'var(--emerald)' }}>
                {stats?.totalRentals ?? 0}
              </strong>
            </div>
            <div className="card card-body">
              <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>Peer Reviews</div>
              <strong style={{ fontSize: '1.65rem', color: 'var(--amber)' }}>
                {stats?.totalReviews ?? 0}
              </strong>
            </div>
          </div>

          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${tab === 'overview' ? 'active' : ''}`}
              onClick={() => setTab('overview')}
            >
              Overview
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'users' ? 'active' : ''}`}
              onClick={() => setTab('users')}
            >
              Users ({users.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'products' ? 'active' : ''}`}
              onClick={() => setTab('products')}
            >
              Listings ({products.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'rentals' ? 'active' : ''}`}
              onClick={() => setTab('rentals')}
            >
              All Rentals ({rentals.length})
            </button>
          </div>

          {tab === 'overview' && (
            <div className="grid-3">
              <div className="card card-body">
                <h3 style={{ marginTop: 0 }}>Rentals by Status</h3>
                {Object.entries(stats?.rentalsByStatus || {}).length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No rentals recorded yet.</p>
                ) : (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {Object.entries(stats.rentalsByStatus).map(([status, count]) => (
                      <div
                        key={status}
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <StatusBadge status={status} />
                        <strong>{count}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card card-body" style={{ gridColumn: 'span 2' }}>
                <h3 style={{ marginTop: 0 }}>Listings by Category</h3>
                <div style={{ display: 'grid', gap: 10 }}>
                  {(stats?.categoryBreakdown || []).map((cat) => (
                    <div
                      key={cat._id}
                      style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 6 }}
                    >
                      <span>{cat._id}</span>
                      <strong>{cat.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="card table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td>{u.department}</td>
                      <td>
                        <span className={`badge ${u.role === 'admin' ? 'badge-indigo' : 'badge-slate'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${u.isActive ? 'badge-green' : 'badge-rose'}`}>
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td>
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => toggleUserActive(u)}
                            className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-emerald'}`}
                          >
                            {u.isActive ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'products' && (
            <div className="card table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Owner</th>
                    <th>Rate</th>
                    <th>Visibility</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td><strong>{p.title}</strong></td>
                      <td>{p.category}</td>
                      <td>{p.owner?.name}</td>
                      <td>{formatRate(p.dailyRate)}</td>
                      <td>
                        <span className={`badge ${p.isApproved ? 'badge-green' : 'badge-rose'}`}>
                          {p.isApproved ? 'Approved' : 'Hidden'}
                        </span>
                      </td>
                      <td style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => toggleProductApproved(p)}
                          className="btn btn-outline btn-sm"
                        >
                          {p.isApproved ? 'Hide' : 'Approve'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProductAdmin(p._id)}
                          className="btn btn-danger btn-sm"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'rentals' && (
            <div className="card table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Borrower</th>
                    <th>Owner</th>
                    <th>Dates</th>
                    <th>In-Person Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rentals.map((r) => (
                    <tr key={r._id}>
                      <td><strong>{r.product?.title || 'Item'}</strong></td>
                      <td>{r.renter?.name}</td>
                      <td>{r.owner?.name}</td>
                      <td>
                        {formatDate(r.startDate)} → {formatDate(r.endDate)}
                      </td>
                      <td>{formatCurrency(r.estimatedTotal)}</td>
                      <td><StatusBadge status={r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
