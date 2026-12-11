import { useCallback, useEffect, useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Check, Edit3, Package, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import api, { resolveImageSrc } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate, formatRate } from '../utils/formatters';
const ProductAnalytics = lazy(
  () => import('../components/ProductAnalytics')
);
export default function UserDashboardPage() {
  const { user, updateProfile } = useAuth();
  const [tab, setTab] = useState('bookings');

  const [myBookings, setMyBookings] = useState([]);
  const [ownerRequests, setOwnerRequests] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    studentId: user?.studentId || '',
    department: user?.department || '',
    phone: user?.phone || '',
    campusLocation: user?.campusLocation || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const [bookingsRes, requestsRes, listingsRes] = await Promise.all([
        api.get('/rentals/my-bookings'),
        api.get('/rentals/owner-requests'),
        api.get('/products/my/listings'),
      ]);
      setMyBookings(bookingsRes.data.rentals || []);
      setOwnerRequests(requestsRes.data.rentals || []);
      setMyListings(listingsRes.data.products || []);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || 'Could not load dashboard data.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  async function handleRentalAction(rentalId, status, extra = {}) {
    setBanner(null);
    try {
      await api.patch(`/rentals/${rentalId}/status`, { status, ...extra });
      setBanner({ type: 'success', text: `Rental updated to "${status}".` });
      await loadDashboardData();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || 'Could not update rental status.',
      });
    }
  }

  async function handleDeleteListing(productId) {
    if (!window.confirm('Delete this listing permanently?')) return;
    try {
      await api.delete(`/products/${productId}`);
      setBanner({ type: 'success', text: 'Listing deleted.' });
      await loadDashboardData();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || 'Could not delete listing.',
      });
    }
  }

  async function handleToggleAvailability(product) {
    try {
      await api.put(`/products/${product._id}`, { isAvailable: !product.isAvailable });
      await loadDashboardData();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || 'Could not update availability.',
      });
    }
  }

  async function handleProfileSave(e) {
    e.preventDefault();
    setSavingProfile(true);
    setBanner(null);
    try {
      await updateProfile(profileForm);
      setBanner({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  }

  const pendingIncoming = ownerRequests.filter((r) => r.status === 'pending').length;

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h2>Welcome, {user?.name}</h2>
          <p className="section-subtitle">
            {user?.department} • {user?.campusLocation}
          </p>
        </div>
        <Link to="/list-item" className="btn btn-primary">
          <Plus size={16} />
          List New Item
        </Link>
      </div>

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="card card-body">
          <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>My Borrow Requests</div>
          <strong style={{ fontSize: '1.6rem' }}>{myBookings.length}</strong>
        </div>
        <div className="card card-body">
          <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>Pending Approvals</div>
          <strong style={{ fontSize: '1.6rem', color: 'var(--amber)' }}>{pendingIncoming}</strong>
        </div>
        <div className="card card-body">
          <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>Incoming Requests</div>
          <strong style={{ fontSize: '1.6rem' }}>{ownerRequests.length}</strong>
        </div>
        <div className="card card-body">
          <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>My Shared Listings</div>
          <strong style={{ fontSize: '1.6rem', color: 'var(--emerald)' }}>{myListings.length}</strong>
        </div>
      </div>

      {banner && (
        <div className={`alert alert-${banner.type === 'success' ? 'success' : 'error'}`}>
          {banner.text}
        </div>
      )}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'bookings' ? 'active' : ''}`}
          onClick={() => setTab('bookings')}
        >
          My Bookings ({myBookings.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'requests' ? 'active' : ''}`}
          onClick={() => setTab('requests')}
        >
          Incoming Requests ({ownerRequests.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'listings' ? 'active' : ''}`}
          onClick={() => setTab('listings')}
        >
          My Listings ({myListings.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'profile' ? 'active' : ''}`}
          onClick={() => setTab('profile')}
        >
          Campus Profile
        </button>
        <button
  type="button"
  className={`tab-btn ${tab === 'analytics' ? 'active' : ''}`}
  onClick={() => setTab('analytics')}
>
  Product Analytics
</button>
      </div>

      {loading ? (
        <div className="empty-state">Loading dashboard...</div>
      ) : (
        <>
          {tab === 'bookings' && (
            <div style={{ display: 'grid', gap: 14 }}>
              {myBookings.length === 0 ? (
                <div className="card card-body empty-state">
                  <p>You haven&apos;t requested any items yet.</p>
                  <Link to="/marketplace" className="btn btn-primary btn-sm">
                    Browse Marketplace
                  </Link>
                </div>
              ) : (
                myBookings.map((rental) => (
                  <div
                    key={rental._id}
                    className="card card-body"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 16,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'grid', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <Link
                          to={`/products/${rental.product?._id}`}
                          style={{ fontWeight: 700, fontSize: '1.05rem' }}
                        >
                          {rental.product?.title || 'Deleted Item'}
                        </Link>
                        <StatusBadge status={rental.status} />
                      </div>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                        {formatDate(rental.startDate)} → {formatDate(rental.endDate)} ({rental.totalDays}{' '}
                        day{rental.totalDays > 1 ? 's' : ''}) • Total:{' '}
                        <strong>{formatCurrency(rental.estimatedTotal)}</strong> (settle on pickup)
                      </div>
                      <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                        Owner: <strong>{rental.owner?.name}</strong> • Pickup: {rental.pickupLocation}
                        {rental.owner?.phone ? ` • Contact: ${rental.owner.phone}` : ''}
                      </div>
                      {rental.rejectionReason && (
                        <div style={{ fontSize: '0.85rem', color: 'var(--rose)' }}>
                          Reason: {rental.rejectionReason}
                        </div>
                      )}
                      {rental.returnConditionNotes && (
                        <div style={{ fontSize: '0.85rem', color: 'var(--emerald)' }}>
                          Return Note: {rental.returnConditionNotes}
                        </div>
                      )}
                    </div>

                    <div>
                      {['pending', 'approved'].includes(rental.status) && (
                        <button
                          type="button"
                          onClick={() => handleRentalAction(rental._id, 'cancelled')}
                          className="btn btn-danger btn-sm"
                        >
                          <X size={14} /> Cancel Request
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'requests' && (
            <div style={{ display: 'grid', gap: 14 }}>
              {ownerRequests.length === 0 ? (
                <div className="card card-body empty-state">
                  No incoming rental requests for your items yet.
                </div>
              ) : (
                ownerRequests.map((req) => (
                  <div
                    key={req._id}
                    className="card card-body"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 16,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'grid', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <strong>{req.product?.title || 'Item'}</strong>
                        <StatusBadge status={req.status} />
                      </div>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                        Requested by <strong>{req.renter?.name}</strong> ({req.renter?.department}
                        {req.renter?.studentId ? ` • ${req.renter.studentId}` : ''})
                      </div>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                        {formatDate(req.startDate)} → {formatDate(req.endDate)} ({req.totalDays}{' '}
                        day{req.totalDays > 1 ? 's' : ''}) • In-person Total:{' '}
                        <strong>{formatCurrency(req.estimatedTotal)}</strong>
                      </div>
                      {req.notes && (
                        <div style={{ fontSize: '0.86rem', color: 'var(--text)' }}>
                          Note: &ldquo;{req.notes}&rdquo;
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {req.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRentalAction(req._id, 'approved')}
                            className="btn btn-emerald btn-sm"
                          >
                            <Check size={14} /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleRentalAction(req._id, 'rejected', {
                                rejectionReason: 'Not available on those dates',
                              })
                            }
                            className="btn btn-danger btn-sm"
                          >
                            <X size={14} /> Reject
                          </button>
                        </>
                      )}

                      {req.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleRentalAction(req._id, 'active')}
                          className="btn btn-primary btn-sm"
                        >
                          <Package size={14} /> Mark Picked Up
                        </button>
                      )}

                      {req.status === 'active' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleRentalAction(req._id, 'returned', {
                              returnConditionNotes: 'Returned on time in good condition',
                            })
                          }
                          className="btn btn-emerald btn-sm"
                        >
                          <RotateCcw size={14} /> Mark Returned
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'listings' && (
            <div style={{ display: 'grid', gap: 14 }}>
              {myListings.length === 0 ? (
                <div className="card card-body empty-state">
                  <p>You haven&apos;t listed any campus items yet.</p>
                  <Link to="/list-item" className="btn btn-primary btn-sm">
                    List Your First Item
                  </Link>
                </div>
              ) : (
                myListings.map((item) => (
                  <div
                    key={item._id}
                    className="card card-body"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 16,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      {item.imageUrl && (
                        <img
                          src={resolveImageSrc(item.imageUrl)}
                          alt={item.title}
                          style={{ width: 76, height: 56, objectFit: 'cover', borderRadius: 8 }}
                        />
                      )}
                      <div>
                        <Link to={`/products/${item._id}`} style={{ fontWeight: 700 }}>
                          {item.title}
                        </Link>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          {item.category} • {formatRate(item.dailyRate)} •{' '}
                          <span style={{ color: item.isAvailable ? 'var(--emerald)' : 'var(--rose)' }}>
                            {item.isAvailable ? 'Available' : 'Marked Unavailable'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(item)}
                        className="btn btn-outline btn-sm"
                      >
                        {item.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                      </button>
                      <Link to={`/edit-item/${item._id}`} className="btn btn-outline btn-sm">
                        <Edit3 size={14} /> Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item._id)}
                        className="btn btn-danger btn-sm"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

{tab === 'analytics' && (
  <Suspense fallback={
    <div className="empty-state">
      Loading product analytics...
    </div>
  }>
    <ProductAnalytics
      products={myListings}
      rentals={ownerRequests}
    />
  </Suspense>
)}

{tab === 'profile' && (
            <form onSubmit={handleProfileSave} className="card card-body" style={{ maxWidth: 620 }}>
              <h3 style={{ marginTop: 0 }}>Campus Contact &amp; Profile</h3>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Student / Campus ID</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.studentId}
                    onChange={(e) => setProfileForm({ ...profileForm, studentId: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.department}
                    onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number (for pickup coordination)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Default Campus Location</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileForm.campusLocation}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, campusLocation: e.target.value })
                  }
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
