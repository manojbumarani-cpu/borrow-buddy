import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BookOpenCheck, LogOut, PlusCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/formatters';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <BookOpenCheck size={20} />
          </span>
          <span>BorrowBuddy</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>
          <NavLink to="/marketplace" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Marketplace
          </NavLink>
          {user && (
            <>
              <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Dashboard
              </NavLink>
              <NavLink to="/list-item" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <PlusCircle size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                List Item
              </NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <ShieldCheck size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                  Admin
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <Link to="/dashboard" className="avatar-chip" title={user.email}>
                <span
                  className="avatar-circle"
                  style={{ backgroundColor: user.avatarColor || '#2563eb' }}
                >
                  {getInitials(user.name)}
                </span>
                <span>{user.name.split(' ')[0]}</span>
              </Link>
              <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm">
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Join Campus
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
