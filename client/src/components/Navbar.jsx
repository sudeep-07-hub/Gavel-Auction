import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../hooks/useNotifications';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // Always call hooks unconditionally (React rules of hooks)
  const notifData = useNotifications();
  const notifications = isAuthenticated ? notifData.notifications : [];
  const unreadCount = isAuthenticated ? notifData.unreadCount : 0;
  const markAllRead = isAuthenticated ? notifData.markAllRead : () => {};

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Relative time helper
  const relativeTime = (isoDate) => {
    const diff = Date.now() - new Date(isoDate).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  const formatEmail = (email) => {
    if (!email) return '';
    return email.length > 20 ? email.substring(0, 20) + '...' : email;
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    ...(isAuthenticated ? [{ name: 'Dashboard', path: '/dashboard' }] : []),
    ...(isAuthenticated && user?.role === 'seller' ? [{ name: 'Create Auction', path: '/create' }] : [])
  ];

  return (
    <nav className={`sticky top-0 z-50 w-full h-16 bg-auction-bg transition-all duration-300 ${isScrolled ? 'border-b border-[#C9A84C33]' : 'border-b border-auction-border'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
        
        {/* Left Side: Logo & Navigation */}
        <div className="flex items-center space-x-12">
          <Link to="/" className="flex-shrink-0">
            <span className="font-cormorant italic text-3xl text-auction-gold">
              GAVEL
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.path}
              className={`font-mono text-xs uppercase tracking-widest transition-colors duration-150 ${
                location.pathname === link.path
                  ? 'text-auction-gold'
                  : 'text-auction-muted hover:text-auction-text'
              }`}
            >
              {link.name}
            </Link>
          ))}
          </div>
        </div>

        {/* Right Side */}
        <div className="hidden md:flex items-center space-x-6">
          {isAuthenticated ? (
            <>
              {/* Notification Bell */}
              <div className="relative flex items-center" ref={dropdownRef}>
                <button
                  onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                  className="relative text-auction-muted hover:text-auction-gold transition-colors duration-150"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-auction-gold text-auction-bg font-mono text-2xs">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* Notification Dropdown */}
                {showNotifDropdown && (
                  <div className="absolute top-10 right-0 w-[320px] max-h-[400px] bg-auction-card border border-auction-border flex flex-col shadow-2xl z-50">
                    <div className="flex justify-between items-center p-4 border-b border-auction-border shrink-0">
                      <span className="font-mono text-xs uppercase text-auction-text">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={() => {
                            markAllRead();
                            setShowNotifDropdown(false);
                          }}
                          className="font-mono text-xs text-auction-gold hover:text-auction-gold-light transition-colors"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="overflow-y-auto overflow-x-hidden flex-1 custom-scrollbar-nav">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center">
                          <p className="font-sans text-xs italic text-auction-muted">No notifications yet</p>
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif._id}
                            className={`flex gap-3 p-4 border-b border-auction-border last:border-b-0 ${notif.read ? 'opacity-60' : ''}`}
                          >
                            <div className="mt-1 shrink-0">
                              <div className={`w-1.5 h-1.5 rounded-full ${notif.read ? 'bg-transparent border border-auction-border' : 'bg-auction-gold'}`}></div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-sans text-xs text-auction-text line-clamp-2 leading-relaxed">
                                {notif.message}
                              </p>
                            </div>
                            <div className="shrink-0">
                              <span className="font-mono text-2xs text-auction-muted whitespace-nowrap">
                                {relativeTime(notif.createdAt)}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Email */}
              <span className="font-mono text-xs text-auction-muted">
                {formatEmail(user?.email)}
              </span>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="font-mono text-xs uppercase text-auction-muted hover:text-auction-red transition-colors duration-150"
              >
                Logout
              </button>
            </>
          ) : (
            <div className="flex items-center space-x-4">
              <Link to="/login" className="btn-ghost px-4 py-2 text-xs">
                Login
              </Link>
              <Link to="/register" className="btn-gold px-4 py-2 text-xs">
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="md:hidden flex items-center">
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="text-auction-gold hover:text-auction-gold-light transition-colors"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {isMobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-16 bg-auction-bg border-t border-auction-border flex flex-col z-40">
          <div className="flex flex-col p-6 space-y-6">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`font-mono text-sm uppercase tracking-widest ${
                  location.pathname === link.path
                    ? 'text-auction-gold'
                    : 'text-auction-muted hover:text-auction-text'
                }`}
              >
                {link.name}
              </Link>
            ))}
            
            <div className="pt-6 border-t border-auction-border flex flex-col space-y-6">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-auction-muted">Signed in as {formatEmail(user?.email)}</span>
                    <div className="relative">
                      <span className="font-mono text-xs text-auction-gold uppercase tracking-widest">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="ml-2 inline-flex h-4 w-4 items-center justify-center rounded-full bg-auction-gold text-auction-bg font-mono text-2xs">
                          {unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      handleLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="font-mono text-sm uppercase text-auction-red text-left tracking-widest"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <div className="flex flex-col space-y-4">
                  <Link to="/login" onClick={() => setIsMobileMenuOpen(false)} className="btn-ghost w-full text-center py-3 text-xs">
                    Login
                  </Link>
                  <Link to="/register" onClick={() => setIsMobileMenuOpen(false)} className="btn-gold w-full text-center py-3 text-xs">
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar-nav::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar-nav::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar-nav::-webkit-scrollbar-thumb { background: #2A2D35; border-radius: 2px; }
        .custom-scrollbar-nav::-webkit-scrollbar-thumb:hover { background: #C9A84C; }
      `}</style>
    </nav>
  );
};

export default Navbar;
