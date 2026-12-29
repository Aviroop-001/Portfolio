import React, { useState, useEffect, useRef } from 'react';
import '../styling_files/authVisualizer.scss';
import { FiPlay, FiPause, FiChevronLeft, FiChevronRight, FiExternalLink } from 'react-icons/fi';

const STAGES = [
  {
    id: 'legacy',
    timeLabel: 'Before Overhaul',
    counter: '1/4',
    headline: 'Synchronous Opaque RPC',
    alertText: 'p50: 224 ms',
    alertLevel: 'warn',
    serviceLabel: 'legacy auth-service',
    spawnRateMs: 360,
    slotHoldMs: 1700,
    maxSlotsUsed: 5,
    queueDepth: 2,
    useIdpForSession: true,
    useIdpForMembers: true,
    idpStatus: 'BUSY (1M+ calls/day)',
    idpColor: '#f59e0b',
    pgStatus: 'user_ids only (no profile cache)',
    pgHighlightRows: [2, 6],
    breakdownTitle: 'Node.js Event Cycle Time — Session Check (224 ms p50)',
    breakdownTotal: '224.0 ms total (99.8% blocked on I/O)',
    breakdownGood: false,
    segments: [
      { label: 'JWT/Header Parse: 0.4 ms', pct: 2, color: '#818cf8' },
      { label: 'Blocked waiting on Remote IdP /introspect: 223.4 ms', pct: 97, color: '#f59e0b' },
      { label: 'Route Handler: 0.2 ms', pct: 1, color: '#34d399' }
    ],
    caption:
      'Every incoming API request carries an opaque token. Node parses the header in 0.4 ms, then stalls for 224 ms waiting on a synchronous HTTPS round-trip to the external Identity Provider.'
  },
  {
    id: 'fanout',
    timeLabel: 'Peak Tenant Login',
    counter: '2/4',
    headline: 'N+1 Member Fan-Out & 429 Storm',
    alertText: '73K 429s • 19.1s p95',
    alertLevel: 'crit',
    serviceLabel: 'auth-service (congested)',
    spawnRateMs: 180,
    slotHoldMs: 2600,
    maxSlotsUsed: 10,
    queueDepth: 9,
    useIdpForSession: true,
    useIdpForMembers: true,
    idpStatus: 'RATE LIMITED (HTTP 429)',
    idpColor: '#ef4444',
    pgStatus: 'Returns 150 IDs ➔ 150 IdP HTTP calls',
    pgHighlightRows: [1, 2, 3, 4, 5, 6, 7],
    breakdownTitle: 'Node.js Event Cycle Time — Workspace User Details (19,100 ms p95)',
    breakdownTotal: '19.1 s total (150 sequential IdP hops)',
    breakdownGood: false,
    segments: [
      { label: 'PG Lookup (150 IDs): 12 ms', pct: 2, color: '#818cf8' },
      { label: '150× Sequential IdP Fan-Out + 429 Backoff: 19,080 ms', pct: 97, color: '#ef4444' },
      { label: 'JSON Serialize: 8 ms', pct: 1, color: '#34d399' }
    ],
    caption:
      'When a workspace loads 150 members, auth-service fires 150 sequential IdP HTTP requests. All 10 worker slots saturate, incoming requests back up in the WAITING queue, and p95 spikes to 19.1 s with 73K rate-limit errors.'
  },
  {
    id: 'outage',
    timeLabel: 'IdP Degradation',
    counter: '3/4',
    headline: 'Upstream Blip Drops 100% of Sessions',
    alertText: '100% LOGOUTS',
    alertLevel: 'crit',
    serviceLabel: 'auth-service (failing)',
    spawnRateMs: 240,
    slotHoldMs: 2200,
    maxSlotsUsed: 10,
    queueDepth: 11,
    useIdpForSession: true,
    useIdpForMembers: true,
    idpStatus: 'OFFLINE (HTTP 500)',
    idpColor: '#ef4444',
    pgStatus: 'Stalled behind failing IdP check',
    pgHighlightRows: [3, 5],
    breakdownTitle: 'Node.js Event Cycle Time — Upstream IdP Outage',
    breakdownTotal: '500 Error ➔ Client wipes session',
    breakdownGood: false,
    segments: [
      { label: 'Waiting on Dead IdP Socket: 99%', pct: 99, color: '#ef4444' },
      { label: 'Unhandled 500 ➔ /login: 1%', pct: 1, color: '#f59e0b' }
    ],
    caption:
      'Because the legacy system cannot distinguish an invalid token from a transient IdP outage, unhandled 500s trigger frontend token-clearing interceptors—logging out 100% of active users.'
  },
  {
    id: 'overhaul',
    timeLabel: 'After Overhaul',
    counter: '4/4',
    headline: 'Signed JWT + PG Cache + 503 Resilience',
    alertText: '2.4 ms p50 • 0% Logouts',
    alertLevel: 'ok',
    serviceLabel: 'SDE II auth-platform',
    spawnRateMs: 240,
    slotHoldMs: 220,
    maxSlotsUsed: 2,
    queueDepth: 0,
    useIdpForSession: false,
    useIdpForMembers: false,
    idpStatus: 'IDLE (Async Webhooks Only)',
    idpColor: '#10b981',
    pgStatus: 'workspace_member_cache (0.62s p95)',
    pgHighlightRows: [4],
    breakdownTitle: 'Node.js Event Cycle Time — Signed JWT Verify (2.4 ms p50)',
    breakdownTotal: '2.4 ms total (93× faster • 0 ms IdP wait)',
    breakdownGood: true,
    segments: [
      { label: 'In-Memory RS256 JWKS Verify: 2.1 ms (CPU)', pct: 86, color: '#10b981' },
      { label: 'Hydrate req.user Claims: 0.3 ms', pct: 14, color: '#38bdf8' }
    ],
    caption:
      'User claims live inside signed JWTs verified in-memory via cached JWKS (2.4 ms p50, 1M+ IdP calls eliminated/day). Member details resolve in 1 indexed Postgres scan (0.62 s p95), and retryable 503s keep outage logouts at 0%.'
  }
];

