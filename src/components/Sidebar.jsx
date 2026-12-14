import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  ClipboardCheck,
  BookMarked,
  User,
  Sun,
  Moon,
  Sparkles,
  Brain,
  Layers,
  Bookmark,
  BarChart3,
  PanelLeftClose,
  PanelLeftOpen,
  X
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useUserData } from '../contexts/UserDataContext';
import './Sidebar.css';

export default function Sidebar({ mobileOpen, setMobileOpen, collapsed = false, setCollapsed }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { mistakes } = useUserData();

  const unresolvedCount = Object.values(mistakes || {}).filter((m) => !m.isResolved).length;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, setMobileOpen]);

  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const navGroups = [
    {
      title: 'Practice',
      items: [
        { path: '/', label: 'Home', icon: Home },
        { path: '/oa-practice', label: 'Practice & PYQs', icon: Sparkles },
        { path: '/tests', label: 'Mock Tests', icon: ClipboardCheck },
        { path: '/revision', label: 'Spaced Revision', icon: Brain },
        { path: '/mistakes', label: 'Mistake Notebook', icon: BookMarked, badge: unresolvedCount },
      ],
    },
    {
      title: 'Reference & Progress',
      items: [
        { path: '/stats', label: 'Progress & Stats', icon: BarChart3 },
        { path: '/formulas', label: 'Formula Sheets', icon: Layers },
        { path: '/bookmarks', label: 'Bookmarked', icon: Bookmark },
      ],
    },
  ];

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Aspirant';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'M';

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar-container ${mobileOpen ? 'mobile-open' : ''} ${collapsed ? 'is-collapsed' : ''}`}
        aria-label="Workspace sidebar"
      >
        {/* Brand Header */}
        <div className="sidebar-header-row">
          <button
            type="button"
            className="sidebar-brand"
            onClick={() => {
              navigate('/');
              setMobileOpen(false);
            }}
            title="Go to Home"
          >
            <div className="brand-icon-box">
              <img src="/logo.png" alt="" className="brand-logo-img" />
            </div>
            {!collapsed && (
              <span className="brand-name">
                MahiLLM <span className="brand-sub">PREP</span>
              </span>
            )}
          </button>

          {setCollapsed && (
            <button
              type="button"
              className="sidebar-collapse-btn"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          )}

          <button
            type="button"
            className="sidebar-mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Streamlined Primary Navigation */}
        <nav className="sidebar-nav" aria-label="Primary">
          {navGroups.map((group) => (
            <div key={group.title} className="nav-group">
              {!collapsed && <div className="nav-group-title">{group.title}</div>}
              <ul className="nav-group-list">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        className={`sidebar-link ${active ? 'active' : ''}`}
                        aria-current={active ? 'page' : undefined}
                        title={collapsed ? item.label : undefined}
                        onClick={() => setMobileOpen(false)}
                      >
                        <Icon size={17} className="sidebar-link-icon" aria-hidden="true" />
                        {!collapsed && <span className="sidebar-link-label">{item.label}</span>}
                        {!collapsed && item.badge > 0 && (
                          <span className="nav-badge" aria-label={`${item.badge} unresolved`}>
                            {item.badge}
                          </span>
                        )}
                        {collapsed && item.badge > 0 && <span className="nav-dot-badge" aria-hidden="true" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Controls */}
        <div className="sidebar-footer">
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
            {!collapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
          </button>

          <Link
            to="/profile"
            className={`sidebar-user-chip ${isActive('/profile') ? 'active' : ''}`}
            aria-current={isActive('/profile') ? 'page' : undefined}
            onClick={() => setMobileOpen(false)}
            title={collapsed ? `${displayName} — Profile` : undefined}
          >
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="sidebar-user-avatar" />
            ) : (
              <span className="sidebar-user-initials" aria-hidden="true">
                {initials}
              </span>
            )}
            {!collapsed && (
              <div className="sidebar-user-meta">
                <span className="sidebar-user-name">{displayName}</span>
                <span className="sidebar-user-role">Account &amp; Settings</span>
              </div>
            )}
            {!collapsed && <User size={14} className="sidebar-user-caret" aria-hidden="true" />}
          </Link>
        </div>
      </aside>
    </>
  );
}
