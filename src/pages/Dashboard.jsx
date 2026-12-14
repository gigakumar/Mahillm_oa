import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useUserData } from '../contexts/UserDataContext';
import { useScore } from '../contexts/ScoreContext';
import AIStudyCoach from '../components/AIStudyCoach';
import {
  Target,
  TrendingUp,
  AlertTriangle,
  Layers,
  Cog,
  Flame,
  Droplets,
  Factory,
  Compass,
  Sliders,
  Zap,
  ClipboardCheck,
  BookOpen,
  Calculator,
  Puzzle,
  ArrowRight,
  X
} from 'lucide-react';
import './Dashboard.css';

const CAT_TRACKS = [
  {
    id: 'cat_quant',
    title: 'CAT Quantitative Aptitude',
    subtitle: '1,151 PYQs & topic drills · Arithmetic, Algebra, Geometry',
    route: '/oa-practice?cat=CAT%20Quant',
    icon: Calculator,
    badge: 'CAT PYQs + Practice',
  },
  {
    id: 'cat_dilr',
    title: 'CAT DILR',
    subtitle: '663 questions · Tables, Grids, Games & Caselets',
    route: '/oa-practice?cat=CAT%20DILR',
    icon: Puzzle,
    badge: 'With Full Sets',
  },
  {
    id: 'cat_varc',
    title: 'CAT VARC',
    subtitle: '936 questions · Reading Comprehension, Para Summary, Jumbles',
    route: '/oa-practice?cat=CAT%20VARC',
    icon: BookOpen,
    badge: 'With Passages',
  },
];

