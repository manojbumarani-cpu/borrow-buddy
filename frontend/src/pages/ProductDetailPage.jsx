import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Info, MapPin, Phone, Trash2, User } from 'lucide-react';
import api, { resolveImageSrc } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StarRating from '../components/StarRating';
import { formatCurrency, formatDate, formatRate, toInputDate } from '../utils/formatters';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Booking form state
  const today = toInputDate();
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [pickupLocation, setPickupLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingMsg, setBookingMsg] = useState(null);

  // Review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMsg, setReviewMsg] = useState(null);

  const loadDetail = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/products/${id}`);
      setProduct(data.product);
      setReviews(data.reviews || []);
      setPickupLocation((prev) => prev || data.product.campusLocation || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load item details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const totalDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (e < s) return 0;
    return Math.floor((e - s) / 86400000) + 1;
  }, [startDate, endDate]);

  const estimatedTotal = totalDays * (Number(product?.dailyRate) || 0);
  const isOwner = user && product?.owner?._id === user._id;
  const isDemo =
  product?.isDemo === true ||
  /^\[DEMO\]/i.test(product?.title || '');

  async function handleBooking(e) {
    e.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }

    setBookingBusy(true);
    setBookingMsg(null);
    try {
      await api.post('/rentals', {
        productId: id,
        startDate,
        endDate,
        pickupLocation,
        notes,
      });
      setBookingMsg({
        type: 'success',
        text: 'Rental request sent! Track approval status in your Dashboard.',
      });
      setNotes('');
    } catch (err) {
      setBookingMsg({
        type: 'error',
        text: err.response?.data?.message || 'Could not submit rental request.',
      });
    } finally {
      setBookingBusy(false);
    }
  }

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }

    setReviewBusy(true);
    setReviewMsg(null);
    try {
      const { data } = await api.post(`/reviews/product/${id}`, { rating, comment });
      setProduct((prev) => ({
        ...prev,
        averageRating: data.averageRating,
        reviewCount: data.reviewCount,
      }));
      setComment('');
      setReviewMsg({ type: 'success', text: 'Thank you! Your review has been published.' });
      await loadDetail();
    } catch (err) {
      setReviewMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to submit review.',
      });
    } finally {
      setReviewBusy(false);
    }
  }

  async function handleDeleteReview(reviewId) {
    try {
      await api.delete(`/reviews/${reviewId}`);
      await loadDetail();
    } catch (err) {
      setReviewMsg({
        type: 'error',
        text: err.response?.data?.message || 'Could not delete review.',
      });
    }
  }

  if (loading) {
    return (
      <div className="container section">
        <div className="empty-state">Loading product details...</div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container section">
        <div className="alert alert-error">{error || 'Product not found.'}</div>
        <Link to="/marketplace" className="btn btn-outline">
          <ArrowLeft size={16} /> Back to Marketplace
        </Link>
      </div>
    );
  }

  const imgSrc = resolveImageSrc(product.imageUrl);

  return (
    <div className="container section">
      <div style={{ marginBottom: 18 }}>
        <Link to="/marketplace" className="btn btn-outline btn-sm">
          <ArrowLeft size={15} /> Back to Marketplace
        </Link>
      </div>

      <div className="detail-layout">
        <div>
          <div className="detail-image-box">
            {imgSrc ? (
              <img src={imgSrc} alt={product.title} />
            ) : (
              <div className="empty-state" style={{ height: '100%', display: 'grid', placeItems: 'center' }}>
                No image uploaded
              </div>
            )}
          </div>

          <div className="card card-body" style={{ marginTop: 22 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="badge badge-blue">{product.category}</span>
              <span className="badge badge-slate">Condition: {product.condition}</span>
              <span
  className={`badge ${
    isDemo
      ? 'badge-blue'
      : product.isAvailable
        ? 'badge-green'
        : 'badge-rose'
  }`}
>
  {isDemo
    ? 'Demo Only'
    : product.isAvailable
      ? 'Available to Borrow'
      : 'Currently Checked Out'}
</span>
            </div>

            <h1 style={{ margin: '0 0 10px', fontSize: '1.65rem' }}>{product.title}</h1>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
              <StarRating rating={product.averageRating} count={product.reviewCount} />
              <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Borrowed {product.rentalCount || 0} time(s)
              </span>
            </div>

            <p style={{ margin: '0 0 18px', color: 'var(--text-muted)', whiteSpace: 'pre-line' }}>
              {product.description}
            </p>

            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 16,
                display: 'grid',
                gap: 10,
                fontSize: '0.92rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={16} color="#2563eb" />
                <span>
                  <strong>Campus Pickup Spot:</strong> {product.campusLocation}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <User size={16} color="#059669" />
                <span>
                  <strong>Shared by:</strong> {product.owner?.name} ({product.owner?.department})
                </span>
              </div>
              {!isDemo && product.owner?.phone && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Phone size={16} color="#4f46e5" />
                  <span>
                    <strong>Campus Contact:</strong> {product.owner.phone}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="card card-body" style={{ marginTop: 22 }}>
            <h3 style={{ marginTop: 0 }}>Ratings &amp; Peer Reviews ({reviews.length})</h3>

            {!isOwner && !isDemo && (
              <form
                onSubmit={handleReviewSubmit}
                style={{
                  padding: 16,
                  background: 'var(--surface-muted)',
                  borderRadius: 12,
                  marginBottom: 20,
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: 8 }}>Leave a Review</div>
                {reviewMsg && (
                  <div className={`alert alert-${reviewMsg.type === 'success' ? 'success' : 'error'}`}>
                    {reviewMsg.text}
                  </div>
                )}
                <div style={{ marginBottom: 10 }}>
                  <StarRating rating={rating} interactive onChange={setRating} />
                </div>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Share how the handover, item condition, and return went..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary btn-sm" style={{ marginTop: 10 }} disabled={reviewBusy}>
                  {reviewBusy ? 'Submitting...' : user ? 'Post Review' : 'Sign In to Review'}
                </button>
              </form>
            )}

            {reviews.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                {isDemo
  ? 'Reviews are not available for demonstration products.'
  : 'No reviews yet. Borrow this item and be the first to rate it!'}
              </p>
            ) : (
              <div style={{ display: 'grid', gap: 14 }}>
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    style={{
                      borderBottom: '1px solid var(--border)',
                      paddingBottom: 14,
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                        <strong>{rev.reviewer?.name || 'Student'}</strong>
                        <StarRating rating={rev.rating} />
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {formatDate(rev.createdAt)}
                        </span>
                      </div>
                      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                        {rev.comment}
                      </p>
                    </div>
                    {(user?._id === rev.reviewer?._id || user?.role === 'admin') && (
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev._id)}
                        className="btn btn-danger btn-sm"
                        title="Delete review"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="card card-body" style={{ position: 'sticky', top: 88 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>
              {formatRate(product.dailyRate)}
            </div>
            {product.depositAmount > 0 && (
              <span className="badge badge-amber">
                Refundable deposit: ₹{product.depositAmount}
              </span>
            )}
          </div>

          {!isDemo && (
  <div className="alert alert-info" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
    <Info size={17} style={{ flexShrink: 0, marginTop: 2 }} />
    <span style={{ fontSize: '0.84rem' }}>
      <strong>No online payment required.</strong> Submit a booking request now and settle
      in person (cash/UPI or free share) when picking up on campus.
    </span>
  </div>
)}

          {isDemo ? (
  <div className="alert alert-info">
    <strong>Demo Only - Not Available for Rental</strong>
    <p style={{ margin: '8px 0 0' }}>
      This product is displayed for demonstration purposes only.
      Rental bookings and payments are not permitted.
    </p>
    <Link
      to="/marketplace"
      className="btn btn-outline"
      style={{ marginTop: 12, width: '100%' }}
    >
      Explore Other Products
    </Link>
  </div>
) : isOwner ? (
            <div style={{ display: 'grid', gap: 10 }}>
              <div className="alert alert-success" style={{ marginBottom: 4 }}>
                This is your listing. Manage requests or availability anytime.
              </div>
              <Link to={`/edit-item/${product._id}`} className="btn btn-primary">
                Edit This Listing
              </Link>
              <Link to="/dashboard" className="btn btn-outline">
                View Incoming Requests
              </Link>
            </div>
          ) : (
            <form onSubmit={handleBooking}>
              {bookingMsg && (
                <div className={`alert alert-${bookingMsg.type === 'success' ? 'success' : 'error'}`}>
                  {bookingMsg.text}
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-control"
                    min={today}
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (e.target.value > endDate) setEndDate(e.target.value);
                    }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Return Date</label>
                  <input
                    type="date"
                    className="form-control"
                    min={startDate || today}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Preferred Campus Pickup Spot</label>
                <input
                  type="text"
                  className="form-control"
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  placeholder="e.g., Central Library Entrance"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Message to Owner (Optional)</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Mention exam date, club event, or preferred handover time..."
                />
              </div>

              <div
                style={{
                  background: 'var(--surface-muted)',
                  borderRadius: 10,
                  padding: 14,
                  marginBottom: 16,
                  display: 'grid',
                  gap: 6,
                  fontSize: '0.9rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Duration</span>
                  <strong>{totalDays} day(s)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Estimated In-Person Total</span>
                  <strong>{formatCurrency(estimatedTotal)}</strong>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={bookingBusy || !product.isAvailable || totalDays < 1}
              >
                <Calendar size={16} />
                {!product.isAvailable
                  ? 'Currently Unavailable'
                  : bookingBusy
                    ? 'Sending Request...'
                    : user
                      ? 'Request Rental Booking'
                      : 'Sign In to Book'}
              </button>

              {bookingMsg?.type === 'success' && (
                <Link
                  to="/dashboard"
                  className="btn btn-emerald"
                  style={{ width: '100%', marginTop: 10 }}
                >
                  <CheckCircle2 size={16} /> Go to My Bookings
                </Link>
              )}
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
