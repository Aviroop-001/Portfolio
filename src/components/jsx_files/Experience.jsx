import React, { useState } from 'react';
import "../styling_files/experience.scss";
import { timelineData } from "./Data";
import { Box } from "@chakra-ui/react";
import { FiCalendar, FiArrowRight, FiZap } from "react-icons/fi";

export default function Experience() {
  const [activeTab, setActiveTab] = useState(0);

  const handleOpenPlayground = (e, scenario = 'langgraph') => {
    e.preventDefault();
    window.history.pushState({}, '', `/playground?scenario=${scenario}`);
    window.dispatchEvent(new Event('popstate'));
  };

  const roleMetricsMap = {
    "Software Development Engineer II @ CommerceIQ": [
      "⚡ 2.4ms Session p50 (from 224ms)",
      "🛡️ 1M+ Auth Calls Eliminated/Day",
      "🚀 19.1s → 0.62s p95 Latency",
      "🔒 0% Outage-Driven Logouts"
    ],
    "Software Development Engineer I @ CommerceIQ": [
      "⚡ 15× Bug Triage Speedup",
      "🛡️ 11 Microservices Golden Path",
      "📢 1K+ Alerts/Day (75K+ SKUs)",
      "📊 24h → 5h Report Build Time"
    ],
    "Software Development Engineer Intern @ CommerceIQ": [
      "⚡ 24× Onboarding Speedup (<10 min)",
      "🧠 -35% RAG Hallucination Drop",
      "🎯 500+ Brand Campaigns"
    ],
    "Airbook": [
      "⚡ 67% Faster ETL Processing",
      "🤖 CodeLlama NLQ-to-SQL (74.6% Acc)",
      "📈 7× Query Usage Growth"
    ],
    "Listed": [
      "👥 11M User Recommendation Engine",
      "🎙️ Whisper Speech-to-Text Ads",
      "🔗 BERT Semantic Link Engine"
    ],
    "Fi Ellements": [
      "⚡ Responsive UI Modules",
      "🎨 Fintech State Workflows"
    ]
  };

  return (
    <Box className="experience-container modern-ux">
      <Box className="experience-layout">
        <div className="tabs-column">
          {timelineData.map((item, idx) => (
            <button 
              key={idx}
              className={`tab-btn ${activeTab === idx ? 'active' : ''}`}
              onClick={() => setActiveTab(idx)}
            >
              <span className="tab-title">{item.position}</span>
              <span className="tab-company">{item.org}</span>
            </button>
          ))}
        </div>
        
        <div className="content-column">
          {timelineData[activeTab] && (
            <div className="experience-details">
              <h3 className="role-title">
                {timelineData[activeTab].position}{" "}
                <span className="company-name">@ {timelineData[activeTab].org}</span>
              </h3>

              <div className="date-badge">
                <FiCalendar /> {timelineData[activeTab].date}
              </div>

              {/* Role Highlight Metrics Banner */}
              {(roleMetricsMap[`${timelineData[activeTab].position} @ ${timelineData[activeTab].org}`] || roleMetricsMap[timelineData[activeTab].org]) && (
                <div className="role-highlight-banner">
                  {(roleMetricsMap[`${timelineData[activeTab].position} @ ${timelineData[activeTab].org}`] || roleMetricsMap[timelineData[activeTab].org]).map((m, i) => (
                    <span key={i} className="highlight-pill">{m}</span>
                  ))}
                </div>
              )}

              <ul className="impact-list">
                {timelineData[activeTab].bullets && timelineData[activeTab].bullets.map((desc, i) => (
                  <li key={i}>
                    <FiArrowRight className="bullet-icon"/> 
                    <div className="bullet-content-wrap">
                      <span>{desc}</span>
                      {desc.includes('auth-platform') && (
                        <div className="inline-playground-wrapper">
                          <button 
                            className="inline-playground-link-btn"
                            onClick={(e) => handleOpenPlayground(e, 'auth')}
                          >
                            <FiZap className="btn-zap-icon" />
                            <span>⚡ Open Interactive Auth Performance &amp; Outage Simulator ↗</span>
                          </button>
                        </div>
                      )}
                      {desc.includes('LangGraph') && (
                        <div className="inline-playground-wrapper">
                          <button 
                            className="inline-playground-link-btn"
                            onClick={(e) => handleOpenPlayground(e, 'langgraph')}
                          >
                            <FiZap className="btn-zap-icon" />
                            <span>⚡ Open Interactive LangGraph Multi-Agent Playground ↗</span>
                          </button>
                        </div>
                      )}
                      {desc.includes('DuckDB') && (
                        <div className="inline-playground-wrapper">
                          <button 
                            className="inline-playground-link-btn"
                            onClick={(e) => handleOpenPlayground(e, 'duckdb')}
                          >
                            <FiZap className="btn-zap-icon" />
                            <span>⚡ Open Interactive DuckDB Vectorized ETL Playground ↗</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              {timelineData[activeTab].skills && (
                <div className="tech-tags">
                  {timelineData[activeTab].skills.split(', ').map((tech, i) => (
                    <span key={i} className="tech-tag">{tech}</span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Box>
    </Box>
  );
}
