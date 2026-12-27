import React, { useState } from 'react';
import '../styling_files/authVisualizer.scss';
import {
  FiShield,
  FiZap,
  FiAlertTriangle,
  FiCheckCircle,
  FiXCircle,
  FiExternalLink,
  FiServer,
  FiKey,
  FiDatabase,
  FiUsers
} from 'react-icons/fi';

export default function AuthOverhaulVisualizer() {
  const [mode, setMode] = useState('jwt'); // 'legacy' | 'jwt'
  const [idpOutage, setIdpOutage] = useState(false);

  const isJwt = mode === 'jwt';

  const metrics = [
    {
      label: 'Session Check (p50)',
      value: isJwt ? (idpOutage ? '2.4 ms' : '2.4 ms') : (idpOutage ? 'Timeout (30s)' : '224 ms'),
      delta: isJwt ? '93× faster (in-memory JWKS)' : 'Sync remote IdP introspect',
      status: isJwt ? 'good' : 'bad'
    },
    {
      label: 'User Details (p95)',
      value: isJwt ? '0.62 s' : (idpOutage ? 'Failed (500)' : '19.1 s'),
      delta: isJwt ? '97% drop via Postgres cache' : '150-call N+1 IdP fan-out',
      status: isJwt ? 'good' : 'bad'
    },
    {
      label: 'IdP API Calls / Day',
      value: isJwt ? '~8,000' : '1,000,000+',
      delta: isJwt ? '1M+ calls/day eliminated' : 'Every request hits IdP',
      status: isJwt ? 'good' : 'bad'
    },
    {
      label: 'Rate Limits (429 / 3h)',
      value: isJwt ? '0' : '73,000',
      delta: isJwt ? 'Zero IdP throttling' : 'Burst storms on tenant login',
      status: isJwt ? 'good' : 'bad'
    },
    {
      label: 'Outage Logouts',
      value: idpOutage ? (isJwt ? '0%' : '100%') : (isJwt ? '0%' : 'Risk: 100%'),
      delta: idpOutage
        ? (isJwt ? 'Retryable 503s + cached JWKS' : 'Unhandled 500s drop sessions')
        : (isJwt ? 'Resilient under IdP failure' : 'Click "Simulate IdP Outage"'),
      status: isJwt ? 'good' : (idpOutage ? 'bad' : 'warn')
    }
  ];

  const flowNodes = isJwt
    ? [
        {
          step: 'STEP 01 • CLIENT',
          title: 'Signed JWT Bearer',
          icon: <FiUsers />,
          desc: 'Client sends signed JWT carrying sub, org_id, roles, and permissions. On 503, Axios interceptor retries with jittered backoff without clearing tokens.',
          latency: idpOutage ? 'Session Preserved (Retryable 503)' : '0ms Overhead',
          state: idpOutage ? 'warn' : 'good'
        },
        {
          step: 'STEP 02 • GATEWAY',
          title: 'Local JWKS Verify',
          icon: <FiKey />,
          desc: 'Verifies RS256 signature locally in CPU memory using 24h cached JWKS public keys—zero external network hops.',
          latency: '2.4 ms p50 (CPU only)',
          state: 'good'
        },
        {
          step: 'STEP 03 • READ PATH',
          title: 'Denormalized PG Cache',
          icon: <FiDatabase />,
          desc: 'Workspace roster & user details resolve in a single indexed PostgreSQL query synced asynchronously via Kafka.',
          latency: '0.62 s p95 (Single query)',
          state: 'good'
        },
        {
          step: 'STEP 04 • EXTERNAL IdP',
          title: idpOutage ? 'IdP Offline (Bypassed)' : 'Async Webhooks Only',
          icon: <FiServer />,
          desc: idpOutage
            ? 'External IdP is down, but active users keep working seamlessly via cached public keys and graceful 503 refresh retries.'
            : 'Only called on initial login or background profile webhook updates—1M+ daily calls eliminated.',
          latency: idpOutage ? '0% User Logouts' : '30–88% Faster Core APIs',
          state: idpOutage ? 'warn' : 'good'
        }
      ]
    : [
        {
          step: 'STEP 01 • CLIENT',
          title: 'Opaque Token Request',
          icon: <FiUsers />,
          desc: 'Client sends opaque bearer token. Any non-200 error from auth-service triggers immediate token wipe and redirect to /login.',
          latency: idpOutage ? '100% Active Users Logged Out' : 'Waiting on Gateway...',
          state: 'bad'
        },
        {
          step: 'STEP 02 • GATEWAY',
          title: 'Sync RPC Introspect',
          icon: <FiKey />,
          desc: 'Every single microservice call blocks while auth-service makes a cross-DC HTTPS request to /oauth/v2/introspect.',
          latency: idpOutage ? '500 Internal Server Error' : '224 ms p50 Tax / Request',
          state: 'bad'
        },
        {
          step: 'STEP 03 • READ PATH',
          title: 'O(N) Member Fan-Out',
          icon: <FiDatabase />,
          desc: 'Fetches 150 user IDs from Postgres, then fires 150 sequential HTTP calls to the IdP API to hydrate member profiles.',
          latency: idpOutage ? 'Cascading Timeouts' : '19.1 s p95 Latency',
          state: 'bad'
        },
        {
          step: 'STEP 04 • EXTERNAL IdP',
          title: idpOutage ? 'IdP Outage (Total Drop)' : 'Rate-Limit Bottleneck',
          icon: <FiServer />,
          desc: idpOutage
            ? 'Brief IdP hiccup stalls every endpoint across all 11 microservices and invalidates all active sessions.'
            : 'Traffic spikes trigger 73,000 HTTP 429 rate-limit errors in a 3-hour window.',
          latency: idpOutage ? '100% Outage Impact' : '73K 429 Errors / 3h',
          state: 'bad'
        }
      ];

  return (
    <div className="auth-visualizer-wrapper">
      <div className="auth-header">
        <div className="auth-badge">
          <FiShield /> CommerceIQ • SDE II Production Overhaul
        </div>
        <h2 className="auth-title">Auth-Platform Latency & Outage Simulator</h2>
        <p className="auth-subtitle">
          Compare the legacy opaque-token fan-out against the redesigned signed-JWT architecture. Toggle an external IdP outage to see how retryable 503s and local JWKS verification protect active sessions.
        </p>
      </div>

      {/* Controls Bar */}
      <div className="auth-controls-bar">
        <div className="mode-switcher">
          <button
            className={`mode-btn ${!isJwt ? 'active-legacy' : ''}`}
            onClick={() => setMode('legacy')}
          >
            <FiXCircle />
            <span>Before: Legacy Opaque RPC</span>
          </button>
          <button
            className={`mode-btn ${isJwt ? 'active-jwt' : ''}`}
            onClick={() => setMode('jwt')}
          >
            <FiCheckCircle />
            <span>After: Signed JWT + PG Cache</span>
          </button>
        </div>

        <button
          className={`outage-btn ${idpOutage ? 'outage-active' : ''}`}
          onClick={() => setIdpOutage(prev => !prev)}
        >
          <FiAlertTriangle />
          <span>{idpOutage ? 'IdP Outage Active (Click to Restore)' : 'Simulate External IdP Outage'}</span>
        </button>
      </div>

      {/* Live Metrics Grid */}
      <div className="auth-metrics-grid">
        {metrics.map((m, idx) => (
          <div key={idx} className={`auth-metric-card status-${m.status}`}>
            <span className="metric-label">{m.label}</span>
            <span className={`metric-value ${m.status}`}>{m.value}</span>
            <span className="metric-delta">{m.delta}</span>
          </div>
        ))}
      </div>

      {/* Request Flow Panel */}
      <div className="auth-flow-panel">
        <div className="flow-panel-header">
          <h3>
            <FiZap style={{ color: '#10b981', marginRight: '6px', verticalAlign: 'middle' }} />
            Request Execution Path ({isJwt ? 'Stateless Signed JWT + Async Cache' : 'Synchronous IdP Introspection + Fan-Out'})
          </h3>
          <span className={`status-chip ${idpOutage ? (isJwt ? 'degraded' : 'down') : (isJwt ? 'ok' : 'down')}`}>
            {idpOutage
              ? (isJwt ? 'IdP DOWN • 0% LOGOUTS (RESILIENT)' : 'IdP DOWN • 100% SESSION FAILURE')
              : (isJwt ? 'HEALTHY • 2.4ms p50' : 'BOTTLENECKED • 19.1s p95')}
          </span>
        </div>

        <div className="flow-steps-row">
          {flowNodes.map((node, i) => (
            <div key={i} className={`flow-node node-${node.state}`}>
              <span className="node-step">{node.step}</span>
              <div className="node-title">
                {node.icon}
                <span>{node.title}</span>
              </div>
              <p className="node-desc">{node.desc}</p>
              <div className="node-latency" style={{ color: node.state === 'good' ? '#10b981' : node.state === 'warn' ? '#fbbf24' : '#f87171' }}>
                {node.latency}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Link to Medium Deep-Dive */}
      <div className="auth-footer-cta">
        <div className="footer-note">
          Want the full production code (JWKS middleware, Axios 503 interceptor &amp; benchmarks)?
        </div>
        <a
          href="https://medium.com/@banerjeeaviroop01/how-we-slashed-auth-latency-by-99-224ms-2-4ms-and-saved-1m-api-calls-a-day-186e93d1e84f"
          target="_blank"
          rel="noopener noreferrer"
          className="article-link-btn"
        >
          <span>Read Full Breakdown on Medium</span>
          <FiExternalLink />
        </a>
      </div>
    </div>
  );
}
