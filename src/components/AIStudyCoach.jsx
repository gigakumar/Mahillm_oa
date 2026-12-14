import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, Clock, ChevronRight, Activity, Target } from 'lucide-react';
import { generateDailyRecommendations, generateCoachInsight } from '../intelligence/recommendationEngine';
import './AIStudyCoach.css';

export default function AIStudyCoach({ masteryScores, spacedRepetition, questionProgress, mistakes, topicElo }) {
  const navigate = useNavigate();

  const recommendations = useMemo(() => {
    return generateDailyRecommendations(masteryScores, spacedRepetition, questionProgress);
  }, [masteryScores, spacedRepetition, questionProgress]);

  const insight = useMemo(() => {
    return generateCoachInsight(mistakes, topicElo, questionProgress);
  }, [mistakes, topicElo, questionProgress]);

  const handleTaskClick = (task) => {
    if (task.type === 'revise') {
      navigate('/mistakes');
    } else if (task.type === 'review' || task.type === 'practice') {
      const cat = task.category || 'Mechanical Engineering';
      const topic = task.topic || 'Engineering Mechanics';
      navigate(`/oa-practice?cat=${encodeURIComponent(cat)}&topic=${encodeURIComponent(topic)}`);
    }
  };

  return (
    <div className="ai-coach-card">
      <div className="ai-coach-header">
        <div className="ai-icon-container">
          <Brain className="ai-icon" size={22} aria-hidden="true" />
        </div>
        <div>
          <h2 className="ai-title">AI Study Coach</h2>
          <p className="ai-subtitle">Adaptive recommendations synthesized from your solve history</p>
        </div>
      </div>

      <div className="ai-insight-box">
        <p>&ldquo;{insight}&rdquo;</p>
      </div>

      <div className="ai-tasks-container">
        <h3 className="ai-tasks-heading">Today&apos;s Recommended Plan</h3>
        <div className="ai-tasks-list">
          {recommendations.map((task, idx) => (
            <button
              key={idx}
              type="button"
              className={`ai-task-item task-${task.type}`}
              onClick={() => handleTaskClick(task)}
            >
              <div className="ai-task-content">
                <div className="ai-task-row">
                  <span className="ai-task-title">{task.title}</span>
                  <span className="ai-task-meta tabular-nums">
                    <Clock size={13} aria-hidden="true" /> {task.estimatedMinutes} min
                  </span>
                </div>
                {task.confidence && (
                  <div className="ai-task-confidence">
                    <Activity size={12} aria-hidden="true" /> <strong>{task.confidence}</strong>
                  </div>
                )}
                {task.reason && (
                  <div className="ai-task-reason">
                    <Target size={12} className="ai-task-reason-icon" aria-hidden="true" />{' '}
                    <span>
                      <em>Why?</em> {task.reason}
                    </span>
                  </div>
                )}
              </div>
              <div className="ai-task-chevron">
                <ChevronRight size={16} className="ai-task-arrow" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
