import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, Save } from 'lucide-react';
import api, { resolveImageSrc } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, CONDITIONS } from '../utils/formatters';

export default function AddEditProductPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Electronics');
  const [condition, setCondition] = useState('Good');
  const [dailyRate, setDailyRate] = useState('0');
  const [depositAmount, setDepositAmount] = useState('0');
  const [campusLocation, setCampusLocation] = useState(user?.campusLocation || '');
  const [isAvailable, setIsAvailable] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/products/${id}`)
      .then(({ data }) => {
        const p = data.product;
        setTitle(p.title);
        setDescription(p.description);
        setCategory(p.category);
        setCondition(p.condition);
        setDailyRate(String(p.dailyRate));
        setDepositAmount(String(p.depositAmount || 0));
        setCampusLocation(p.campusLocation);
        setIsAvailable(p.isAvailable);
        if (p.imageUrl) setPreviewUrl(resolveImageSrc(p.imageUrl));
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load item for editing.');
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      formData.append('condition', condition);
      formData.append('dailyRate', dailyRate || '0');
      formData.append('depositAmount', depositAmount || '0');
      formData.append('campusLocation', campusLocation);
      formData.append('isAvailable', String(isAvailable));
      if (imageFile) {
        formData.append('image', imageFile);
      }

      if (isEdit) {
        await api.put(`/products/${id}`, formData);
        navigate(`/products/${id}`);
      } else {
        const { data } = await api.post('/products', formData);
        navigate(`/products/${data.product._id}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save listing.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="container section">
        <div className="empty-state">Loading listing editor...</div>
      </div>
    );
  }

  return (
    <div className="container section" style={{ maxWidth: 760 }}>
      <div className="section-header">
        <div>
          <h2>{isEdit ? 'Edit Campus Listing' : 'Share or Rent Out an Item'}</h2>
          <p className="section-subtitle">
            Set daily rate to ₹0 if you want to offer it as a Free Campus Share.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card card-body">
        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label className="form-label">Item Title</label>
          <input
            type="text"
            className="form-control"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Casio Scientific Calculator fx-991EX"
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-control"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Condition</label>
            <select
              className="form-control"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            >
              {CONDITIONS.filter((c) => c !== 'All').map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Daily Rate (₹ — enter 0 for Free Share)</label>
            <input
              type="number"
              min="0"
              className="form-control"
              value={dailyRate}
              onChange={(e) => setDailyRate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Optional Refundable Cash Deposit (₹)</label>
            <input
              type="number"
              min="0"
              className="form-control"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Campus Pickup Location</label>
          <input
            type="text"
            className="form-control"
            value={campusLocation}
            onChange={(e) => setCampusLocation(e.target.value)}
            placeholder="e.g., Hostel Block C Lobby or Central Library"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Description &amp; Included Accessories</label>
          <textarea
            className="form-control"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe condition, accessories included, and any borrowing guidelines..."
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Product Photo (JPG, PNG, WEBP up to 5MB)</label>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: 20,
              border: '2px dashed var(--border)',
              borderRadius: 12,
              cursor: 'pointer',
              background: 'var(--surface-muted)',
              color: 'var(--text-muted)',
              fontWeight: 600,
            }}
          >
            <ImagePlus size={20} />
            <span>{imageFile ? imageFile.name : 'Click to upload an image'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </label>
          {previewUrl && (
            <div style={{ marginTop: 12, maxWidth: 320, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)' }}>
              <img src={previewUrl} alt="Preview" />
            </div>
          )}
        </div>

        {isEdit && (
          <div className="form-group">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
              />
              <span>Item is currently available for new rental requests</span>
            </label>
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => navigate(-1)} className="btn btn-outline">
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} />
            {saving ? 'Saving...' : isEdit ? 'Update Listing' : 'Publish Listing'}
          </button>
        </div>
      </form>
    </div>
  );
}
