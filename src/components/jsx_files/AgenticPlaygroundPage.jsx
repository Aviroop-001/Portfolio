import React, { useState, useEffect, Suspense, lazy } from 'react';
import { FiArrowLeft, FiGithub, FiDatabase, FiCpu, FiShield } from 'react-icons/fi';
import { trackCustomEvent } from '../../utils/posthog';
import '../styling_files/agenticPlayground.scss';

const AuthOverhaulVisualizer = lazy(() => import('./AuthOverhaulVisualizer'));
const AgenticSystemVisualizer = lazy(() => import('./AgenticSystemVisualizer'));
const DuckDBETLVisualizer = lazy(() => import('./DuckDBETLVisualizer'));

export default function AgenticPlaygroundPage({ onBack }) {
  const [activeScenario, setActiveScenario] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get('scenario');
    if (s === 'duckdb' || s === 'langgraph' || s === 'auth') return s;
    return 'auth';
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    trackCustomEvent('playground_viewed', { scenario: activeScenario });
  }, [activeScenario]);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      window.location.href = '/#experience';
    }
  };

  const handleSwitchScenario = (scenario) => {
    setActiveScenario(scenario);
    const newUrl = `/playground?scenario=${scenario}`;
    window.history.pushState({}, '', newUrl);
  };

  return (
    <div className="playground-page-container">
      {/* Top Sticky Navbar */}
      <nav className="playground-navbar">
        <button className="back-btn" onClick={handleBack}>
          <FiArrowLeft className="arrow-icon" />
          <span>Back to Portfolio</span>
        </button>

        {/* Scenario Switcher Pills */}
        <div className="scenario-switcher-pills">
          <button 
            className={`scenario-pill-btn ${activeScenario === 'auth' ? 'active' : ''}`}
            onClick={() => handleSwitchScenario('auth')}
          >
            <FiShield className="pill-icon" />
            <span>CommerceIQ • Auth Overhaul (2.4ms JWT)</span>
          </button>
          <button 
            className={`scenario-pill-btn ${activeScenario === 'langgraph' ? 'active' : ''}`}
            onClick={() => handleSwitchScenario('langgraph')}
          >
            <FiCpu className="pill-icon" />
            <span>CommerceIQ • LangGraph Multi-Agent</span>
          </button>
          <button 
            className={`scenario-pill-btn ${activeScenario === 'duckdb' ? 'active' : ''}`}
            onClick={() => handleSwitchScenario('duckdb')}
          >
            <FiDatabase className="pill-icon" />
            <span>Airbook • DuckDB Vectorized ETL</span>
          </button>
        </div>

        <a 
          href="https://github.com/Aviroop-001" 
          target="_blank" 
          rel="noopener noreferrer"
          className="github-link"
        >
          <FiGithub className="gh-icon" />
          <span>GitHub</span>
        </a>
      </nav>

      {/* Visualizer Body */}
      <div className="playground-body">
        <Suspense fallback={null}>
          {activeScenario === 'auth' && <AuthOverhaulVisualizer />}
          {activeScenario === 'langgraph' && <AgenticSystemVisualizer />}
          {activeScenario === 'duckdb' && <DuckDBETLVisualizer />}
        </Suspense>
      </div>
    </div>
  );
}
