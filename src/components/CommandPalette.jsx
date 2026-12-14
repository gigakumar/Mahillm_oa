import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  ClipboardCheck,
  BookMarked,
  Layers,
  Brain,
  Zap,
  ArrowRight,
  X,
  BarChart3,
  Bookmark
} from 'lucide-react';
import './CommandPalette.css';

const QUICK_ACTIONS = [
  { id: 'practice', title: 'Practice & PYQs', sub: 'GATE Mechanical & CAT practice questions', icon: Sparkles, color: '#3b82f6', path: '/oa-practice' },
  { id: 'tests', title: 'Mock Tests', sub: 'CAT & GATE timed mock exams', icon: ClipboardCheck, color: '#0ea5e9', path: '/tests' },
  { id: 'revision', title: 'Spaced Revision', sub: 'Review due concepts & retention queue', icon: Brain, color: '#8b5cf6', path: '/revision' },
  { id: 'mistakes', title: 'Mistake Notebook', sub: 'Re-attempt & resolve past errors', icon: BookMarked, color: '#ef4444', path: '/mistakes' },
  { id: 'stats', title: 'Progress & Stats', sub: 'Solve velocity, accuracy & streaks', icon: BarChart3, color: '#10b981', path: '/stats' },
  { id: 'formulas', title: 'Formula Sheets', sub: 'Quick-reference mechanical formulas', icon: Layers, color: '#14b8a6', path: '/formulas' },
  { id: 'bookmarks', title: 'Bookmarked Questions', sub: 'Saved questions for later review', icon: Bookmark, color: '#eab308', path: '/bookmarks' },
];

const TOPICS = [
  { name: 'CAT Quant (PYQs & Practice)', cat: 'CAT', path: '/oa-practice?cat=CAT%20Quant' },
  { name: 'CAT DILR (Sets & Puzzles)', cat: 'CAT', path: '/oa-practice?cat=CAT%20DILR' },
  { name: 'CAT VARC (RC & Verbal)', cat: 'CAT', path: '/oa-practice?cat=CAT%20VARC' },
  { name: 'Thermodynamics', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Thermodynamics' },
  { name: 'Fluid Mechanics', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Fluid%20Mechanics' },
  { name: 'Strength of Materials', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Strength%20of%20Materials' },
  { name: 'Heat Transfer', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Heat%20Transfer' },
  { name: 'Manufacturing Engineering', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Manufacturing%20Engineering' },
  { name: 'Machine Design', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Machine%20Design' },
  { name: 'Theory of Machines', cat: 'Mechanical', path: '/oa-practice?cat=Mechanical%20Engineering&topic=Theory%20of%20Machines' },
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
        aria-label="Search modules or topics (Command+K)"
        title="Press ⌘K to search"
      >
        <Search size={14} aria-hidden="true" />
        <span className="cmd-trigger-text">Search CAT, GATE, or topics...</span>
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
                aria-label="Search features or topics"
                placeholder="Type CAT, Thermodynamics, Mock Tests..."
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
                  <p>No matching results for &ldquo;{query}&rdquo;</p>
                </div>
              ) : (
                <>
                  {filteredActions.length > 0 && (
                    <div className="cmd-group">
                      <div className="cmd-group-label">Navigation</div>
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
                      <div className="cmd-group-label">Practice Tracks</div>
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
                              <span className="cmd-item-sub">{topic.cat}</span>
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
