import React, { useState, useEffect } from 'react';
import { Calendar, Zap, Target, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './DashboardCountdown.css';

const GATE_EXAM_DATE = new Date('2027-02-06T09:30:00+05:30');

function getTimeRemaining() {
  const diff = GATE_EXAM_DATE.getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / 1000 / 60) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

const SPRINT_TASKS = [
  { key: 'q20', label: 'Solve 10 Practice Questions' },
  { key: 'flashcard', label: 'Review 5 Formula Flashcards' },
  { key: 'weakness', label: 'Re-attempt 1 Notebook Mistake' },
  { key: 'formula', label: 'Complete 15m Focus Stopwatch Session' },
];

export default function DashboardCountdown() {
  const navigate = useNavigate();
  const [timeLeft, setTimeLeft] = useState(getTimeRemaining);
  const [dailyChecklist, setDailyChecklist] = useState(() => {
    try {
      const todayKey = `daily_targets_${new Date().toISOString().split('T')[0]}`;
      return JSON.parse(
        localStorage.getItem(todayKey) ||
          '{"q20": false, "flashcard": false, "weakness": false, "formula": false}'
      );
    } catch {
      return { q20: false, flashcard: false, weakness: false, formula: false };
    }
  });

  useEffect(() => {
    const timer = setInterval(() => setTimeLeft(getTimeRemaining()), 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleCheck = (key) => {
    setDailyChecklist((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        const todayKey = `daily_targets_${new Date().toISOString().split('T')[0]}`;
        localStorage.setItem(todayKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const tasksCount = SPRINT_TASKS.length;
  const completedCount = SPRINT_TASKS.filter((t) => dailyChecklist[t.key]).length;
  const targetPct = Math.round((completedCount / tasksCount) * 100);

  return (
    <section className="dashboard-countdown-card card" aria-label="Exam countdown and daily sprint">
      {/* Left: GATE 2027 Countdown Ticker */}
      <div className="dc-countdown-box">
        <div className="dc-badge">
          <Calendar size={13} aria-hidden="true" />
          <span>GATE ME 2027 · TARGET COUNTDOWN</span>
        </div>

        <div className="dc-timer-grid" aria-label="Time remaining until GATE ME 2027">
          <div className="dc-timer-unit">
            <span className="dc-num tabular-nums">{timeLeft.days}</span>
            <span className="dc-unit-label">DAYS</span>
          </div>
          <span className="dc-colon" aria-hidden="true">:</span>
          <div className="dc-timer-unit">
            <span className="dc-num tabular-nums">{timeLeft.hours.toString().padStart(2, '0')}</span>
            <span className="dc-unit-label">HOURS</span>
          </div>
          <span className="dc-colon" aria-hidden="true">:</span>
          <div className="dc-timer-unit">
            <span className="dc-num tabular-nums">{timeLeft.minutes.toString().padStart(2, '0')}</span>
            <span className="dc-unit-label">MINS</span>
          </div>
          <span className="dc-colon" aria-hidden="true">:</span>
          <div className="dc-timer-unit">
            <span className="dc-num tabular-nums">{timeLeft.seconds.toString().padStart(2, '0')}</span>
            <span className="dc-unit-label">SECS</span>
          </div>
        </div>

        <div className="dc-actions-row">
          <button
            type="button"
            className="btn btn-primary btn-sm dc-sprint-btn"
            onClick={() => navigate('/oa-practice')}
          >
            <Zap size={14} aria-hidden="true" />
            <span>Quick 10-Q Practice Sprint</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/tests')}
          >
            Mock Portal
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/syllabus')}
          >
            Syllabus →
          </button>
        </div>
      </div>

      {/* Right: Daily Target Goals Checklist */}
      <div className="dc-checklist-box">
        <div className="dc-checklist-header">
          <div className="dc-checklist-title-wrap">
            <Target size={16} className="dc-checklist-icon" aria-hidden="true" />
            <h2 className="dc-checklist-heading">
              Today&apos;s Target Sprint ({completedCount}/{tasksCount})
            </h2>
          </div>
          <span className={`dc-pct-tag ${targetPct === 100 ? 'is-complete' : ''}`}>
            {targetPct}% Done
          </span>
        </div>

        <div className="dc-checklist-bar" role="progressbar" aria-valuenow={targetPct} aria-valuemin={0} aria-valuemax={100}>
          <div
            className={`dc-cb-fill ${targetPct === 100 ? 'is-complete' : ''}`}
            style={{ width: `${targetPct}%` }}
          />
        </div>

        <div className="dc-items-list">
          {SPRINT_TASKS.map((task) => {
            const done = !!dailyChecklist[task.key];
            return (
              <button
                key={task.key}
                type="button"
                className={`dc-item ${done ? 'done' : ''}`}
                onClick={() => toggleCheck(task.key)}
                aria-pressed={done}
              >
                <span className="dc-checkbox" aria-hidden="true">
                  {done && <Check size={12} strokeWidth={3} />}
                </span>
                <span className="dc-item-label">{task.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
