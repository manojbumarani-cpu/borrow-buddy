
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie,
  Cell, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';

import {
  Package, CheckCircle, Clock, RotateCcw,
  Wallet, CalendarDays, BarChart3
} from 'lucide-react';

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(Number(value) || 0);
const COLORS = [
  '#2563eb', '#059669', '#f59e0b',
  '#8b5cf6', '#ef4444', '#06b6d4',
  '#ec4899', '#64748b'
];

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="card card-body">
      <Icon size={23} color={color} />
      <div style={{
        color: 'var(--text-muted)',
        fontSize: '0.85rem',
        marginTop: 10
      }}>
        {label}
      </div>
      <strong style={{ fontSize: '1.7rem', color }}>
        {value}
      </strong>
    </div>
  );
}

function EmptyChart({ message }) {
  return (
    <div className="empty-state" style={{ padding: 40 }}>
      {message}
    </div>
  );
}

export default function ProductAnalytics({
  products = [],
  rentals = []
}) {
  const completed = rentals.filter(
    r => r.status === 'returned'
  );

  const active = rentals.filter(
    r => r.status === 'active'
  );

  const available = products.filter(
    p => p.isAvailable && p.isApproved !== false
  );

  const earnings = completed.reduce(
    (sum, r) => sum + (Number(r.estimatedTotal) || 0), 0
  );

  const rentalDays = completed.reduce(
    (sum, r) => sum + (Number(r.totalDays) || 0), 0
  );

  // Product category distribution
  const categories = {};

  products.forEach(p => {
    const category = p.category || 'Other';
    categories[category] = (categories[category] || 0) + 1;
  });

  const categoryData = Object.entries(categories).map(
    ([name, value]) => ({ name, value })
  );

  // Rental status distribution
  const statuses = {};

  rentals.forEach(r => {
    const status = r.status || 'unknown';
    statuses[status] = (statuses[status] || 0) + 1;
  });

  const statusData = Object.entries(statuses).map(
    ([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value
    })
  );

  // Last six months
  const monthlyData = Array.from({ length: 6 }, (_, i) => {
    const now = new Date();
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - 5 + i,
      1
    );

    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      month: date.toLocaleDateString('en-IN', {
        month: 'short',
        year: '2-digit'
      }),
      requests: 0,
      earnings: 0
    };
  });

  function monthKey(value) {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return null;

    return `${date.getFullYear()}-${date.getMonth()}`;
  }

  rentals.forEach(r => {
    const month = monthlyData.find(
      m => m.key === monthKey(r.createdAt)
    );

    if (month) month.requests += 1;
  });

  completed.forEach(r => {
    const month = monthlyData.find(
      m => m.key === monthKey(r.returnedAt)
    );

    if (month) {
      month.earnings += Number(r.estimatedTotal) || 0;
    }
  });

  // Individual product performance
  const performance = products.map(product => {
    const productRentals = rentals.filter(
      r => String(r.product?._id || r.product) ===
        String(product._id)
    );

    const returned = productRentals.filter(
      r => r.status === 'returned'
    );

    return {
      id: product._id,
      title: product.title,
      category: product.category,
      available: product.isAvailable &&
        product.isApproved !== false,
      requests: productRentals.length,
      completed: returned.length,
      earnings: returned.reduce(
        (sum, r) => sum + (Number(r.estimatedTotal) || 0),
        0
      )
    };
  }).sort(
    (a, b) => b.completed - a.completed ||
      b.earnings - a.earnings
  );

  return (
    <div style={{ display: 'grid', gap: 24 }}>

      <div>
        <h2 style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <BarChart3 size={25} />
          Product Analytics
        </h2>

        <p className="section-subtitle">
          Track your listings, rental performance and
          estimated earnings.
        </p>
      </div>

      {/* Statistics cards */}
      <div className="grid-3">

        <StatCard
          label="Total Products"
          value={products.length}
          icon={Package}
          color="#2563eb"
        />

        <StatCard
          label="Available Products"
          value={available.length}
          icon={CheckCircle}
          color="#059669"
        />

        <StatCard
          label="Active Rentals"
          value={active.length}
          icon={Clock}
          color="#f59e0b"
        />

        <StatCard
          label="Completed Rentals"
          value={completed.length}
          icon={RotateCcw}
          color="#8b5cf6"
        />

        <StatCard
          label="Estimated Earnings"
          value={formatCurrency(earnings)}
          icon={Wallet}
          color="#059669"
        />

        <StatCard
          label="Completed Rental Days"
          value={rentalDays}
          icon={CalendarDays}
          color="#2563eb"
        />

      </div>

      {/* Payment information */}
      <div className="card card-body">
        <p style={{
          margin: 0,
          fontSize: '0.88rem',
          color: 'var(--text-muted)'
        }}>
          Estimated earnings include completed rentals only
          and exclude refundable deposits. Actual payments
          are settled in person and are not verified by
          BorrowBuddy.
        </p>
      </div>

      {/* Monthly rental requests */}
      <div className="card card-body">
        <h3>Monthly Rental Requests</h3>

        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar
              dataKey="requests"
              name="Rental Requests"
              fill="#2563eb"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Estimated earnings trend */}
      <div className="card card-body">
        <h3>Monthly Estimated Earnings</h3>

        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis tickFormatter={v => `₹${v}`} />
            <Tooltip formatter={v => formatCurrency(v)} />
            <Line
              type="monotone"
              dataKey="earnings"
              name="Estimated Earnings"
              stroke="#059669"
              strokeWidth={3}
              dot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Distribution charts */}
      <div className="grid-2">

        <div className="card card-body">
          <h3>Product Categories</h3>

          {categoryData.length === 0 ? (
            <EmptyChart message="List products to view category analytics." />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {categoryData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card card-body">
          <h3>Rental Status Breakdown</h3>

          {statusData.length === 0 ? (
            <EmptyChart message="No rental requests recorded yet." />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {statusData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

      </div>

      {/* Product performance table */}
      <div className="card card-body">
        <h3>Product Performance</h3>

        {performance.length === 0 ? (
          <EmptyChart message="Your product performance will appear here once you list items." />
        ) : (
          <div className="table-wrap" style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Availability</th>
                  <th>Requests</th>
                  <th>Completed</th>
                  <th>Est. Earnings</th>
                </tr>
              </thead>

              <tbody>
                {performance.map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.title}</strong></td>
                    <td>{p.category}</td>
                    <td>
                      <span className={`badge ${
                        p.available ? 'badge-green' : 'badge-rose'
                      }`}>
                        {p.available ? 'Available' : 'Unavailable'}
                      </span>
                    </td>
                    <td>{p.requests}</td>
                    <td>{p.completed}</td>
                    <td>
                      <strong>{formatCurrency(p.earnings)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
import { formatCurrency } from '../utils/formatters';
    </div>
  );
}
