import { BookOpenCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BookOpenCheck size={20} />
          <div>
            <strong style={{ color: '#fff' }}>BorrowBuddy</strong>
            <div style={{ fontSize: '0.82rem', opacity: 0.78 }}>
              Smart Campus Rental &amp; Resource Sharing • Zero Online Payment Hassle
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 18, fontSize: '0.88rem' }}>
          <Link to="/marketplace">Browse Items</Link>
          <Link to="/list-item">Share an Item</Link>
          <Link to="/dashboard">My Rentals</Link>
        </div>
      </div>
    </footer>
  );
}
