const STATUS_STYLE = {
  pending: { className: 'badge badge-amber', label: 'Pending Approval' },
  approved: { className: 'badge badge-blue', label: 'Approved' },
  active: { className: 'badge badge-indigo', label: 'Picked Up (Active)' },
  returned: { className: 'badge badge-green', label: 'Returned' },
  rejected: { className: 'badge badge-rose', label: 'Rejected' },
  cancelled: { className: 'badge badge-slate', label: 'Cancelled' },
};

export default function StatusBadge({ status }) {
  const cfg = STATUS_STYLE[status] || { className: 'badge badge-slate', label: status };
  return <span className={cfg.className}>{cfg.label}</span>;
}