const MECH_TRACKS = [
  { name: 'Thermodynamics', count: '4,888 Qs', icon: Flame },
  { name: 'Fluid Mechanics', count: '2,825 Qs', icon: Droplets },
  { name: 'Manufacturing Engineering', count: '2,803 Qs', icon: Factory },
  { name: 'Heat Transfer', count: '2,266 Qs', icon: Zap },
  { name: 'Strength of Materials', count: '1,754 Qs', icon: Layers },
  { name: 'Machine Design', count: '1,616 Qs', icon: Cog },
  { name: 'Theory of Machines', count: '1,176 Qs', icon: Compass },
  { name: 'Engineering Mechanics', count: '968 Qs', icon: Target },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { scoreData } = useScore();
  const { masteryScores, mistakes, questionProgress, spacedRepetition, topicElo } = useUserData();

  const [userTargetGoal, setUserTargetGoal] = useState(() =>
    parseInt(localStorage.getItem('mahi_daily_target') || '15', 10)
  );
  const [showGoalModal, setShowGoalModal] = useState(false);
  const goalDialogRef = useRef(null);

  useEffect(() => {
    document.title = 'Home — MahiLLM Prep';
  }, []);

  useEffect(() => {
    const dialog = goalDialogRef.current;
    if (!dialog) return;
    if (showGoalModal && !dialog.open) {
      dialog.showModal();
    } else if (!showGoalModal && dialog.open) {
      dialog.close();
    }
  }, [showGoalModal]);

  const questionsSolvedToday = Object.values(questionProgress || {}).filter((prog) => {
    if (!prog.updatedAt) return false;
    return new Date(prog.updatedAt).toDateString() === new Date().toDateString();
  }).length;

  const targetDailyGoal = Math.max(userTargetGoal, questionsSolvedToday > userTargetGoal ? Math.ceil(questionsSolvedToday / 15) * 15 : userTargetGoal);
  const goalPercent = Math.min(100, Math.round((questionsSolvedToday / targetDailyGoal) * 100));

  const setCustomGoal = (newGoal) => {
    setUserTargetGoal(newGoal);
    try {
      localStorage.setItem('mahi_daily_target', newGoal.toString());
    } catch {
      // Ignore storage errors
    }
    setShowGoalModal(false);
  };

  const totalSolved = Object.keys(questionProgress || {}).length;
  const correctCount = Object.values(questionProgress || {}).filter((p) => p.status === 'correct').length;
  const accuracyPct = totalSolved > 0 ? Math.round((correctCount / totalSolved) * 100) : 0;
  const unresolvedMistakes = Object.values(mistakes || {}).filter((m) => !m.isResolved).length;
  const coveredTopics = Object.keys(masteryScores || {}).length;
  const firstName = (user?.displayName || user?.email?.split('@')[0] || 'Aspirant').split(' ')[0];

  return (
    <div className="dashboard-container">
      {/* Simple, High-Signal Header */}
      <header className="dashboard-command-header">
        <div>
          <span className="command-eyebrow">GATE MECHANICAL &amp; CAT PREP</span>
          <h1 className="command-title">Welcome back, {firstName}</h1>
          <p className="command-subtitle">
            {totalSolved > 0
              ? `${totalSolved} solved · ${accuracyPct}% accuracy · ${scoreData?.xp || 0} XP`
              : 'Pick a CAT or GATE Mechanical track below to start practicing.'}
          </p>
        </div>

        <div className="command-quick-strip">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => navigate('/oa-practice?cat=CAT%20Quant')}
          >
            <Zap size={14} aria-hidden="true" />
            <span>Practice CAT</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/oa-practice?cat=Mechanical%20Engineering')}
          >
            <Cog size={14} aria-hidden="true" />
            <span>Practice GATE ME</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/tests')}
          >
            <ClipboardCheck size={14} aria-hidden="true" />
            <span>Mock Tests</span>
          </button>
        </div>
      </header>

      {/* 4 Clean KPI Cards */}
      <section className="dashboard-kpi-grid" aria-label="Preparation metrics">
        <button type="button" className="kpi-card" onClick={() => navigate('/oa-practice')}>
          <div className="kpi-header">
            <span className="kpi-title">SOLVED</span>
            <div className="kpi-icon-wrap icon-cyan">
              <Target size={16} aria-hidden="true" />
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-val tabular-nums">{totalSolved}</span>
            <span className="kpi-sub-badge">Practice questions</span>
          </div>
        </button>

        <button type="button" className="kpi-card" onClick={() => navigate('/stats')}>
          <div className="kpi-header">
            <span className="kpi-title">ACCURACY</span>
            <div className="kpi-icon-wrap icon-emerald">
              <TrendingUp size={16} aria-hidden="true" />
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-val text-emerald tabular-nums">{accuracyPct}%</span>
            <span className="kpi-sub-badge">{accuracyPct >= 75 ? 'On target' : 'Target: 80%+'}</span>
          </div>
        </button>

        <button type="button" className="kpi-card" onClick={() => navigate('/mistakes')}>
          <div className="kpi-header">
            <span className="kpi-title">TO REVISE</span>
            <div className="kpi-icon-wrap icon-amber">
              <AlertTriangle size={16} aria-hidden="true" />
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-val text-amber tabular-nums">{unresolvedMistakes}</span>
            <span className="kpi-sub-badge">Mistake notebook</span>
          </div>
        </button>

        <button type="button" className="kpi-card" onClick={() => navigate('/formulas')}>
          <div className="kpi-header">
            <span className="kpi-title">TOPICS</span>
            <div className="kpi-icon-wrap icon-indigo">
              <Layers size={16} aria-hidden="true" />
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-val text-indigo tabular-nums">{coveredTopics}</span>
            <span className="kpi-sub-badge">Practiced topics</span>
          </div>
        </button>
      </section>

      {/* Clean Compact Daily Goal Bar */}
      <section className="dashboard-daily-goal-card" aria-label="Daily practice goal">
        <div className="goal-header-row">
          <div className="goal-title">
            <span className="goal-badge-label">DAILY GOAL</span>
            <h2 className="goal-heading">
              Today&apos;s Progress{' '}
              <span className="goal-nums tabular-nums">
                ({questionsSolvedToday} / {targetDailyGoal} Qs · {goalPercent}%)
              </span>
            </h2>
          </div>

          <button type="button" className="btn-edit-goal" onClick={() => setShowGoalModal(true)}>
            <Sliders size={13} aria-hidden="true" />
            <span>Target: {userTargetGoal} Qs</span>
          </button>
        </div>

        <div
          className="simple-goal-track"
          role="progressbar"
          aria-valuenow={goalPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="simple-goal-fill" style={{ width: `${goalPercent}%` }} />
        </div>
      </section>

      {/* CAT PYQs & Mocks Section */}
      <section className="dashboard-section" aria-labelledby="cat-tracks-heading">
        <div className="section-header">
          <div>
            <h2 id="cat-tracks-heading" className="section-title">
              CAT PYQs &amp; Section Practice (2,750+ Questions)
            </h2>
            <p className="section-subtitle">
              Real CAT 2017–2026 Previous Year Papers and topic drills with step-by-step solutions
            </p>
          </div>
          <button type="button" className="btn-view-all" onClick={() => navigate('/tests')}>
            Take CAT Mock →
          </button>
        </div>

        <div className="cat-tracks-grid">
          {CAT_TRACKS.map((track) => {
            const Icon = track.icon;
            return (
              <button
                key={track.id}
                type="button"
                className="bento-card"
                onClick={() => navigate(track.route)}
              >
                <div className="bento-icon-box icon-cyan">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <div className="bento-info">
                  <h3>{track.title}</h3>
                  <p>{track.subtitle}</p>
                </div>
                <span className="bank-badge check-badge">{track.badge}</span>
                <ArrowRight size={16} className="bento-arrow" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      {/* GATE Mechanical Topics */}
      <section className="dashboard-section" aria-labelledby="mech-tracks-heading">
        <div className="section-header">
          <div>
            <h2 id="mech-tracks-heading" className="section-title">
              GATE Mechanical Engineering PYQs
            </h2>
            <p className="section-subtitle">
              Jump directly into core mechanical subjects
            </p>
          </div>
          <button
            type="button"
            className="btn-view-all"
            onClick={() => navigate('/oa-practice?cat=Mechanical%20Engineering')}
          >
            All Topics →
          </button>
        </div>

        <div className="pyq-banks-grid">
          {MECH_TRACKS.map((topic) => {
            const Icon = topic.icon;
            return (
              <button
                key={topic.name}
                type="button"
                className="pyq-bank-card"
                onClick={() =>
                  navigate(`/oa-practice?cat=Mechanical%20Engineering&topic=${encodeURIComponent(topic.name)}`)
                }
              >
                <div className="bank-card-content">
                  <div className="bank-icon-box">
                    <Icon size={17} aria-hidden="true" />
                  </div>
                  <span className="bank-name">{topic.name}</span>
                </div>
                <span className="bank-badge tabular-nums">{topic.count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* AI Study Coach */}
      <section className="dashboard-section" aria-label="Study recommendations">
        <AIStudyCoach
          masteryScores={masteryScores}
          spacedRepetition={spacedRepetition}
          questionProgress={questionProgress}
          mistakes={mistakes}
          topicElo={topicElo}
        />
      </section>

      {/* Native <dialog> Daily Goal Modal */}
      <dialog
        ref={goalDialogRef}
        className="goal-dialog"
        aria-labelledby="goal-dialog-title"
        onCancel={() => setShowGoalModal(false)}
        onClick={(e) => {
          if (e.target === goalDialogRef.current) setShowGoalModal(false);
        }}
      >
        <div className="goal-modal-card">
          <div className="goal-modal-top">
            <div>
              <h2 id="goal-dialog-title">Set Daily Practice Target</h2>
              <p>Choose how many questions you want to solve each day:</p>
            </div>
            <button
              type="button"
              className="goal-modal-close-x"
              onClick={() => setShowGoalModal(false)}
              aria-label="Close dialog"
            >
              <X size={16} />
            </button>
          </div>

          <div className="goal-options-grid">
            {[
              { val: 5, label: '5 Questions / Day', sub: 'Light Warmup' },
              { val: 15, label: '15 Questions / Day', sub: 'Standard Pace' },
              { val: 30, label: '30 Questions / Day', sub: 'Intensive Prep' },
              { val: 50, label: '50 Questions / Day', sub: 'Mock Sprint' },
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                className={`goal-opt-btn ${userTargetGoal === opt.val ? 'active' : ''}`}
                onClick={() => setCustomGoal(opt.val)}
              >
                <strong>{opt.label}</strong>
                <span>{opt.sub}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-close-modal"
            onClick={() => setShowGoalModal(false)}
          >
            Done
          </button>
        </div>
      </dialog>
    </div>
  );
}
