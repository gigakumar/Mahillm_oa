import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Menu,
  X,
  Calculator,
  Flame,
  Sun,
  Moon
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useScore } from '../contexts/ScoreContext';
import { useTheme } from '../contexts/ThemeContext';
import CommandPalette from './CommandPalette';
import GateCalculatorModal from './GateCalculatorModal';
import './HeaderBar.css';

export default function HeaderBar({ mobileOpen, setMobileOpen }) {
  const { user } = useAuth();
  const { scoreData } = useScore();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [calcOpen, setCalcOpen] = React.useState(false);

  const rawName = user?.displayName || user?.email?.split('@')[0] || 'Aspirant';
  const firstName = rawName.split(' ')[0];
  const initials =
    rawName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0].toUpperCase())
      .join('') || 'M';

  return (
    <header className="header-bar">
      <div className="header-left">
        <button
          type="button"
          className="mobile-toggle-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>

        <button
          type="button"
          className="user-greeting-pill"
          onClick={() => navigate('/profile')}
          aria-label={`Profile for ${firstName}`}
        >
          {user?.photoURL ? (
            <img src={user.photoURL} alt="" className="user-avatar-img" />
          ) : (
            <span className="user-avatar-initials" aria-hidden="true">
              {initials}
            </span>
          )}
          <div className="greeting-text">
            <span className="greeting-name">{firstName}</span>
            <span className="branch-dropdown-tag">GATE &amp; CAT Prep</span>
          </div>
        </button>

        <CommandPalette />
      </div>

      <div className="header-right">
        <button
          type="button"
          className="header-stat-pill calc-pill"
          onClick={() => setCalcOpen(true)}
          aria-label="Open Scientific Calculator"
          title="Scientific Calculator"
        >
          <Calculator size={15} className="calc-icon" aria-hidden="true" />
          <span className="pill-val">Calc</span>
        </button>

        <GateCalculatorModal isOpen={calcOpen} onClose={() => setCalcOpen(false)} />

        {scoreData?.streak > 0 && (
          <div
            className="header-stat-pill streak-pill"
            title={`${scoreData.streak} day streak`}
            aria-label={`${scoreData.streak} day streak`}
          >
            <Flame size={15} className="streak-icon" aria-hidden="true" />
            <span className="pill-val tabular-nums">{scoreData.streak}d</span>
          </div>
        )}

        <button
          type="button"
          className="header-stat-pill xp-pill"
          onClick={() => navigate('/stats')}
          aria-label={`${scoreData?.xp || 0} XP, view progress`}
          title="View Progress & Stats"
        >
          <Sparkles size={15} className="xp-icon" aria-hidden="true" />
          <span className="pill-val tabular-nums">{scoreData?.xp || 0} XP</span>
        </button>

        <button
          type="button"
          className="header-theme-btn"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}
