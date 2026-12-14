import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useUserData } from '../contexts/UserDataContext';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { getActiveSessionConfig } from '../utils/sessionConfigHelper';
import { loadQuestionBanks, QuestionBankStatus } from '../utils/questionBankLoader';
import { selectAdaptiveQuestions } from '../intelligence/questionIntelligence/adaptive/adaptiveQuestionSelector';
import { compileLearnerState } from '../intelligence/learnerStateCompiler';
import { HelpCircle, ChevronLeft, ChevronRight, CheckCircle2, Bookmark, Trash2, AlertTriangle } from 'lucide-react';
import QuestionIntelligenceBadge from '../components/QuestionIntelligenceBadge';
import { formatMathHtml, shuffleQuestionOptions } from '../utils/mathUtils';
import './TestSession.css';

// Dynamic imports metadata
import metadata from '../data/metadata';

// Coherent Set-based sampler
function sampleQuestions(config, pool) {
  if (config.overrideQuestionIds && config.overrideQuestionIds.length > 0) {
    const ids = new Set(config.overrideQuestionIds.map(String));
    const list = [];
    Object.values(pool).forEach(catList => {
      catList.forEach(q => {
        if (ids.has(q.id.toString())) {
          list.push(q);
        }
      });
    });
    return config.overrideQuestionIds
      .map(id => list.find(q => q.id.toString() === id.toString()))
      .filter(Boolean)
      .map(q => {
        const diff = q.difficulty || 'MEDIUM';
        const marks = diff === 'HIGH' ? 3.0 : diff === 'LOW' ? 1.0 : 2.0;
        const negMarks = q.type === 'NAT' ? 0.0 : (diff === 'HIGH' ? -1.00 : diff === 'LOW' ? -0.33 : -0.66);
        const elo = diff === 'HIGH' ? 1500 : diff === 'LOW' ? 900 : 1200;
        return shuffleQuestionOptions({ ...q, marks, negativeMarks: negMarks, questionElo: elo });
      });
  }

  const count = config.count || 20;
  const dist = config.distribution || {};
  const distEntries = Object.entries(dist).filter(([, pct]) => pct > 0);
  const shuffle = (arr) => [...arr].sort(() => 0.5 - Math.random());

  let selection = [];

  if (distEntries.length > 0) {
    const totalPct = distEntries.reduce((s, [, p]) => s + p, 0) || 100;
    distEntries.forEach(([catKey, pct], idx) => {
      const catPool = pool[catKey] || [];
      if (catPool.length === 0) return;
      const targetForCat =
        idx === distEntries.length - 1
          ? Math.max(1, count - selection.length)
          : Math.max(1, Math.round((pct / totalPct) * count));

      const lowPool = catPool.filter(q => q.difficulty === 'LOW');
      const medPool = catPool.filter(q => !q.difficulty || q.difficulty === 'MEDIUM');
      const highPool = catPool.filter(q => q.difficulty === 'HIGH');

      const lowTarget = Math.round(targetForCat * 0.25);
      const highTarget = Math.round(targetForCat * 0.25);
      const medTarget = Math.max(1, targetForCat - lowTarget - highTarget);

      const picked = [
        ...shuffle(lowPool).slice(0, lowTarget),
        ...shuffle(medPool).slice(0, medTarget),
        ...shuffle(highPool).slice(0, highTarget),
      ];
      if (picked.length < targetForCat) {
        const used = new Set(picked.map(q => q.id));
        picked.push(...shuffle(catPool.filter(q => !used.has(q.id))).slice(0, targetForCat - picked.length));
      }
      selection.push(...picked.slice(0, targetForCat));
    });
  }

  if (selection.length < count) {
    const allAvailable = Object.values(pool).flat();
    const usedIds = new Set(selection.map(q => q.id));
    const leftovers = shuffle(allAvailable.filter(q => !usedIds.has(q.id)));
    selection.push(...leftovers.slice(0, count - selection.length));
  }

  const finalSelection = selection.slice(0, count);

  // Assign Marks & ELO Ratings
  const enriched = finalSelection.map(q => {
    const diff = q.difficulty || 'MEDIUM';
    let marks = 2.0;
    let negMarks = -0.66;
    let elo = 1200;

    if (diff === 'LOW') {
      marks = 1.0;
      negMarks = -0.33;
      elo = 900;
    } else if (diff === 'HIGH') {
      marks = 3.0;
      negMarks = -1.00;
      elo = 1500;
    }

    if (q.type === 'NAT') {
      negMarks = 0.0;
    }

    return shuffleQuestionOptions({
      ...q,
      marks,
      negativeMarks: negMarks,
      questionElo: elo,
    });
  });

  return enriched.sort(() => 0.5 - Math.random());
}

