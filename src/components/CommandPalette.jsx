import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  ClipboardCheck,
  BookMarked,
  Layers,
  Activity,
  Mic,
  Swords,
  Compass,
  Calendar,
  Zap,
  ArrowRight,
  X,
  Cpu,
  BarChart3,
  Trophy,
  Target,
  Bookmark,
  History,
  Moon
} from 'lucide-react';
import './CommandPalette.css';

const QUICK_ACTIONS = [
  { id: 'practice', title: 'Practice & PYQs', sub: 'Adaptive & topic practice questions', icon: Sparkles, color: '#3b82f6', path: '/oa-practice' },
  { id: 'tests', title: 'Tests & Mocks Portal', sub: 'Full OA simulations & exam presets', icon: ClipboardCheck, color: '#0ea5e9', path: '/tests' },
  { id: 'intelligence', title: 'AI Intelligence Engine', sub: 'Cognitive diagnostics & mastery signals', icon: Cpu, color: '#8b5cf6', path: '/intelligence' },
  { id: 'stats', title: 'Analytics & XP', sub: 'Solve velocity, accuracy & streaks', icon: BarChart3, color: '#10b981', path: '/stats' },
  { id: 'formulas', title: 'Formula Revision Hub', sub: 'Interactive LaTeX sheets & flashcards', icon: Layers, color: '#14b8a6', path: '/formulas' },
  { id: 'readiness', title: 'Readiness & Skill Radar', sub: 'Study heatmap & company target readiness', icon: Activity, color: '#f59e0b', path: '/readiness' },
  { id: 'mistakes', title: 'Mistake Notebook', sub: 'Classify & resolve repeat error patterns', icon: BookMarked, color: '#ef4444', path: '/mistakes' },
  { id: 'bookmarks', title: 'Starred PYQs', sub: 'Your saved high-yield questions', icon: Bookmark, color: '#eab308', path: '/bookmarks' },
  { id: 'interview', title: 'AI Mock Interview', sub: 'Live voice technical & PSU interviewer', icon: Mic, color: '#a855f7', path: '/mock-interview' },
  { id: 'duel', title: '1v1 Speed Duel', sub: 'Real-time multiplayer mechanical duels', icon: Swords, color: '#f97316', path: '/duel' },
  { id: 'boss', title: 'Boss Fight Arena', sub: 'High-stakes streak survival mode', icon: Target, color: '#ec4899', path: '/boss-fight' },
  { id: 'planner', title: 'Study Planner', sub: 'Spaced repetition schedule & daily plan', icon: Calendar, color: '#3b82f6', path: '/planner' },
  { id: 'gate', title: 'GATE Rank Predictor', sub: 'Marks, rank & PSU cutoff analysis', icon: Compass, color: '#06b6d4', path: '/gate-predictor' },
  { id: 'syllabus', title: 'GATE Syllabus Tracker', sub: 'Track chapter-by-chapter completion', icon: Target, color: '#6366f1', path: '/syllabus' },
  { id: 'leaderboard', title: 'Global Leaderboard', sub: 'Compare standings across peers', icon: Trophy, color: '#f59e0b', path: '/leaderboard' },
  { id: 'timeline', title: 'Study Timeline', sub: 'Chronological activity & attempt log', icon: History, color: '#64748b', path: '/timeline' },
  { id: 'focus', title: 'Engine Focus Room', sub: 'Distraction-free study environment', icon: Moon, color: '#6366f1', path: '/focus' }
];

