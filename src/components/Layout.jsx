import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Target, BookOpen, Award, User } from 'lucide-react';
import Sidebar from './Sidebar';
import HeaderBar from './HeaderBar';
import QuickNotesModal from './QuickNotesModal';
import PageTransition from './PageTransition';
import './Layout.css';

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('mechprep-sidebar-collapsed') === '1';
    } catch {
      return false;
    }
  });

  const location = useLocation();
  const path = location.pathname;

  useEffect(() => {
    try {
      localStorage.setItem('mechprep-sidebar-collapsed', sidebarCollapsed ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, [sidebarCollapsed]);

  return (
    <div className={`marks-app-layout ${sidebarCollapsed ? 'sidebar-is-collapsed' : ''}`}>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {/* Fixed Left Navigation Sidebar */}
      <Sidebar
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />

      {/* Main Right Content Panel */}
      <div className="marks-main-wrapper">
        <HeaderBar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

        <main id="main-content" className="marks-workspace-container" tabIndex={-1}>
          <PageTransition key={path}>
            {children}
          </PageTransition>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile">
        <Link
          to="/"
          className={`bottom-nav-item ${path === '/' ? 'active' : ''}`}
          aria-current={path === '/' ? 'page' : undefined}
        >
          <Home size={19} aria-hidden="true" />
          <span>Home</span>
        </Link>
        <Link
          to="/oa-practice"
          className={`bottom-nav-item ${path === '/oa-practice' ? 'active' : ''}`}
          aria-current={path === '/oa-practice' ? 'page' : undefined}
        >
          <Target size={19} aria-hidden="true" />
          <span>Practice</span>
        </Link>
        <Link
          to="/revision"
          className={`bottom-nav-item ${path === '/revision' ? 'active' : ''}`}
          aria-current={path === '/revision' ? 'page' : undefined}
        >
          <BookOpen size={19} aria-hidden="true" />
          <span>Revise</span>
        </Link>
        <Link
          to="/tests"
          className={`bottom-nav-item ${path === '/tests' ? 'active' : ''}`}
          aria-current={path === '/tests' ? 'page' : undefined}
        >
          <Award size={19} aria-hidden="true" />
          <span>Tests</span>
        </Link>
        <Link
          to="/profile"
          className={`bottom-nav-item ${path === '/profile' ? 'active' : ''}`}
          aria-current={path === '/profile' ? 'page' : undefined}
        >
          <User size={19} aria-hidden="true" />
          <span>Profile</span>
        </Link>
      </nav>

      {/* Global Floating Quick Notes Scratchpad */}
      <QuickNotesModal />
    </div>
  );
}