const SLOT_Y_START = 68;
const SLOT_STEP = 27;

export default function AuthOverhaulVisualizer() {
  const [stageIdx, setStageIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [particles, setParticles] = useState([]);
  const [activeSlots, setActiveSlots] = useState([]);
  const nextId = useRef(1);

  const stage = STAGES[stageIdx];

  // Auto-advance stages when playing
  useEffect(() => {
    if (!isPlaying) return;
    const t = setTimeout(() => {
      setStageIdx((prev) => (prev + 1) % STAGES.length);
    }, 6000);
    return () => clearTimeout(t);
  }, [stageIdx, isPlaying]);

  // Continuous incoming traffic animation loop (30fps)
  useEffect(() => {
    let lastSpawn = 0;
    let rafId;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(50, now - lastTime);
      lastTime = now;

      // Spawn incoming client dots
      if (now - lastSpawn > stage.spawnRateMs) {
        lastSpawn = now;
        const isSession = Math.random() < 0.6;
        const id = nextId.current++;
        setParticles((prev) => [
          ...prev.slice(-26),
          {
            id,
            kind: isSession ? 'session' : 'members',
            x: 20,
            y: isSession ? 115 + (Math.random() * 24 - 12) : 230 + (Math.random() * 24 - 12),
            phase: 'incoming', // incoming -> slot -> done
            slotIdx: Math.floor(Math.random() * stage.maxSlotsUsed),
            bornAt: now
          }
        ]);
      }

      // Advance particles
      setParticles((prev) =>
        prev
          .map((p) => {
            if (p.phase === 'incoming') {
              const speed = stage.id === 'overhaul' ? 0.34 : 0.24;
              const nx = p.x + speed * dt;
              if (nx >= 310) {
                return { ...p, x: 310, phase: 'in_slot', slotEnteredAt: now };
              }
              return { ...p, x: nx };
            }
            if (p.phase === 'in_slot') {
              if (now - p.slotEnteredAt >= stage.slotHoldMs) {
                return { ...p, phase: 'done' };
              }
              return p;
            }
            return p;
          })
          .filter((p) => p.phase !== 'done')
      );

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [stage]);

  // Derive occupied slots from active particles
  useEffect(() => {
    const slotMap = new Array(10).fill(null);
    particles.forEach((p) => {
      if (p.phase === 'in_slot') {
        slotMap[p.slotIdx] = p.kind;
      }
    });
    setActiveSlots(slotMap);
  }, [particles]);

  const waitingDots = particles.filter((p) => p.phase === 'incoming' && p.x > 215).slice(0, stage.queueDepth);

  return (
    <div className="auth-sim-container">
      <div className="auth-sim-card">
        {/* Top Scrubber Bar */}
        <div className="sim-topbar">
          <div className="topbar-left">
            <span className="stage-time">{stage.timeLabel}</span>
            <span className="stage-counter">{stage.counter}</span>
            <span className="stage-headline">{stage.headline}</span>
          </div>

          <div className="topbar-right">
            <span className={`alert-pill ${stage.alertLevel}`}>{stage.alertText}</span>
            <div className="scrubber-controls">
              <button
                className="scrub-btn"
                onClick={() => {
                  setIsPlaying(false);
                  setStageIdx((prev) => Math.max(0, prev - 1));
                }}
                disabled={stageIdx === 0}
                title="Previous stage"
              >
                <FiChevronLeft />
              </button>
              <button
                className="scrub-btn"
                onClick={() => setIsPlaying((p) => !p)}
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <FiPause /> : <FiPlay />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                className="scrub-btn"
                onClick={() => {
                  setIsPlaying(false);
                  setStageIdx((prev) => Math.min(STAGES.length - 1, prev + 1));
                }}
                disabled={stageIdx === STAGES.length - 1}
                title="Next stage"
              >
                <FiChevronRight />
              </button>
            </div>
          </div>
        </div>

        {/* 4 Stage Tabs */}
        <div className="stage-tabs-strip">
          {STAGES.map((s, idx) => {
            const isActive = idx === stageIdx;
            const activeClass = isActive ? (s.alertLevel === 'crit' ? 'active-crit' : 'active') : '';
            return (
              <button
                key={s.id}
                className={`stage-tab ${activeClass}`}
                onClick={() => {
                  setIsPlaying(false);
                  setStageIdx(idx);
                }}
              >
                <span>{s.counter} {s.timeLabel}</span>
                <span>{s.alertText.split('•')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* 3-Column Live Traffic + Node Event Loop + Downstream Stage */}
        <div className="sim-stage-viewport">
          <svg viewBox="0 0 920 355" className="sim-svg-canvas" aria-label="Live Auth Traffic and Event Loop Simulator">
            {/* Column Headers */}
            <text x="20" y="22" fill="#94a3b8" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="700">
              CLIENTS
            </text>
            <text x="235" y="22" fill="#94a3b8" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="700">
              NODE EVENT LOOP
            </text>
            <text x="495" y="22" fill="#cbd5e1" fontSize="11" fontFamily="JetBrains Mono, monospace" textAnchor="end">
              {stage.serviceLabel}
            </text>
            <text x="585" y="22" fill="#94a3b8" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="700">
              DOWNSTREAM DEPENDENCIES
            </text>

            {/* Left Client Labels */}
            <text x="20" y="92" fill="#818cf8" fontSize="13" fontWeight="700">
              Session Checks
            </text>
            <text x="20" y="109" fill="#64748b" fontSize="10" fontFamily="JetBrains Mono, monospace">
              {stage.useIdpForSession ? 'Opaque token' : 'Signed JWT'}
            </text>

            <text x="20" y="207" fill="#34d399" fontSize="13" fontWeight="700">
              User-Details API
            </text>
            <text x="20" y="224" fill="#64748b" fontSize="10" fontFamily="JetBrains Mono, monospace">
              {stage.useIdpForMembers ? '150 members' : 'Cached roster'}
            </text>

            {/* Middle Service Box */}
            <rect
              x="220"
              y="34"
              width="290"
              height="308"
              rx="12"
              fill="rgba(15, 23, 42, 0.72)"
              stroke="rgba(148, 163, 184, 0.22)"
              strokeWidth="1.2"
            />
            <text x="242" y="55" fill="#64748b" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="700">
              WAITING ({stage.queueDepth})
            </text>
            <text x="335" y="55" fill="#64748b" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="700">
              WORKER SLOTS (10)
            </text>

            {/* Waiting queue visual dots */}
            {waitingDots.map((d, i) => (
              <circle
                key={`wait-${d.id}`}
                cx={248 + (i % 3) * 16}
                cy={82 + Math.floor(i / 3) * 20}
                r="5"
                fill={d.kind === 'session' ? '#818cf8' : '#34d399'}
                opacity="0.85"
              />
            ))}

            {/* 10 Worker Slots + Downstream Bezier Lines */}
            {Array.from({ length: 10 }).map((_, idx) => {
              const y = SLOT_Y_START + idx * SLOT_STEP;
              const occupant = activeSlots[idx];
              const isSession = occupant === 'session';
              const strokeCol = isSession ? '#818cf8' : occupant ? '#34d399' : 'rgba(148, 163, 184, 0.22)';
              const slotCenterY = y + 10;

              // Target Y on right column: IdP top box (y=90) vs PG bottom box (y=260)
              const goesToIdp = occupant && (isSession ? stage.useIdpForSession : stage.useIdpForMembers);
              const goesToPg = occupant && !isSession && !stage.useIdpForMembers;

              return (
                <g key={idx}>
                  <rect
                    x="335"
                    y={y}
                    width="88"
                    height="20"
                    rx="6"
                    fill={occupant ? (isSession ? 'rgba(129, 140, 248, 0.16)' : 'rgba(52, 211, 153, 0.16)') : 'rgba(255,255,255,0.02)'}
                    stroke={strokeCol}
                    strokeWidth={occupant ? '1.6' : '1'}
                  />
                  {occupant && (
                    <circle
                      cx="350"
                      cy={slotCenterY}
                      r="5.5"
                      fill={isSession ? '#818cf8' : '#34d399'}
                    />
                  )}
                  {occupant && (
                    <text x="364" y={slotCenterY + 3.5} fill="#e2e8f0" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                      {stage.id === 'overhaul' ? (isSession ? '2.4ms' : '0.62s') : (isSession ? '224ms' : '19.1s')}
                    </text>
                  )}

                  {/* Bezier connection to External IdP */}
                  {goesToIdp && (
                    <path
                      d={`M 423 ${slotCenterY} C 500 ${slotCenterY}, 515 95, 585 95`}
                      fill="none"
                      stroke={stage.alertLevel === 'crit' ? '#ef4444' : strokeCol}
                      strokeWidth="1.6"
                      opacity="0.75"
                    />
                  )}

                  {/* Bezier connection to Postgres Cache */}
                  {goesToPg && (
                    <path
                      d={`M 423 ${slotCenterY} C 500 ${slotCenterY}, 515 262, 585 262`}
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="1.7"
                      opacity="0.85"
                    />
                  )}
                </g>
              );
            })}

            {/* Flying Incoming Client Particles */}
            {particles
              .filter((p) => p.phase === 'incoming')
              .map((p) => (
                <circle
                  key={p.id}
                  cx={p.x}
                  cy={p.y}
                  r="5.5"
                  fill={p.kind === 'session' ? '#818cf8' : '#34d399'}
                />
              ))}

            {/* Right Top Box: External IdP */}
            <rect
              x="585"
              y="34"
              width="315"
              height="112"
              rx="12"
              fill="rgba(15, 23, 42, 0.8)"
              stroke={stage.idpColor}
              strokeOpacity="0.45"
              strokeWidth="1.4"
            />
            <text x="603" y="57" fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="700">
              EXTERNAL IDENTITY PROVIDER (IdP)
            </text>
            <text x="603" y="83" fill={stage.idpColor} fontSize="13.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">
              {stage.idpStatus}
            </text>
            <text x="603" y="106" fill="#94a3b8" fontSize="11">
              {stage.useIdpForSession
                ? 'Serving sync /introspect + 150-call fan-out'
                : 'Bypassed on hot path • 1M+ calls/day saved'}
            </text>
            <text x="603" y="128" fill="#64748b" fontSize="10" fontFamily="JetBrains Mono, monospace">
              {stage.id === 'overhaul' ? 'Rate-limit 429s: 0  |  Outage logouts: 0%' : 'Auth bottleneck on every request'}
            </text>

            {/* Right Bottom Box: PostgreSQL Table */}
            <rect
              x="585"
              y="164"
              width="315"
              height="178"
              rx="12"
              fill="rgba(15, 23, 42, 0.8)"
              stroke="rgba(148, 163, 184, 0.25)"
              strokeWidth="1.2"
            />
            <text x="603" y="186" fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="700">
              POSTGRESQL • {stage.pgStatus}
            </text>

            {/* Database table rows grid (matching reference style) */}
            {Array.from({ length: 7 }).map((_, rowIdx) => {
              const rowY = 198 + rowIdx * 18;
              const isLit = stage.pgHighlightRows.includes(rowIdx);
              return (
                <g key={rowIdx}>
                  <rect
                    x="603"
                    y={rowY}
                    width="279"
                    height="14"
                    rx="3"
                    fill={
                      isLit
                        ? stage.id === 'overhaul'
                          ? 'rgba(16, 185, 129, 0.22)'
                          : 'rgba(129, 140, 248, 0.16)'
                        : 'rgba(255, 255, 255, 0.03)'
                    }
                  />
                  {[0, 1, 2, 3].map((colIdx) => (
                    <rect
                      key={colIdx}
                      x={611 + colIdx * 66}
                      y={rowY + 4}
                      width={colIdx === 0 ? 38 : 48}
                      height="5"
                      rx="2"
                      fill={isLit ? '#94a3b8' : '#334155'}
                    />
                  ))}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Node Event Loop Time Breakdown */}
        <div className="event-loop-breakdown">
          <div className="breakdown-header">
            <span className="b-title">{stage.breakdownTitle}</span>
            <span className={`b-total ${stage.breakdownGood ? 'good' : 'bad'}`}>{stage.breakdownTotal}</span>
          </div>
          <div className="stacked-bar">
            {stage.segments.map((seg, i) => (
              <div
                key={i}
                className="bar-seg"
                style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
                title={seg.label}
              />
            ))}
          </div>
          <div className="legend-row">
            {stage.segments.map((seg, i) => (
              <span key={i} className="legend-item">
                <span className="swatch" style={{ backgroundColor: seg.color }} />
                <span>{seg.label}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Bottom Narrative Caption */}
        <div className="sim-caption-footer">
          <p className="caption-text">{stage.caption}</p>
          <a
            href="https://medium.com/@banerjeeaviroop01/how-we-slashed-auth-latency-by-99-224ms-2-4ms-and-saved-1m-api-calls-a-day-186e93d1e84f"
            target="_blank"
            rel="noopener noreferrer"
            className="medium-cta"
          >
            <span>Read Full Deep-Dive</span>
            <FiExternalLink />
          </a>
        </div>
      </div>
    </div>
  );
}
