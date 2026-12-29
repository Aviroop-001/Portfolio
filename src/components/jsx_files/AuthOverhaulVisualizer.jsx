import React, { useState, useEffect } from 'react';
import '../styling_files/agenticVisualizer.scss';
import { motion, AnimatePresence } from 'framer-motion';
import {
  IoShieldCheckmarkOutline,
  IoKeyOutline,
  IoLayersOutline,
  IoPulseOutline,
  IoCloudOfflineOutline,
  IoCheckmarkCircle
} from 'react-icons/io5';
import {
  FiPlay,
  FiPause,
  FiRotateCcw,
  FiChevronRight,
  FiChevronLeft,
  FiAlertTriangle,
  FiExternalLink
} from 'react-icons/fi';

const authStepsData = [
  {
    id: 'jwt_verify',
    step: '01',
    name: 'Local JWKS Verify',
    desc: 'Verifies RS256 signed JWTs & packed claims (sub, org_id, roles) in CPU memory via 24h cached JWKS—cutting session-check p50 from 224 ms to 2.4 ms.',
    icon: <IoKeyOutline />,
    graphic: {
      type: 'code',
      title: 'authenticateJWT.ts (2.4 ms p50)',
      code: `// Zero network hops: verify signed claims locally in memory
const token = req.headers.authorization?.split(' ')[1];

jwt.verify(token, getCachedJWKSKey, {
  algorithms: ['RS256'],
  issuer: 'https://auth.commerceiq.ai',
}, (err, claims) => {
  if (err) return res.status(401).json({ code: 'INVALID_TOKEN' });
  req.user = { userId: claims.sub, orgId: claims.org_id, roles: claims.roles };
  return next(); // 224 ms ➔ 2.4 ms (93× faster)
});`
    }
  },
  {
    id: 'zero_fanout',
    step: '02',
    name: 'Zero N+1 Fan-Out',
    desc: 'Replaced 150 sequential IdP HTTP calls per workspace load with a single indexed PostgreSQL query synced asynchronously via Kafka.',
    icon: <IoLayersOutline />,
    graphic: {
      type: 'reasoning',
      title: 'User-Details Read Path Benchmark',
      metrics: [
        { label: 'Legacy N+1 Pattern', val: '150 Sync IdP HTTP Calls (19.1 s p95)' },
        { label: 'New Read Path', val: '1 Indexed PG Query (0.62 s p95)' },
        { label: 'Write Sync', val: 'Async Kafka Webhook Upsert' },
        { label: 'Core API Speedup', val: '30% – 88% Faster End-to-End' }
      ]
    }
  },
  {
    id: 'rate_limits',
    step: '03',
    name: '1M+ Calls Eliminated',
    desc: 'Eliminating per-request introspection and member fan-out wiped out over 1,000,000 daily IdP API calls and dropped 429 rate-limit errors from 73K to 0.',
    icon: <IoPulseOutline />,
    graphic: {
      type: 'eval',
      title: 'Production IdP Load & Quota Verification',
      tests: [
        { name: 'Daily External IdP Calls', pass: true, detail: '1M+ Calls/Day Eliminated' },
        { name: 'HTTP 429 Rate-Limit Errors', pass: true, detail: '73,000 ➔ 0 per 3 hrs' },
        { name: 'Downstream Microservices', pass: true, detail: '30–88% Faster Core APIs' }
      ]
    }
  },
  {
    id: 'outage_shield',
    step: '04',
    name: 'Outage Resilience',
    desc: 'Decoupled transient IdP outages from authorization failures using retryable HTTP 503s with jittered backoff—cutting outage-driven logouts from 100% to 0%.',
    icon: <IoCloudOfflineOutline />,
    graphic: {
      type: 'code',
      title: 'resilienceInterceptor.ts (0% Logouts)',
      code: `// Treat IdP 503 as transient degradation, NEVER clear session tokens
if (error.response?.status === 503 && !originalRequest._retry) {
  originalRequest._retry = true;
  const retryAfter = parseInt(error.response.headers['retry-after'] || '5', 10);
  await sleep(retryAfter * 1000 + Math.random() * 500);
  return apiClient(originalRequest); // 100% Logouts ➔ 0%
}`
    }
  },
  {
    id: 'prod_rollout',
    step: '05',
    name: 'Zero-Drop Rollout',
    desc: 'Auth-platform overhaul shipped across core microservices with full observability, surviving external IdP maintenance windows with zero user disruption.',
    icon: <IoShieldCheckmarkOutline />,
    graphic: {
      type: 'pr',
      title: 'CommerceIQ SDE II Auth Overhaul',
      impact: '224 ms ➔ 2.4 ms p50  |  19.1 s ➔ 0.62 s p95  |  0% Outage Logouts',
      status: 'PRODUCTION VERIFIED • 1M+ CALLS SAVED/DAY'
    }
  }
];