const TOPICS = [
  { name: 'Thermodynamics', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Thermodynamics' },
  { name: 'Fluid Mechanics', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Fluid%20Mechanics' },
  { name: 'Strength of Materials', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Strength%20of%20Materials' },
  { name: 'Heat Transfer', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Heat%20Transfer' },
  { name: 'Theory of Machines', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Theory%20of%20Machines' },
  { name: 'Manufacturing Engineering', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Manufacturing%20Engineering' },
  { name: 'Machine Design', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Machine%20Design' },
  { name: 'Engineering Mechanics', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Engineering%20Mechanics' },
  { name: 'Quantitative Aptitude', cat: 'Aptitude', path: '/oa-practice?cat=Quantitative%20Aptitude' }
];

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const filteredActions = QUICK_ACTIONS.filter(
    (a) =>
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      a.sub.toLowerCase().includes(query.toLowerCase())
  );

  const filteredTopics = TOPICS.filter(
    (t) =>
      t.name.toLowerCase().includes(query.toLowerCase()) ||
      t.cat.toLowerCase().includes(query.toLowerCase())
  );

  const totalResults = filteredActions.length + filteredTopics.length;

  const closePalette = () => {
    setOpen(false);
    setTimeout(() => triggerRef.current?.focus(), 0);
  };

  const handleSelect = (path) => {
    setOpen(false);
    navigate(path);
  };

  const handleKeyDownInMenu = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, totalResults));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + Math.max(1, totalResults)) % Math.max(1, totalResults));
    } else if (e.key === 'Enter' && totalResults > 0) {
      e.preventDefault();
      if (selectedIndex < filteredActions.length) {
        handleSelect(filteredActions[selectedIndex].path);
      } else {
        const topicItem = filteredTopics[selectedIndex - filteredActions.length];
        if (topicItem) handleSelect(topicItem.path);
      }
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="cmd-trigger-btn"
        onClick={() => setOpen(true)}
        aria-label="Search modules, topics, or commands (Command+K)"
        title="Press ⌘K to open command palette"
      >
        <Search size={14} aria-hidden="true" />
        <span className="cmd-trigger-text">Search modules or topics...</span>
        <kbd className="cmd-kbd">⌘K</kbd>
      </button>

      {open && (
        <div className="cmd-overlay" onClick={closePalette}>
          <div
            className="cmd-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDownInMenu}
          >
            <div className="cmd-header">
              <Search size={18} className="cmd-search-icon" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                className="cmd-input"
                aria-label="Search features, topics, or commands"
                placeholder="Type a feature, topic, or command..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
              />
              {query && (
                <button
                  type="button"
                  className="cmd-clear"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
              <button
                type="button"
                className="cmd-esc"
                onClick={closePalette}
                aria-label="Close command palette"
              >
                ESC
              </button>
            </div>

            <div className="cmd-body">
              {totalResults === 0 ? (
                <div className="cmd-empty">
                  <p>No matching commands found for "{query}"</p>
                </div>
              ) : (
                <>
                  {filteredActions.length > 0 && (
                    <div className="cmd-group">
                      <div className="cmd-group-label">Modules &amp; Tools</div>
                      {filteredActions.map((action, idx) => {
                        const Icon = action.icon;
                        const isSelected = idx === selectedIndex;
                        return (
                          <button
                            key={action.id}
                            type="button"
                            className={`cmd-item ${isSelected ? 'selected' : ''}`}
                            onClick={() => handleSelect(action.path)}
                            onMouseEnter={() => setSelectedIndex(idx)}
                          >
                            <div
                              className="cmd-item-icon"
                              style={{ color: action.color, background: `${action.color}18` }}
                            >
                              <Icon size={16} aria-hidden="true" />
                            </div>
                            <div className="cmd-item-text">
                              <span className="cmd-item-title">{action.title}</span>
                              <span className="cmd-item-sub">{action.sub}</span>
                            </div>
                            <ArrowRight size={14} className="cmd-item-arrow" aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {filteredTopics.length > 0 && (
                    <div className="cmd-group">
                      <div className="cmd-group-label">Direct Practice Topics</div>
                      {filteredTopics.map((topic, idx) => {
                        const itemIndex = filteredActions.length + idx;
                        const isSelected = itemIndex === selectedIndex;
                        return (
                          <button
                            key={topic.name}
                            type="button"
                            className={`cmd-item ${isSelected ? 'selected' : ''}`}
                            onClick={() => handleSelect(topic.path)}
                            onMouseEnter={() => setSelectedIndex(itemIndex)}
                          >
                            <div
                              className="cmd-item-icon"
                              style={{ color: 'var(--warning-text)', background: 'var(--warning-soft)' }}
                            >
                              <Zap size={16} aria-hidden="true" />
                            </div>
                            <div className="cmd-item-text">
                              <span className="cmd-item-title">{topic.name}</span>
                              <span className="cmd-item-sub">{topic.cat} practice drill</span>
                            </div>
                            <ArrowRight size={14} className="cmd-item-arrow" aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="cmd-footer">
              <span>Use <kbd>↑</kbd> <kbd>↓</kbd> to navigate</span>
              <span><kbd>↵</kbd> to open</span>
              <span><kbd>ESC</kbd> to close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
