export const CATEGORIES = [
  'All',
  'Electronics',
  'Books & Notes',
  'Lab & Engineering',
  'Sports & Fitness',
  'Musical Instruments',
  'Photography',
  'Dorm & Daily Needs',
  'Other',
];

export const CONDITIONS = ['All', 'Like New', 'Good', 'Fair'];

export function formatRate(amount) {
  const num = Number(amount) || 0;
  if (num === 0) return 'Free Share';
  return `₹${num}/day`;
}

export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  if (num === 0) return 'Free';
  return `₹${num}`;
}

export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function toInputDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getInitials(name = 'User') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}