export default function AuthOverhaulVisualizer() {
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [simulateOutage, setSimulateOutage] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;

    const duration = currentStepIndex === -1 ? 2400 : (currentStepIndex === 5 ? 6500 : 3500);

    const timer = setTimeout(() => {
      setCurrentStepIndex((prev) => {
        if (prev >= 5) {
          setIsPlaying(false);
          return 5;
        }
        return prev + 1;
      });
    }, duration);

    return () => clearTimeout(timer);
  }, [currentStepIndex, isPlaying]);

  const handlePlayPause = () => {
    if (currentStepIndex >= 5) {
      setCurrentStepIndex(-1);
      setIsPlaying(true);
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const handleRestart = () => {
    setCurrentStepIndex(-1);
    setIsPlaying(true);
  };

  const handlePrevStep = () => {
    setIsPlaying(false);
    setCurrentStepIndex((prev) => Math.max(-1, prev - 1));
  };

  const handleNextStep = () => {
    setIsPlaying(false);
    setCurrentStepIndex((prev) => Math.min(5, prev + 1));
  };

  const handleSelectStep = (index) => {
    setIsPlaying(false);
    setCurrentStepIndex(index);
  };

  const isSupervisorStep = currentStepIndex === -1;
  const isOutroStep = currentStepIndex === 5;
  const activeStepIndex = Math.max(0, Math.min(4, currentStepIndex));
  const currentStep = authStepsData[activeStepIndex];

  return (
    <div className="agentic-auto-canvas">
      {/* Header Block */}
      <div className="canvas-header-block">
        <div className="badge-pill">
          <span className="dot" />
          <span>COMMERCEIQ SDE II • AUTH-PLATFORM PERFORMANCE OVERHAUL</span>
        </div>
        <h2 className="main-headline">Stateless Signed JWT &amp; Outage-Resilient Auth</h2>
        <p className="sub-headline">
          Auto-playing execution visualizer • Click any step to inspect or simulate an external IdP outage
        </p>
      </div>

      {/* Controls Bar */}
      <div className="pipeline-controls-bar">
        <div className="playback-buttons">
          <button className="ctrl-btn play-btn" onClick={handlePlayPause} title={isPlaying ? 'Pause' : 'Play'}>
            {isPlaying ? <FiPause /> : <FiPlay />}
            <span>{isPlaying ? 'Pause' : (isOutroStep ? 'Replay' : 'Play')}</span>
          </button>
          <button className="ctrl-btn" onClick={handleRestart} title="Restart">
            <FiRotateCcw />
          </button>
          <div className="nav-step-group">
            <button className="ctrl-btn icon-only" onClick={handlePrevStep} disabled={currentStepIndex <= -1}>
              <FiChevronLeft />
            </button>
            <button className="ctrl-btn icon-only" onClick={handleNextStep} disabled={currentStepIndex >= 5}>
              <FiChevronRight />
            </button>
          </div>
          <button
            className="ctrl-btn"
            onClick={() => setSimulateOutage((prev) => !prev)}
            style={
              simulateOutage
                ? { borderColor: 'rgba(245, 158, 11, 0.7)', color: '#fbbf24', background: 'rgba(245, 158, 11, 0.14)' }
                : {}
            }
            title="Toggle external IdP outage simulation"
          >
            <FiAlertTriangle />
            <span>{simulateOutage ? 'IdP Outage: ON (0% Logouts)' : 'Simulate IdP Outage'}</span>
          </button>
        </div>

        {/* Step Selector Pills */}
        <div className="step-pills-row">
          <button
            className={`step-pill ${currentStepIndex === -1 ? 'active' : ''}`}
            onClick={() => handleSelectStep(-1)}
          >
            Gateway
          </button>
          {authStepsData.map((st, idx) => (
            <button
              key={st.id}
              className={`step-pill ${currentStepIndex === idx ? 'active' : (currentStepIndex > idx ? 'completed' : '')}`}
              onClick={() => handleSelectStep(idx)}
            >
              {st.step} {st.name.split(' ')[0]}
            </button>
          ))}
          <button
            className={`step-pill outro-pill ${currentStepIndex === 5 ? 'active' : ''}`}
            onClick={() => handleSelectStep(5)}
          >
            Impact Summary
          </button>
        </div>
      </div>

      {/* Stage Viewport */}
      <div className="architecture-stage">
        <AnimatePresence mode="wait">
          {!isOutroStep ? (
            <motion.div
              key="main-stage"
              className="main-execution-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.3 }}
            >
              {/* Supervisor / Gateway Node */}
              <AnimatePresence>
                {isSupervisorStep && (
                  <motion.div
                    className="mother-supervisor-node"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.4 }}
                  >
                    <div className="node-glow-ring" />
                    <div className="mother-content">
                      <IoShieldCheckmarkOutline className="mother-icon" />
                      <div className="mother-info">
                        <span className="m-label">
                          {simulateOutage ? 'IdP OFFLINE • FALLBACK ACTIVE' : 'API GATEWAY • AUTH ORCHESTRATOR'}
                        </span>
                        <span className="m-title">
                          {simulateOutage
                            ? 'Cached JWKS + Retryable 503s ➔ 0% User Logouts'
                            : 'Signed JWT Claims + PG Cache ➔ 2.4 ms p50'}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Step Pipeline Nodes */}
              <motion.div
                className="subagents-bare-pipeline"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
              >
                {authStepsData.map((stepItem, idx) => {
                  const isActive = currentStepIndex === idx;
                  const isDone = currentStepIndex > idx;

                  return (
                    <div
                      key={stepItem.id}
                      className={`agent-bare-node ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                      onClick={() => handleSelectStep(idx)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="icon-fill-box">
                        {isActive && (
                          <motion.div
                            className="icon-fill-layer"
                            initial={{ height: '0%' }}
                            animate={{ height: '100%' }}
                            transition={{ duration: 3.2, ease: 'linear' }}
                          />
                        )}
                        <div className="icon-symbol">
                          {isDone ? <IoCheckmarkCircle className="check-icon" /> : stepItem.icon}
                        </div>
                      </div>

                      <span className="agent-bare-name">{stepItem.name}</span>
                    </div>
                  );
                })}
              </motion.div>

              {/* Output Window */}
              <div className="workspace-output-container">
                <AnimatePresence mode="wait">
                  {currentStepIndex >= 0 && currentStepIndex <= 4 && (
                    <motion.div
                      key={currentStep.id}
                      className="bare-terminal-window"
                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -12, scale: 0.98 }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div className="terminal-header">
                        <div className="window-dots">
                          <span className="dot red" />
                          <span className="dot yellow" />
                          <span className="dot green" />
                        </div>
                        <span className="terminal-title">
                          {currentStep.name} ➔ {currentStep.graphic.title}
                        </span>
                        <span className="terminal-status-tag">
                          {simulateOutage
                            ? 'IdP OUTAGE ACTIVE • 0% LOGOUTS'
                            : (currentStepIndex === 4 ? 'PRODUCTION VERIFIED' : 'EXECUTING AUTH PIPELINE')}
                        </span>
                      </div>

                      <div className="terminal-content">
                        <p className="agent-action-desc">{currentStep.desc}</p>

                        {currentStep.graphic.type === 'code' && (
                          <div className="code-snippet-box">
                            <pre><code>{currentStep.graphic.code}</code></pre>
                          </div>
                        )}

                        {currentStep.graphic.type === 'reasoning' && (
                          <div className="matrix-results-box">
                            {currentStep.graphic.metrics.map((m, i) => (
                              <div key={i} className="matrix-item">
                                <span className="lbl">{m.label}:</span>
                                <span className="val">{m.val}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {currentStep.graphic.type === 'eval' && (
                          <div className="eval-results-box">
                            {currentStep.graphic.tests.map((t, i) => (
                              <div key={i} className="eval-row">
                                <IoCheckmarkCircle className="eval-icon" />
                                <span className="t-title">{t.name}</span>
                                <span className="t-status">{t.detail}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {currentStep.graphic.type === 'pr' && (
                          <div className="pr-dispatched-box">
                            <div className="pr-impact-highlight">{currentStep.graphic.impact}</div>
                            <div className="pr-badge-status">{currentStep.graphic.status}</div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="outro-stage"
              className="outro-impact-view"
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -20 }}
              transition={{ duration: 0.4 }}
            >
              <div className="outro-impact-card">
                <IoCheckmarkCircle className="success-badge-icon" />
                <span className="outro-eyebrow">AUTH-PLATFORM OVERHAUL VERIFIED IN PRODUCTION</span>
                <h3 className="outro-heading">93× Faster Session Validation &amp; 0% Outage Logouts</h3>
                <p className="outro-summary">
                  Moved user claims into signed JWTs, eliminated the per-member IdP fan-out via Kafka-synced PostgreSQL caching, and added retryable 503 outage resilience.
                </p>

                <div className="metrics-tri-grid">
                  <div className="metric-box">
                    <span className="metric-value">224ms ➔ 2.4ms</span>
                    <span className="metric-label">Session Check p50</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-value">19.1s ➔ 0.62s</span>
                    <span className="metric-label">User Details p95</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-value">100% ➔ 0%</span>
                    <span className="metric-label">Outage-Driven Logouts</span>
                  </div>
                </div>

                <div className="outro-action-row" style={{ gap: '0.85rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button className="replay-outro-btn" onClick={handleRestart}>
                    <FiRotateCcw />
                    <span>Replay Auth Animation</span>
                  </button>
                  <a
                    href="https://medium.com/@banerjeeaviroop01/how-we-slashed-auth-latency-by-99-224ms-2-4ms-and-saved-1m-api-calls-a-day-186e93d1e84f"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="replay-outro-btn"
                    style={{ textDecoration: 'none' }}
                  >
                    <span>Read Full Medium Deep-Dive</span>
                    <FiExternalLink />
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
