import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useUserData } from '../contexts/UserDataContext';
import { useScore } from '../contexts/ScoreContext';
import { useTheme } from '../contexts/ThemeContext';
import TiltCard from '../components/TiltCard';
import AIStudyCoach from '../components/AIStudyCoach';
import DashboardCountdown from '../components/DashboardCountdown';
import {
  Target,
  TrendingUp,
  AlertTriangle,
  Layers,
  CheckCircle2,
  Check,
  Cog,
  Rocket,
  Building2,
  FileText,
  Shield,
  Flame,
  BarChart2,
  BookOpen,
  Zap,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Swords,
  Mic,
  Compass,
  Sliders,
  Sparkles,
  Cpu,
  X
} from 'lucide-react';
import './Dashboard.css';

const DIGITAL_BOOKS = [
  {
    id: 'book_thermo_heat',
    title: 'Thermodynamics & Heat Transfer',
    subtitle: 'GATE & ESE Comprehensive Bank',
    tag: 'CORE SYLLABUS',
    accentColor: '#10b981',
    badgeText: 'FREE FORMULA SHEET',
    route: '/formulas'
  },
  {
    id: 'book_fluids',
    title: 'Fluid Mechanics & Hydraulics',
    subtitle: 'Numerical & Objective Vol 2',
    tag: 'SOLVED PAPERS',
    accentColor: '#0ea5e9',
    badgeText: 'HIGH YIELD',
    route: '/oa-practice?topic=Fluid%20Mechanics'
  },
  {
    id: 'book_tom_vib',
    title: 'Theory of Machines & Vibrations',
    subtitle: 'Theory & Solved Questions Vol 1',
    tag: 'FORMULA BANK',
    accentColor: '#8b5cf6',
    badgeText: 'MUST PRACTICE',
    route: '/formulas'
  },
  {
    id: 'book_high_yield_nat',
    title: 'GATE Top 1000 Numerical PYQs',
    subtitle: 'Step-by-step Detailed Solutions',
    tag: 'NAT & MSQ',
    accentColor: '#64748b',
    badgeText: '2027 EDITION',
    route: '/oa-practice?cat=Mechanical%20Engineering'
  },
  {
    id: 'book_rank_booster',
    title: 'GATE ME Rank Booster Series',
    subtitle: 'Advanced NAT & MSQ Masterclass',
    tag: 'RANK BOOSTER',
    accentColor: '#ef4444',
    badgeText: 'TARGET AIR < 100',
    route: '/tests'
  },
  {
    id: 'book_99_percentile',
    title: '99th Percentile Question Bank',
    subtitle: 'GATE & PSU Specials for ME',
    tag: 'QUESTION BANK',
    accentColor: '#3b82f6',
    badgeText: 'UPDATED 2027',
    route: '/syllabus'
  }
];

const PYQ_BANKS = [
  { id: 'gate_main', name: 'GATE ME (Core)', badge: 'UPDATED', category: 'Mechanical Engineering', icon: Cog, emoji: '⚙️' },
  { id: 'nta_abhyas', name: 'GATE NTA Abhyas', badge: 'VERIFIED', isCheck: true, category: 'Mechanical Engineering', icon: CheckCircle2, emoji: '✅' },
  { id: 'isro', name: 'ISRO & BARC', badge: 'SPACE EXAMS', category: 'General Aptitude', icon: Rocket, emoji: '🚀' },
  { id: 'psu_state', name: 'State PSUs / ESE', badge: 'LATEST PYQS', category: 'Mechanical Engineering', icon: Building2, emoji: '🏛️' },
  { id: 'ese_prelims', name: 'ESE Prelims', badge: 'OBJECTIVE', category: 'Mechanical Engineering', icon: FileText, emoji: '📜' },
  { id: 'drdo', name: 'DRDO RAC', badge: 'DEFENCE', category: 'Mechanical Engineering', icon: Shield, emoji: '🛡️' },
  { id: 'gate_adv', name: 'GATE AIR 1-100', badge: 'HIGH YIELD', category: 'Mechanical Engineering', icon: Flame, emoji: '🔥' },
  { id: 'aptitude', name: 'Engineering Aptitude', badge: 'ALL EXAMS', category: 'General Aptitude', icon: BarChart2, emoji: '📊' }
];

