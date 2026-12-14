import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  ClipboardCheck,
  BookMarked,
  User,
  Calendar,
  Sun,
  Moon,
  Sparkles,
  Swords,
  Brain,
  Layers,
  Compass,
  Bookmark,
  Activity,
  Mic,
  Target,
  GraduationCap,
  Clock,
  Boxes,
  Trophy,
  BarChart3,
  Cpu,
  History,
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
  const { theme, toggleTheme, uiMode, setUiMode } = useTheme();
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
      title: 'Overview',
      items: [
        { path: '/', label: 'Command Home', icon: Home },
        { path: '/planner', label: 'Study Planner', icon: Calendar },
        { path: '/intelligence', label: 'AI Intelligence', icon: Cpu },
        { path: '/stats', label: 'Analytics & XP', icon: BarChart3 },
      ],
    },
    {
      title: 'Practice & Mastery',
      items: [
        { path: '/tests', label: 'Tests & Mocks', icon: ClipboardCheck },
        { path: '/oa-practice', label: 'Practice & PYQs', icon: Sparkles },
        { path: '/revision', label: 'Spaced Revision', icon: Brain },
        { path: '/mistakes', label: 'Mistake Notebook', icon: BookMarked, badge: unresolvedCount },
        { path: '/bookmarks', label: 'Starred PYQs', icon: Bookmark },
      ],
    },
    {
      title: 'Arenas & Focus',
      items: [
        { path: '/duel', label: '1v1 Speed Duel', icon: Swords },
        { path: '/boss-fight', label: 'Boss Fight Arena', icon: Target },
        { path: '/mock-interview', label: 'AI Mock Interview', icon: Mic },
        { path: '/focus', label: 'Engine Focus Room', icon: Moon },
        { path: '/leaderboard', label: 'Leaderboard', icon: Trophy },
      ],
    },
    {
      title: 'Predictors & Reference',
      items: [
        { path: '/readiness', label: 'Readiness Radar', icon: Activity },
        { path: '/timeline', label: 'Study Timeline', icon: History },
        { path: '/formulas', label: 'Formula Sheets', icon: Layers },
        { path: '/syllabus', label: 'GATE Syllabus', icon: Target },
        { path: '/gate-predictor', label: 'GATE Predictor', icon: Compass },
        { path: '/college-predictor', label: 'M.Tech Predictor', icon: GraduationCap },
        { path: '/exam-strategy', label: 'Exam Strategy', icon: Clock },
      ],
    },
  ];

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'GATE Aspirant';
  const initials = displayName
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
            title="Go to Command Home"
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

        {/* Primary Navigation */}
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
          {!collapsed && (
            <div className="ui-style-switcher" role="group" aria-label="Visual style mode">
              <button
                type="button"
                className={`ui-style-btn ${uiMode === 'modern' ? 'active' : ''}`}
                aria-pressed={uiMode === 'modern'}
                onClick={() => setUiMode('modern')}
              >
                <Sparkles size={13} aria-hidden="true" />
                <span>Studio UI</span>
              </button>
              <button
                type="button"
                className={`ui-style-btn ${uiMode === 'classic' ? 'active' : ''}`}
                aria-pressed={uiMode === 'classic'}
                onClick={() => setUiMode('classic')}
              >
                <Boxes size={13} aria-hidden="true" />
                <span>3D Matrix</span>
              </button>
            </div>
          )}

          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
            {!collapsed && <span>{theme === 'dark' ? 'Light Paper' : 'Dark Blueprint'}</span>}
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
                <span className="sidebar-user-role">GATE ME · Profile</span>
              </div>
            )}
            {!collapsed && <User size={14} className="sidebar-user-caret" aria-hidden="true" />}
          </Link>
        </div>
      </aside>
    </>
  );
}