export default function TestSession() {
  const { user } = useAuth();
  const location = useLocation();
  const { 
    questionProgress, 
    masteryScores, 
    mistakes, 
    spacedRepetition, 
    recordDetailedAnswer 
  } = useUserData();
  const navigate = useNavigate();

  const [config, setConfig] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // States: key is question ID
  const [selectedOptions, setSelectedOptions] = useState({}); // user answers (index for MCQ, array for MSQ, text for NAT)
  const [visitedQuestions, setVisitedQuestions] = useState({}); // true/false
  const [markedForReview, setMarkedForReview] = useState({}); // true/false
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);
  const [attemptId, setAttemptId] = useState('');
  
  // Telemetry & strategy states
  const [confidences, setConfidences] = useState({});
  const [timeSpentMap, setTimeSpentMap] = useState({});
  const [answerHistory, setAnswerHistory] = useState({});

  const [initStage, setInitStage] = useState('CONFIG_VALIDATING');
  const [initError, setInitError] = useState(null);
  const [takingLonger, setTakingLonger] = useState(false);
  const [diagnosticsLog, setDiagnosticsLog] = useState(null);

  const timerRef = useRef(null);

  // Load or initialize test session
  useEffect(() => {
    async function initSession() {
      // 15 seconds watchdog timer
      const watchdog = setTimeout(() => {
        setInitStage('SESSION_INITIALIZATION_FAILED');
        setInitError('Question bank initialization timed out.');
      }, 15000);

      // 5 seconds warning timer
      const longerTimer = setTimeout(() => {
        setTakingLonger(true);
      }, 5000);

      try {
        setInitStage('CONFIG_VALIDATING');
        const parsedConfig = getActiveSessionConfig(location.state);
        setConfig(parsedConfig);

        // Enter Fullscreen on test start
        try {
          if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(() => {});
          }
        } catch (e) {}

        const sessionStr = localStorage.getItem('current_test_session');
        if (sessionStr) {
          // Resume session
          const session = JSON.parse(sessionStr);
          setQuestions(session.questions);
          setCurrentIdx(session.currentIdx);
          setSelectedOptions(session.selectedOptions || {});
          setVisitedQuestions(session.visitedQuestions || {});
          setMarkedForReview(session.markedForReview || {});
          setAttemptId(session.attemptId || `attempt_${Date.now()}`);
          setConfidences(session.confidences || {});
          setTimeSpentMap(session.timeSpentMap || {});
          setAnswerHistory(session.answerHistory || {});
          
          const endTime = parseInt(localStorage.getItem('current_test_end_time') || '0');
          const remaining = Math.max(0, endTime - Math.floor(Date.now() / 1000));
          setTimerSeconds(remaining);
          
          setInitStage('SESSION_READY');
          clearTimeout(watchdog);
          clearTimeout(longerTimer);
        } else {
          setInitStage('BANKS_LOADING');
          
          const category = parsedConfig.category || 'Mechanical Engineering';
          const dist = parsedConfig.distribution || { [category]: 100 };
          const requestedCategories = Object.keys(dist).filter(cat => dist[cat] > 0);

          // Central loader (with 8-sec per-bank watchdog)
          const loadState = await loadQuestionBanks(requestedCategories, [category]);
          if (loadState.status === QuestionBankStatus.FAILED) {
            throw new Error(loadState.error || 'Failed to load question banks.');
          }

          setInitStage('CANDIDATES_BUILDING');
          let testQs = [];

          if (parsedConfig.mode === 'adaptive') {
            setInitStage('QUESTIONS_SELECTING');
            
            // Dynamic compile of all questions to search against
            const [me, qa, di, dilr, lr] = await Promise.all([
              fetch('/data/mechEngQuestions.json').then(r => r.json()).then(d => ({ default: d })),
              fetch('/data/quantsQuestions.json').then(r => r.json()).then(d => ({ default: d })),
              fetch('/data/dataInterpretationQuestions.json').then(r => r.json()).then(d => ({ default: d })),
              fetch('/data/dilrQuestions.json').then(r => r.json()).then(d => ({ default: d })),
              fetch('/data/logicalReasoningQuestions.json').then(r => r.json()).then(d => ({ default: d }))
            ]);
            const allQs = [...me.default, ...qa.default, ...di.default, ...dilr.default, ...lr.default];

            // Build compiled attempts array
            const compiledAttempts = [];
            Object.keys(questionProgress || {}).forEach(qId => {
              const prog = questionProgress[qId];
              const quest = allQs.find(q => q.id.toString() === qId);
              compiledAttempts.push({
                id: parseInt(qId),
                topic: quest ? quest.topic : 'General',
                category: quest ? quest.category : 'General',
                correct: prog.status === 'correct',
                solveTime: (prog.solveTimeMs || 60000) / 1000,
                timeRatio: (prog.solveTimeMs || 60000) / 60000,
                confidence: prog.confidence || 'Sure',
                changedAnswer: prog.changedAnswer || false,
                date: prog.updatedAt || new Date().toISOString()
              });
            });

            const topicElo = {};
            Object.keys(masteryScores || {}).forEach(key => {
              const docData = masteryScores[key];
              if (docData.topic) topicElo[docData.topic] = Math.round(600 + (docData.score || docData.probabilityKnown || 0) * 900);
            });

            const srItems = Object.values(spacedRepetition || {}).map((item) => ({
              questionId: item.questionId,
              topic: item.topic || 'General',
              lastReviewed: item.lastReviewDate,
              intervalDays: item.interval || 1
            }));

            const learnerState = compileLearnerState({
              userId: user?.uid || 'guest',
              attempts: compiledAttempts,
              topicMasteryElo: topicElo,
              srItems,
              recentMockScores: [],
              peerPool: [],
              mistakes: mistakes || {},
              questionDb: allQs
            });

            
            // Select questions with fallback ladder and collapse diagnostics
            const adaptiveResult = selectAdaptiveQuestions(parsedConfig, loadState.pools, learnerState);
            testQs = adaptiveResult.questions;
            setDiagnosticsLog(adaptiveResult.diagnostics);
            console.log("[Adaptive Selection Diagnostics]", {
              fallbackLevel: adaptiveResult.fallbackLevel,
              diagnostics: adaptiveResult.diagnostics
            });
          } else {
            testQs = sampleQuestions(parsedConfig, loadState.pools);
          }

          if (!testQs || testQs.length === 0) {
            throw new Error("No eligible questions could be prepared for this session.");
          }

          setQuestions(testQs);
          
          const newAttemptId = `attempt_${Date.now()}`;
          setAttemptId(newAttemptId);

          const durationSecs = parsedConfig.duration * 60;
          setTimerSeconds(durationSecs);

          const now = Math.floor(Date.now() / 1000);
          localStorage.setItem('current_test_end_time', (now + durationSecs).toString());

          const initialVisited = { [testQs[0]?.id]: true };
          setVisitedQuestions(initialVisited);

          // Save initial state
          localStorage.setItem('current_test_session', JSON.stringify({
            questions: testQs,
            currentIdx: 0,
            selectedOptions: {},
            visitedQuestions: initialVisited,
            markedForReview: {},
            attemptId: newAttemptId
          }));
          
          setInitStage('SESSION_READY');
          clearTimeout(watchdog);
          clearTimeout(longerTimer);
        }
      } catch (err) {
        console.error("Error during dynamic session initialization:", err);
        setInitStage('SESSION_INITIALIZATION_FAILED');
        setInitError(err.message || 'Initialization failed.');
        clearTimeout(watchdog);
        clearTimeout(longerTimer);
      }
    }

    initSession();
  }, [user, questionProgress]);

  // Timer interval setup
  useEffect(() => {
    if (questions.length === 0) return;

    if (timerSeconds <= 0) {
      submitTest(true);
      return;
    }

    timerRef.current = setInterval(() => {
      const endTime = parseInt(localStorage.getItem('current_test_end_time') || '0');
      const remaining = Math.max(0, endTime - Math.floor(Date.now() / 1000));
      
      setTimerSeconds(remaining);
      
      // Increment time spent on the active question
      const activeQ = questions[currentIdx];
      if (activeQ) {
        setTimeSpentMap(prev => ({
          ...prev,
          [activeQ.id]: (prev[activeQ.id] || 0) + 1
        }));
      }

      if (remaining <= 0) {
        submitTest(true);
      }
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [timerSeconds, questions, currentIdx]);

  // Reactive localStorage sync effect
  useEffect(() => {
    if (questions.length === 0) return;
    localStorage.setItem('current_test_session', JSON.stringify({
      questions,
      currentIdx,
      selectedOptions,
      visitedQuestions,
      markedForReview,
      attemptId,
      confidences,
      timeSpentMap,
      answerHistory
    }));
  }, [questions, currentIdx, selectedOptions, visitedQuestions, markedForReview, attemptId, confidences, timeSpentMap, answerHistory]);

  const [isAdapting, setIsAdapting] = useState(false);
  const [adaptingMessage, setAdaptingMessage] = useState('');

  const handleNext = () => {
    proceedNext();
  };

  const proceedNext = () => {
    if (currentIdx < questions.length - 1) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      setVisitedQuestions((prev) => ({ ...prev, [questions[nextIdx].id]: true }));
    }
  };

  const handlePrevious = () => {
    if (currentIdx > 0) {
      const prevIdx = currentIdx - 1;
      setCurrentIdx(prevIdx);
      setVisitedQuestions((prev) => ({ ...prev, [questions[prevIdx].id]: true }));
    }
  };

  const handleSaveAndNext = () => {
    handleNext();
  };

  const handleMarkForReviewAndNext = () => {
    const qId = questions[currentIdx].id;
    setMarkedForReview(prev => ({ ...prev, [qId]: true }));
    handleNext();
  };

  const handleClearResponse = () => {
    const qId = questions[currentIdx].id;
    setSelectedOptions(prev => {
      const updated = { ...prev };
      delete updated[qId];
      // Clean marked for review as well
      setMarkedForReview(r => {
        const updatedReview = { ...r };
        delete updatedReview[qId];
        return updatedReview;
      });
      return updated;
    });
  };

  const handleOptionSelect = (optIdx) => {
    const q = questions[currentIdx];
    const qId = q.id;

    // Track selection history
    setAnswerHistory(prev => {
      const hist = prev[qId] || [];
      if (hist[hist.length - 1] !== optIdx) {
        return { ...prev, [qId]: [...hist, optIdx] };
      }
      return prev;
    });

    if (q.type === 'MSQ') {
      setSelectedOptions(prev => {
        const currentSelection = prev[qId] || [];
        let nextSelection;
        if (currentSelection.includes(optIdx)) {
          nextSelection = currentSelection.filter(i => i !== optIdx);
        } else {
          nextSelection = [...currentSelection, optIdx];
        }
        return { ...prev, [qId]: nextSelection };
      });
    } else {
      setSelectedOptions(prev => ({ ...prev, [qId]: optIdx }));
    }
  };

  const handleNatInputChange = (val) => {
    const qId = questions[currentIdx].id;
    
    setAnswerHistory(prev => {
      const hist = prev[qId] || [];
      if (hist[hist.length - 1] !== val) {
        return { ...prev, [qId]: [...hist, val] };
      }
      return prev;
    });

    setSelectedOptions(prev => ({ ...prev, [qId]: val }));
  };

  // Keyboard Shortcuts
  useEffect(() => {
    if (questions.length === 0 || showConfirmSubmit) return;
    
    const handleKeyDown = (e) => {
      // Don't trigger if user is typing in an input field (e.g. NAT)
      if (e.target.tagName.toLowerCase() === 'input') return;

      const q = questions[currentIdx];
      switch(e.key) {
        case 'ArrowRight':
          handleNext();
          break;
        case 'ArrowLeft':
          handlePrevious();
          break;
        case 'm':
        case 'M':
          handleMarkForReviewAndNext();
          break;
        case ' ': // Spacebar
          e.preventDefault(); // prevent scrolling
          handleClearResponse();
          break;
        case 'a': case 'A': if (q?.type !== 'NAT' && q?.options?.length > 0) handleOptionSelect(0); break;
        case 'b': case 'B': if (q?.type !== 'NAT' && q?.options?.length > 1) handleOptionSelect(1); break;
        case 'c': case 'C': if (q?.type !== 'NAT' && q?.options?.length > 2) handleOptionSelect(2); break;
        case 'd': case 'D': if (q?.type !== 'NAT' && q?.options?.length > 3) handleOptionSelect(3); break;
        default: break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [questions, currentIdx, showConfirmSubmit, selectedOptions, markedForReview]);

  const getQuestionStatusClass = (idx) => {
    const q = questions[idx];
    if (!q) return 'palette-btn not-visited';
    
    const qId = q.id;
    const isAns = selectedOptions[qId] !== undefined && selectedOptions[qId] !== '';
    const isMarked = markedForReview[qId];
    const isVisited = visitedQuestions[qId];

    if (isAns && isMarked) return 'palette-btn answered-marked';
    if (isMarked) return 'palette-btn marked';
    if (isAns) return 'palette-btn answered';
    if (isVisited) return 'palette-btn visited-not-answered';
    return 'palette-btn not-visited';
  };

  const submitTest = async (auto = false) => {
    if (submitting) return;
    setSubmitting(true);
    clearInterval(timerRef.current);
    
    // Exit Fullscreen
    try {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (e) {}

    // Calculation logic
    let correctCount = 0;
    let incorrectCount = 0;
    let totalMarksEarned = 0;
    let maxTestMarks = 0;
    let totalQuestionEloSum = 0;
    const detailedReport = [];

    questions.forEach((q) => {
      const qId = q.id;
      const ans = selectedOptions[qId];
      let isCorrect = false;
      let isAttempted = ans !== undefined && ans !== '';

      const qMarks = q.marks !== undefined ? q.marks : (q.difficulty === 'HIGH' ? 3.0 : q.difficulty === 'LOW' ? 1.0 : 2.0);
      const qNegMarks = q.type === 'NAT' ? 0.0 : (q.negativeMarks !== undefined ? q.negativeMarks : -(qMarks * 0.33));
      const qElo = q.questionElo !== undefined ? q.questionElo : (q.difficulty === 'HIGH' ? 1500 : q.difficulty === 'LOW' ? 900 : 1200);

      maxTestMarks += qMarks;
      totalQuestionEloSum += qElo;

      if (isAttempted) {
        if (q.type === 'MSQ') {
          const correctArr = q.correct || [];
          const userArr = ans || [];
          isCorrect = correctArr.length === userArr.length && correctArr.every(v => userArr.includes(v));
        } else if (q.type === 'NAT') {
          const rawTarget = q.correctAnswer ?? q.answer ?? q.correct;
          const uStr = String(ans).trim().toLowerCase();
          const tStr = String(rawTarget).trim().toLowerCase();
          if (uStr === tStr) {
            isCorrect = true;
          } else {
            const userVal = parseFloat(uStr);
            const correctVal = parseFloat(tStr);
            isCorrect = !Number.isNaN(userVal) && !Number.isNaN(correctVal) && Math.abs(userVal - correctVal) <= 0.05;
          }
        } else {
          isCorrect = ans === q.correct;
        }

        if (isCorrect) {
          correctCount++;
          totalMarksEarned += qMarks;
        } else {
          incorrectCount++;
          if (config.negativeMarking !== false) {
            totalMarksEarned += qNegMarks; // qNegMarks is negative e.g. -0.66
          }
        }
      }

      detailedReport.push({
        id: q.id,
        question: q.question || '',
        options: q.options || [],
        correct: q.correct !== undefined ? q.correct : null,
        userAnswer: ans !== undefined ? ans : null,
        isCorrect,
        isAttempted,
        explanation: q.explanation || '',
        category: q.category || 'Mechanical Engineering',
        topic: q.topic || 'General',
        type: q.type || 'MCQ',
        difficulty: q.difficulty || 'MEDIUM',
        marks: qMarks,
        negativeMarks: qNegMarks,
        questionElo: qElo,
        confidence: confidences[q.id] || null,
        timeSpentSeconds: timeSpentMap[q.id] || 0,
        answerHistory: answerHistory[q.id] || []
      });
    });

    const accuracy = correctCount + incorrectCount > 0 
      ? Math.round((correctCount / (correctCount + incorrectCount)) * 100) 
      : 0;

    const timeSpent = config.duration * 60 - timerSeconds;
    const finalMarks = parseFloat(Math.max(0, totalMarksEarned).toFixed(2));
    const maxMarksVal = parseFloat(maxTestMarks.toFixed(2));
    const marksPercentage = maxMarksVal > 0 ? Math.round((finalMarks / maxMarksVal) * 100) : 0;

    // Performance ELO Calculation
    const avgQuestionElo = questions.length > 0 ? Math.round(totalQuestionEloSum / questions.length) : 1200;
    const scoreRatio = maxMarksVal > 0 ? (finalMarks / maxMarksVal) : 0;
    const eloAdjustment = Math.round((scoreRatio - 0.5) * 250);
    const performanceElo = Math.min(1800, Math.max(600, avgQuestionElo + eloAdjustment));

    const testResult = {
      testName: config.name || 'Mechanical Engineering GET Assessment Mock',
      mode: config.mode || 'preset',
      intent: config.intent || 'OPTIMAL',
      total: questions.length,
      attempted: correctCount + incorrectCount,
      correct: correctCount,
      incorrect: incorrectCount,
      score: finalMarks,
      totalMarks: finalMarks,
      maxMarks: maxMarksVal,
      marksPercentage,
      accuracy,
      performanceElo,
      avgQuestionElo,
      timeSpentSeconds: timeSpent,
      submittedAt: new Date().toISOString(),
      report: detailedReport,
      confidences,
      timeSpentMap,
      answerHistory
    };

    // Use attemptId as the document name for idempotency
    let testId = attemptId || `test_${Date.now()}`;
    try {
      if (user) {
        const docRef = doc(db, 'users', user.uid, 'tests', testId);
        const safeTestResult = JSON.parse(JSON.stringify(testResult, (k, v) => v === undefined ? null : v));
        
        const savePromises = [setDoc(docRef, safeTestResult)];

        // Track each question result in the adaptive mastery context
        const promises = questions.map((q) => {
          const repItem = detailedReport.find(item => item.id === q.id);
          const isCorrect = repItem ? repItem.isCorrect : false;
          const qTimeMs = (timeSpentMap[q.id] || 0) * 1000;
          const confidence = confidences[q.id] || null;
          return recordDetailedAnswer(q, isCorrect, qTimeMs, confidence);
        });
        
        savePromises.push(Promise.all(promises));

        // Use Promise.race to prevent hanging indefinitely (e.g. if offline or Firestore stalls)
        const timeoutPromise = new Promise((resolve) => setTimeout(resolve, 3500));
        await Promise.race([
          Promise.all(savePromises),
          timeoutPromise
        ]);
      } else {
        localStorage.setItem(`guest_test_result_${testId}`, JSON.stringify(testResult));
      }
    } catch (err) {
      console.error("Error saving scorecard:", err);
    }

    // Clear state
    localStorage.removeItem('current_test_session');
    localStorage.removeItem('current_test_config');
    localStorage.removeItem('current_test_end_time');

    navigate(`/tests/result/${testId}`, { state: { result: testResult } });
  };

  if (initStage === 'SESSION_INITIALIZATION_FAILED') {
    return (
      <div className="loading-fullscreen" style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'var(--bg-body)', display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center', zIndex: 100000, padding: '2rem'
      }}>
        <h2 style={{ color: 'var(--danger)', marginBottom: '1.25rem', fontFamily: 'var(--font-display)' }}>SESSION COULD NOT START</h2>
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', maxWidth: '480px', marginBottom: '2.5rem', lineHeight: 1.6 }}>
          Mahi could not prepare this session.<br />
          <strong>Reason:</strong> {initError || 'Question bank initialization timed out.'}
        </p>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={() => window.location.reload()} style={{ padding: '0.75rem 1.5rem', fontWeight: 600 }}>
            Retry Session
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/oa-practice')} style={{ padding: '0.75rem 1.5rem', fontWeight: 600 }}>
            Return to Practice
          </button>
        </div>
      </div>
    );
  }

  if (initStage !== 'SESSION_READY') {
    const isStageDone = (stage) => {
      const stages = ['CONFIG_VALIDATING', 'BANKS_LOADING', 'CANDIDATES_BUILDING', 'QUESTIONS_SELECTING', 'SESSION_READY'];
      const currentIdx = stages.indexOf(initStage);
      const targetIdx = stages.indexOf(stage);
      return targetIdx < currentIdx;
    };

    return (
      <div className="loading-fullscreen" style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'var(--bg-body)', display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center', zIndex: 100000
      }}>
        <div className="spinner" style={{
          border: '4px solid var(--border)', borderTop: '4px solid var(--accent)',
          borderRadius: '50%', width: '50px', height: '50px',
          animation: 'spin 1s linear infinite', marginBottom: '2rem'
        }}></div>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        
        <h3 style={{ marginBottom: '1.5rem', fontFamily: 'var(--font-display)', fontSize: '1.25rem', letterSpacing: '0.05em' }}>PREPARING YOUR SESSION</h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '300px', fontSize: '0.9rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', opacity: isStageDone('CONFIG_VALIDATING') ? 1 : 0.5 }}>
            <span style={{ color: isStageDone('CONFIG_VALIDATING') ? 'var(--success)' : 'var(--text-secondary)', fontWeight: 'bold' }}>
              {isStageDone('CONFIG_VALIDATING') ? '✓' : '○'}
            </span>
            <span>Session objective configured</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', opacity: isStageDone('BANKS_LOADING') ? 1 : 0.5 }}>
            <span style={{ color: isStageDone('BANKS_LOADING') ? 'var(--success)' : 'var(--text-secondary)', fontWeight: 'bold' }}>
              {isStageDone('BANKS_LOADING') ? '✓' : '○'}
            </span>
            <span>Question banks loaded</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', opacity: isStageDone('CANDIDATES_BUILDING') ? 1 : 0.5 }}>
            <span style={{ color: isStageDone('CANDIDATES_BUILDING') ? 'var(--success)' : 'var(--text-secondary)', fontWeight: 'bold' }}>
              {isStageDone('CANDIDATES_BUILDING') ? '✓' : '○'}
            </span>
            <span>Building candidate pool</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', opacity: isStageDone('QUESTIONS_SELECTING') ? 1 : 0.5 }}>
            <span style={{ color: isStageDone('QUESTIONS_SELECTING') ? 'var(--success)' : 'var(--text-secondary)', fontWeight: 'bold' }}>
              {isStageDone('QUESTIONS_SELECTING') ? '✓' : '○'}
            </span>
            <span>Selecting questions</span>
          </div>
        </div>

        {takingLonger && (
          <p style={{ marginTop: '1.5rem', color: 'var(--warning)', fontSize: '0.85rem', fontWeight: 600 }}>
            This is taking longer than expected...
          </p>
        )}
      </div>
    );
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const currentQuestion = questions[currentIdx];
  const hasContext = currentQuestion?.contextHtml;

  return (
    <div className="test-session-fullscreen">
      {/* Header */}
      <header className="test-header">
        <div className="test-title-section">
          <h2>{config.name}</h2>
          <span className="badge badge-accent">{questions.length} Qs</span>
        </div>
        
        <div className="test-timer-section">
          <div className="timer-box">
            <span className="timer-label">TIME REMAINING:</span>
            <span className={`timer-clock ${timerSeconds < 120 ? 'timer-danger' : ''}`}>
              {formatTime(timerSeconds)}
            </span>
          </div>
          <button className="btn btn-danger" onClick={() => setShowConfirmSubmit(true)}>
            Submit Test
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="test-main-container">
        
        {/* Left Side: Question Pane */}
        <div className="test-question-pane">
          
          {/* Top Panel: Question Category Info */}
          <div className="question-info-bar">
            <span>Question {currentIdx + 1} of {questions.length}</span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <span className="badge">{currentQuestion.category}</span>
              <span className="badge">{currentQuestion.topic}</span>
              <span className="badge badge-accent">{currentQuestion.type}</span>
              <QuestionIntelligenceBadge attempts={currentQuestion.stats?.totalAttempts || 0} />
              <span className="badge">+1.0 / {config.negativeMarking ? '-0.33' : '0.0'} Marks</span>
            </div>
          </div>

          {/* Core Layout Split or Single */}
          <div className={`question-render-area ${hasContext ? 'split-pane' : ''}`}>
            
            {hasContext && (
              <div className="scenario-panel" dangerouslySetInnerHTML={{ __html: formatMathHtml(currentQuestion.contextHtml) }} />
            )}

            <div className="question-body-panel">
              <div className="question-text-block">
                <h3 dangerouslySetInnerHTML={{ __html: formatMathHtml(currentQuestion.question) }} />
              </div>

              <div className="options-selector-block">
                {currentQuestion.type === 'NAT' ? (
                  <div className="nat-input-wrapper">
                    <p className="nat-helper">Enter your numeric or TITA answer:</p>
                    <input 
                      type="text"
                      inputMode="decimal"
                      className="form-input nat-text-input" 
                      value={selectedOptions[currentQuestion.id] || ''} 
                      onChange={(e) => handleNatInputChange(e.target.value)}
                      placeholder="Type your answer..." 
                    />
                  </div>
                ) : (
                  <div className="options-grid">
                    {currentQuestion.options.map((opt, optIdx) => {
                      const isSelected = currentQuestion.type === 'MSQ'
                        ? (selectedOptions[currentQuestion.id] || []).includes(optIdx)
                        : selectedOptions[currentQuestion.id] === optIdx;

                      return (
                        <div 
                          key={optIdx} 
                          className={`option-row card card-interactive ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleOptionSelect(optIdx)}
                        >
                          <div className="option-marker">{chr(65 + optIdx)}</div>
                          <div className="option-text" dangerouslySetInnerHTML={{ __html: formatMathHtml(opt) }} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Option Confidence Selector */}
              {selectedOptions[currentQuestion.id] !== undefined && selectedOptions[currentQuestion.id] !== '' && (
                <div className="confidence-tracking-section" style={{
                  marginTop: '1.5rem',
                  padding: '1rem',
                  background: 'var(--bg-body)',
                  border: '1px dashed var(--border)',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  animation: 'fadeIn 0.2s ease'
                }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>How confident are you?</span>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {['sure', 'unsure', 'guess'].map(c => {
                      const isConfSelected = confidences[currentQuestion.id] === c;
                      return (
                        <button
                          key={c}
                          className={`btn ${isConfSelected ? 'btn-primary' : 'btn-ghost'}`}
                          style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', textTransform: 'capitalize' }}
                          onClick={() => setConfidences(prev => ({ ...prev, [currentQuestion.id]: c }))}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* Footer Controls */}
          <footer className="test-control-footer">
            <div className="control-left">
              <button className="btn btn-secondary" onClick={handleClearResponse}>
                Clear Response
              </button>
              <button className="btn btn-secondary" onClick={handleMarkForReviewAndNext}>
                <Bookmark size={14} /> Mark for Review & Next
              </button>
            </div>
            
            <div className="control-right">
              <button className="btn btn-secondary" onClick={handlePrevious} disabled={currentIdx === 0}>
                <ChevronLeft size={16} /> Previous
              </button>
              <button className="btn btn-primary" onClick={handleSaveAndNext}>
                Save & Next <ChevronRight size={16} />
              </button>
            </div>
          </footer>

        </div>

        {/* Right Side: Sidebar Palette */}
        <aside className="test-sidebar-palette">
          <h3>Question Palette</h3>
          
          <div className="palette-grid">
            {questions.map((_, idx) => (
              <button 
                key={idx} 
                className={getQuestionStatusClass(idx)}
                onClick={() => {
                  setCurrentIdx(idx);
                  setVisitedQuestions(prev => {
                    const updated = { ...prev, [questions[idx].id]: true };
                    saveSessionToStorage(timerSeconds);
                    return updated;
                  });
                }}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          <div className="palette-legend">
            <h4>Legend</h4>
            <div className="legend-row">
              <span className="legend-dot not-visited"></span>
              <span>Not Visited</span>
            </div>
            <div className="legend-row">
              <span className="legend-dot visited-not-answered"></span>
              <span>Not Answered</span>
            </div>
            <div className="legend-row">
              <span className="legend-dot answered"></span>
              <span>Answered</span>
            </div>
            <div className="legend-row">
              <span className="legend-dot marked"></span>
              <span>Marked for Review</span>
            </div>
            <div className="legend-row">
              <span className="legend-dot answered-marked"></span>
              <span>Answered & Marked</span>
            </div>
          </div>
        </aside>

      </div>

      {/* Confirmation Modal */}
      {showConfirmSubmit && (
        <div className="modal-overlay">
          <div className="modal-content card">
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '1rem', color: 'var(--warning)' }}>
              <AlertTriangle size={24} />
              <h3 style={{ margin: 0 }}>Confirm Submission</h3>
            </div>
            <p>Are you sure you want to submit your online assessment? You cannot undo this action.</p>
            <div className="modal-stats" style={{ display: 'flex', gap: '1rem', margin: '1.5rem 0', background: 'var(--bg-body)', padding: '1rem', borderRadius: '8px' }}>
              <div>
                <span className="stat-label" style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>TOTAL Qs</span>
                <span style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>{questions.length}</span>
              </div>
              <div>
                <span className="stat-label" style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>ANSWERED</span>
                <span style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--success)' }}>
                  {Object.keys(selectedOptions).length}
                </span>
              </div>
              <div>
                <span className="stat-label" style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>UNANSWERED</span>
                <span style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--danger)' }}>
                  {questions.length - Object.keys(selectedOptions).length}
                </span>
              </div>
            </div>
            <div className="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <button className="btn btn-secondary" onClick={() => setShowConfirmSubmit(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={() => submitTest()}>
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Helpers
function chr(code) {
  return String.fromCharCode(code);
}