const HERO_SLIDES = [
  {
    id: 'practice',
    eyebrow: 'ADAPTIVE PRACTICE ENGINE',
    titleBefore: 'MahiLLM ',
    highlightOne: 'AI-Powered',
    titleMid: ' GATE & Mechanical ',
    highlightTwo: 'Practice Suite',
    description: 'Solve curated NAT, MSQ, and MCQ problems with step-by-step derivations, solve-time telemetry, and spaced mistake recovery.',
    cta: 'Explore Practice Suite',
    route: '/oa-practice',
    tags: [
      { icon: BookOpen, label: 'Digital Books' },
      { icon: CheckCircle2, label: 'Chapter & Full Tests' },
      { icon: Zap, label: 'Must-Do PYQs' },
      { icon: Cpu, label: 'Adaptive Selection' },
    ],
  },
  {
    id: 'arenas',
    eyebrow: 'COMPETITIVE ARENAS',
    titleBefore: 'Train Under Pressure in ',
    highlightOne: '1v1 Speed Duels',
    titleMid: ' & ',
    highlightTwo: 'Boss Fight Arena',
    description: 'Sharpen your calculation speed with real-time timed duels, survival boss streaks, and voice-evaluated PSU mock interviews.',
    cta: 'Enter Speed Duel Arena',
    route: '/duel',
    tags: [
      { icon: Swords, label: 'Live 1v1 Duels' },
      { icon: Target, label: 'Boss Survival' },
      { icon: Mic, label: 'AI Voice Interview' },
      { icon: Flame, label: 'Streak Multipliers' },
    ],
  },
  {
    id: 'intelligence',
    eyebrow: 'PREDICTIVE DIAGNOSTICS',
    titleBefore: 'Pinpoint Weak Topics with ',
    highlightOne: 'Cognitive Radar',
    titleMid: ' & ',
    highlightTwo: 'Rank Predictor',
    description: 'Track topic-by-topic forgetting curves, inspect solve-confidence calibration, and simulate GATE & PSU qualification odds.',
    cta: 'Open AI Intelligence',
    route: '/intelligence',
    tags: [
      { icon: Layers, label: 'Readiness Heatmap' },
      { icon: Compass, label: 'GATE Predictor' },
      { icon: TrendingUp, label: 'Elo Mastery' },
      { icon: Sparkles, label: 'Personalized Plan' },
    ],
  },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { uiMode } = useTheme();
  const { scoreData } = useScore();
  const { masteryScores, mistakes, questionProgress, spacedRepetition, topicElo } = useUserData();

  const [carouselIdx, setCarouselIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  const [userTargetGoal, setUserTargetGoal] = useState(() =>
    parseInt(localStorage.getItem('mahi_daily_target') || '15', 10)
  );
  const [showGoalModal, setShowGoalModal] = useState(false);
  const goalDialogRef = useRef(null);

  useEffect(() => {
    document.title = 'Command Home — MahiLLM GATE Prep';
  }, []);

  // Sync native <dialog> open/close state
  useEffect(() => {
    const dialog = goalDialogRef.current;
    if (!dialog) return;
    if (showGoalModal && !dialog.open) {
      dialog.showModal();
    } else if (!showGoalModal && dialog.open) {
      dialog.close();
    }
  }, [showGoalModal]);

  // Auto-advance hero carousel (respecting reduced motion and hover/focus pause)
  useEffect(() => {
    if (carouselPaused) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const id = setInterval(() => {
      setCarouselIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(id);
  }, [carouselPaused]);

  const questionsSolvedToday = Object.values(questionProgress || {}).filter((prog) => {
    if (!prog.updatedAt) return false;
    return new Date(prog.updatedAt).toDateString() === new Date().toDateString();
  }).length;

  let targetDailyGoal = userTargetGoal;
  if (questionsSolvedToday > targetDailyGoal) {
    if (questionsSolvedToday <= 30) targetDailyGoal = 30;
    else if (questionsSolvedToday <= 50) targetDailyGoal = 50;
    else targetDailyGoal = Math.ceil(questionsSolvedToday / 25) * 25;
  }

  const goalPercent = Math.min(100, Math.round((questionsSolvedToday / targetDailyGoal) * 100));
  const step1Threshold = Math.max(1, Math.round(targetDailyGoal * 0.25));
  const step2Threshold = Math.max(2, Math.round(targetDailyGoal * 0.5));
  const step3Threshold = Math.max(3, Math.round(targetDailyGoal * 0.75));

  const setCustomGoal = (newGoal) => {
    setUserTargetGoal(newGoal);
    try {
      localStorage.setItem('mahi_daily_target', newGoal.toString());
    } catch {
      // Ignore storage errors
    }
    setShowGoalModal(false);
  };

  const handlePrevBanner = () => {
    setCarouselIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNextBanner = () => {
    setCarouselIdx((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const totalSolved = Object.keys(questionProgress || {}).length;
  const correctCount = Object.values(questionProgress || {}).filter((p) => p.status === 'correct').length;
  const accuracyPct = totalSolved > 0 ? Math.round((correctCount / totalSolved) * 100) : 0;
  const unresolvedMistakes = Object.values(mistakes || {}).filter((m) => !m.isResolved).length;
  const coveredTopics = Object.keys(masteryScores || {}).length;

  const firstName = (user?.displayName || user?.email?.split('@')[0] || 'Engineer').split(' ')[0];
  const activeSlide = HERO_SLIDES[carouselIdx];

  return (
    <div className="dashboard-container">
      {/* Top Command Center Header */}
      <header className="dashboard-command-header">
        <div>
          <span className="command-eyebrow">ENGINEERING COMMAND WORKSPACE</span>
          <h1 className="command-title">Welcome back, {firstName}</h1>
          <p className="command-subtitle">
            {totalSolved > 0
              ? `${totalSolved} questions solved at ${accuracyPct}% accuracy · ${unresolvedMistakes} notebook items pending · ${scoreData?.xp || 0} XP`
              : 'Start a sprint, run a mock assessment, or drill core Mechanical Engineering PYQs.'}
          </p>
        </div>

        <div className="command-quick-strip">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => navigate('/oa-practice')}
          >
            <Zap size={14} aria-hidden="true" />
            <span>Resume Practice</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/daily-challenge')}
          >
            <Flame size={14} aria-hidden="true" />
            <span>Daily Challenge</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/intelligence')}
          >
            <Cpu size={14} aria-hidden="true" />
            <span>AI Diagnostics</span>
          </button>
        </div>
      </header>

      {/* Live GATE 2027 Countdown & Daily Target Sprint */}
      <DashboardCountdown />

      {/* KPI STATS ROW */}
      {uiMode === 'classic' ? (
        <div className="dashboard-stats-row">
          <button type="button" className="stat-chip" onClick={() => navigate('/oa-practice')}>
            <span className="stat-chip-val tabular-nums">{totalSolved}</span>
            <span className="stat-chip-label">Solved</span>
          </button>
          <button type="button" className="stat-chip" onClick={() => navigate('/readiness')}>
            <span className="stat-chip-val tabular-nums text-emerald">{accuracyPct}%</span>
            <span className="stat-chip-label">Accuracy</span>
          </button>
          <button type="button" className="stat-chip" onClick={() => navigate('/mistakes')}>
            <span className="stat-chip-val tabular-nums text-amber">{unresolvedMistakes}</span>
            <span className="stat-chip-label">Mistakes</span>
          </button>
          <button type="button" className="stat-chip" onClick={() => navigate('/syllabus')}>
            <span className="stat-chip-val tabular-nums text-indigo">{coveredTopics}</span>
            <span className="stat-chip-label">Topics</span>
          </button>
        </div>
      ) : (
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
            <div className="kpi-footer-bar">
              <div className="kpi-bar-fill bar-cyan" style={{ width: `${Math.min(100, (totalSolved / 500) * 100)}%` }} />
            </div>
          </button>

          <button type="button" className="kpi-card" onClick={() => navigate('/readiness')}>
            <div className="kpi-header">
              <span className="kpi-title">ACCURACY</span>
              <div className="kpi-icon-wrap icon-emerald">
                <TrendingUp size={16} aria-hidden="true" />
              </div>
            </div>
            <div className="kpi-body">
              <span className="kpi-val text-emerald tabular-nums">{accuracyPct}%</span>
              <span className="kpi-sub-badge">{accuracyPct >= 75 ? 'Target achieved' : 'Target: 80%+'}</span>
            </div>
            <div className="kpi-footer-bar">
              <div className="kpi-bar-fill bar-emerald" style={{ width: `${accuracyPct}%` }} />
            </div>
          </button>

          <button type="button" className="kpi-card" onClick={() => navigate('/mistakes')}>
            <div className="kpi-header">
              <span className="kpi-title">MISTAKES</span>
              <div className="kpi-icon-wrap icon-amber">
                <AlertTriangle size={16} aria-hidden="true" />
              </div>
            </div>
            <div className="kpi-body">
              <span className="kpi-val text-amber tabular-nums">{unresolvedMistakes}</span>
              <span className="kpi-sub-badge">Needs revision</span>
            </div>
            <div className="kpi-footer-bar">
              <div className="kpi-bar-fill bar-amber" style={{ width: `${Math.min(100, (unresolvedMistakes / 50) * 100)}%` }} />
            </div>
          </button>

          <button type="button" className="kpi-card" onClick={() => navigate('/syllabus')}>
            <div className="kpi-header">
              <span className="kpi-title">TOPICS</span>
              <div className="kpi-icon-wrap icon-indigo">
                <Layers size={16} aria-hidden="true" />
              </div>
            </div>
            <div className="kpi-body">
              <span className="kpi-val text-indigo tabular-nums">{coveredTopics}</span>
              <span className="kpi-sub-badge">Active syllabus topics</span>
            </div>
            <div className="kpi-footer-bar">
              <div className="kpi-bar-fill bar-indigo" style={{ width: `${Math.min(100, (coveredTopics / 45) * 100)}%` }} />
            </div>
          </button>
        </section>
      )}

      {/* DAILY GOAL PROGRESSION BAR */}
      <section
        className={`dashboard-daily-goal-card ${uiMode === 'classic' ? 'classic-goal-card' : ''}`}
        aria-label="Daily practice milestones"
      >
        <div className="goal-header-row">
          <div className="goal-title" onClick={() => navigate('/oa-practice')}>
            <span className="goal-badge-label">DAILY MILESTONES</span>
            <h2 className="goal-heading">
              Today&apos;s Practice Pace
              <span className="goal-nums tabular-nums"> ({questionsSolvedToday} / {targetDailyGoal} Qs)</span>
            </h2>
          </div>

          <button
            type="button"
            className="btn-edit-goal"
            onClick={() => setShowGoalModal(true)}
          >
            <Sliders size={13} aria-hidden="true" />
            <span>Target: {userTargetGoal} Qs</span>
          </button>
        </div>

        {uiMode === 'classic' ? (
          <div className="goal-stepper-track" onClick={() => navigate('/oa-practice')}>
            <div className="stepper-line">
              <div className="stepper-progress-fill" style={{ width: `${goalPercent}%` }} />
            </div>
            <div className={`stepper-node node-start ${questionsSolvedToday >= 0 ? 'reached' : ''}`} title="Start">
              <span className="node-icon">📈</span>
            </div>
            <div className={`stepper-node node-1 ${questionsSolvedToday >= step1Threshold ? 'reached' : ''}`} title={`${step1Threshold} Qs`}>
              <span className="node-icon">🚶</span>
            </div>
            <div className={`stepper-node node-2 ${questionsSolvedToday >= step2Threshold ? 'reached' : ''}`} title={`${step2Threshold} Qs`}>
              <span className="node-icon">🏃</span>
            </div>
            <div className={`stepper-node node-3 ${questionsSolvedToday >= step3Threshold ? 'reached' : ''}`} title={`${step3Threshold} Qs`}>
              <span className="node-icon">🏃‍♂️</span>
            </div>
            <div className={`stepper-node node-finish ${questionsSolvedToday >= targetDailyGoal ? 'reached' : ''}`} title={`${targetDailyGoal} Qs Goal`}>
              <span className="node-icon">🏁</span>
            </div>
          </div>
        ) : (
          <div className="milestone-track-container" onClick={() => navigate('/oa-practice')}>
            <div className="milestone-line-bg">
              <div className="milestone-line-fill" style={{ width: `${goalPercent}%` }} />
            </div>

            <div className="milestone-nodes-row">
              <div className={`milestone-node ${questionsSolvedToday > 0 ? 'completed' : 'active'}`}>
                <div className="node-bubble">
                  {questionsSolvedToday > 0 ? <Check size={12} /> : <span>0</span>}
                </div>
                <span className="node-label">Start</span>
              </div>

              <div className={`milestone-node ${questionsSolvedToday >= step1Threshold ? 'completed' : questionsSolvedToday > 0 ? 'active' : ''}`}>
                <div className="node-bubble">
                  {questionsSolvedToday >= step1Threshold ? <Check size={12} /> : <span>1</span>}
                </div>
                <span className="node-label">Warmup ({step1Threshold} Qs)</span>
              </div>

              <div className={`milestone-node ${questionsSolvedToday >= step2Threshold ? 'completed' : ''}`}>
                <div className="node-bubble">
                  {questionsSolvedToday >= step2Threshold ? <Check size={12} /> : <span>2</span>}
                </div>
                <span className="node-label">Core ({step2Threshold} Qs)</span>
              </div>

              <div className={`milestone-node ${questionsSolvedToday >= step3Threshold ? 'completed' : ''}`}>
                <div className="node-bubble">
                  {questionsSolvedToday >= step3Threshold ? <Check size={12} /> : <span>3</span>}
                </div>
                <span className="node-label">Pro Sprint ({step3Threshold} Qs)</span>
              </div>

              <div className={`milestone-node finish ${questionsSolvedToday >= targetDailyGoal ? 'completed' : ''}`}>
                <div className="node-bubble">
                  {questionsSolvedToday >= targetDailyGoal ? <Check size={12} /> : <span>★</span>}
                </div>
                <span className="node-label">Target ({targetDailyGoal} Qs)</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* NATIVE MODAL DIALOG FOR DAILY GOAL */}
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
              <h2 id="goal-dialog-title">Set Your Daily Practice Target</h2>
              <p>Pick a daily question goal to build long-term retention &amp; speed:</p>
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
              { val: 15, label: '15 Questions / Day', sub: 'Standard GATE Pace' },
              { val: 30, label: '30 Questions / Day', sub: 'Intensive Practice' },
              { val: 50, label: '50 Questions / Day', sub: 'AIR < 100 Rank Mode' },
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

      {/* INTERACTIVE HERO PROMO CAROUSEL */}
      <section
        className="hero-banner-container"
        aria-label="Featured workspace highlights"
        onMouseEnter={() => setCarouselPaused(true)}
        onMouseLeave={() => setCarouselPaused(false)}
        onFocus={() => setCarouselPaused(true)}
        onBlur={() => setCarouselPaused(false)}
      >
        <button
          type="button"
          className="banner-nav-btn left"
          onClick={handlePrevBanner}
          aria-label="Previous highlight"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>

        <div className="hero-banner-card" key={activeSlide.id}>
          <span className="banner-eyebrow">{activeSlide.eyebrow}</span>

          <div className="banner-badge-tags">
            {activeSlide.tags.map((tag) => {
              const TagIcon = tag.icon;
              return (
                <span key={tag.label}>
                  <TagIcon size={13} aria-hidden="true" /> {tag.label}
                </span>
              );
            })}
          </div>

          <h2 className="banner-main-title">
            {activeSlide.titleBefore}
            <span className="highlight-no1">{activeSlide.highlightOne}</span>
            {activeSlide.titleMid}
            <span className="highlight-exam">{activeSlide.highlightTwo}</span>
          </h2>

          <p className="banner-desc">{activeSlide.description}</p>

          <button
            type="button"
            className="btn-unlock-premium"
            onClick={() => navigate(activeSlide.route)}
          >
            <span>{activeSlide.cta}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>

          <div className="carousel-dots" role="tablist" aria-label="Slide controls">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={carouselIdx === idx}
                aria-label={`Show slide ${idx + 1}: ${slide.eyebrow}`}
                className={`dot ${carouselIdx === idx ? 'active' : ''}`}
                onClick={() => setCarouselIdx(idx)}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          className="banner-nav-btn right"
          onClick={handleNextBanner}
          aria-label="Next highlight"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </section>

      {/* SECTION 1: DIGITAL BOOKS */}
      <section className="dashboard-section" aria-labelledby="section-books-heading">
        <div className="section-header">
          <div>
            <h2 id="section-books-heading" className="section-title">
              Essential Digital Engineering Books
            </h2>
            <p className="section-subtitle">
              Structured formula references and curated question banks for GATE ME
            </p>
          </div>
          <button
            type="button"
            className="btn-view-all"
            onClick={() => navigate('/oa-practice')}
          >
            View All →
          </button>
        </div>

        <div className="books-horizontal-scroll scroller">
          {DIGITAL_BOOKS.map((book) => (
            <button
              key={book.id}
              type="button"
              className="book-card-3d"
              onClick={() => navigate(book.route || `/oa-practice?cat=${book.id}`)}
            >
              <div
                className="book-cover"
                style={{ '--book-accent': book.accentColor }}
              >
                <span className="book-top-badge">{book.tag}</span>
                <div className="book-text-block">
                  <h3 className="book-title">{book.title}</h3>
                  <p className="book-sub">{book.subtitle}</p>
                </div>
                <div className="book-footer-badge">{book.badgeText}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 2: CHAPTER WISE PYQ BANK */}
      <section className="dashboard-section" aria-labelledby="section-pyq-heading">
        <div className="section-header">
          <div>
            <h2 id="section-pyq-heading" className="section-title">
              Chapter-wise Previous Year Question Bank
            </h2>
            <p className="section-subtitle">
              Targeted previous year questions grouped by subjects and competitive exams
            </p>
          </div>
          <button
            type="button"
            className="btn-view-all"
            onClick={() => navigate('/oa-practice')}
          >
            View All →
          </button>
        </div>

        <div className="pyq-banks-grid">
          {PYQ_BANKS.map((bank) => {
            const IconComponent = bank.icon;
            return (
              <button
                key={bank.id}
                type="button"
                className="pyq-bank-card"
                onClick={() => navigate(`/oa-practice?cat=${encodeURIComponent(bank.category)}`)}
              >
                <div className="bank-card-content">
                  {uiMode === 'classic' ? (
                    <span className="bank-emoji" aria-hidden="true">
                      {bank.emoji}
                    </span>
                  ) : (
                    <div className="bank-icon-box">
                      <IconComponent size={18} aria-hidden="true" />
                    </div>
                  )}
                  <span className="bank-name">{bank.name}</span>
                </div>
                <span className={`bank-badge ${bank.isCheck ? 'check-badge' : ''}`}>
                  {bank.badge}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: SPECIALIZED POWER MODULES */}
      <section className="dashboard-section" aria-labelledby="section-modules-heading">
        <div className="section-header">
          <div>
            <h2 id="section-modules-heading" className="section-title">
              Interactive AI Modules &amp; Practice Arenas
            </h2>
            <p className="section-subtitle">
              Real-time speed duels, voice coaching, physics simulators &amp; rank predictors
            </p>
          </div>
        </div>

        <div className="bento-modules-grid">
          <TiltCard
            as="button"
            type="button"
            className="bento-card duel-card"
            onClick={() => navigate('/duel')}
          >
            <div className="bento-icon-box icon-indigo">
              <Swords size={22} aria-hidden="true" />
            </div>
            <div className="bento-info">
              <h3>1v1 Speed Duel Arena</h3>
              <p>Challenge peers live or practice against AI bots in timed question duels</p>
            </div>
            <ArrowRight size={18} className="bento-arrow" aria-hidden="true" />
          </TiltCard>

          <TiltCard
            as="button"
            type="button"
            className="bento-card interview-card"
            onClick={() => navigate('/mock-interview')}
          >
            <div className="bento-icon-box icon-emerald">
              <Mic size={22} aria-hidden="true" />
            </div>
            <div className="bento-info">
              <h3>Voice Coach Mock Interview</h3>
              <p>Practice technical &amp; PSU interview questions with real-time speech evaluation</p>
            </div>
            <ArrowRight size={18} className="bento-arrow" aria-hidden="true" />
          </TiltCard>

          <TiltCard
            as="button"
            type="button"
            className="bento-card predictor-card"
            onClick={() => navigate('/gate-predictor')}
          >
            <div className="bento-icon-box icon-amber">
              <Compass size={22} aria-hidden="true" />
            </div>
            <div className="bento-info">
              <h3>GATE Target Rank Predictor</h3>
              <p>Interactive score simulator &amp; PSU cut-off qualification probabilities</p>
            </div>
            <ArrowRight size={18} className="bento-arrow" aria-hidden="true" />
          </TiltCard>

          <TiltCard
            as="button"
            type="button"
            className="bento-card heatmap-card"
            onClick={() => navigate('/readiness')}
          >
            <div className="bento-icon-box icon-cyan">
              <Layers size={22} aria-hidden="true" />
            </div>
            <div className="bento-info">
              <h3>Topic Readiness Heatmap</h3>
              <p>Real-time cognitive mastery map across all Mechanical Engineering topics</p>
            </div>
            <ArrowRight size={18} className="bento-arrow" aria-hidden="true" />
          </TiltCard>
        </div>
      </section>

      {/* AI STUDY COACH WIDGET (Now wired with real user data!) */}
      <section className="dashboard-section" aria-label="AI Study Coach">
        <AIStudyCoach
          masteryScores={masteryScores}
          spacedRepetition={spacedRepetition}
          questionProgress={questionProgress}
          mistakes={mistakes}
          topicElo={topicElo}
        />
      </section>
    </div>
  );
}
