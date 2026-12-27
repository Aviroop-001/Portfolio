import React, { useState } from "react";
import "../styling_files/intro.scss";
import { 
  IoDocumentTextOutline,
  IoCalendarOutline,
  IoCopyOutline,
  IoCheckmarkOutline
} from 'react-icons/io5';
import { FiArrowUpRight } from 'react-icons/fi';
import { Box, Text } from "@chakra-ui/react";
import { trackCustomEvent } from "../../utils/posthog";

const RECRUITER_TLDR = `Aviroop Banerjee — Software Development Engineer II (Backend & Applied AI)
• 3+ yrs experience building distributed backends, auth platforms & multi-agent LLM systems
• Auth Overhaul (CommerceIQ SDE II): Cut session-check p50 224ms → 2.4ms (93×), eliminated 1M+ IdP calls/day, 19.1s → 0.62s p95, 0% outage logouts
• LangGraph Bug Triage (SDE I): Cut triage-to-PR 5h → 20m (15×), 80%+ of 23+ PRs merged
• Golden Path Node.js Foundation: Adopted by 11 microservices, cut setup 2d → 3h
• Resume: https://aviroopbanerjee.vercel.app/resume.pdf
• Book 15-min Chat: https://calendly.com/aviroopbanerjee/poc-meeting
• GitHub: https://github.com/Aviroop-001`;

export default function Intro({ onPreviewResume }) {
    const [copiedTldr, setCopiedTldr] = useState(false);

    const handleCopyTldr = async () => {
      try {
        await navigator.clipboard.writeText(RECRUITER_TLDR);
        setCopiedTldr(true);
        trackCustomEvent('copy_tldr_clicked', { location: 'hero' });
        setTimeout(() => setCopiedTldr(false), 2500);
      } catch (err) {
        // Fallback ignored cleanly
      }
    };

    return (
      <Box className="intro-hero-container">
        {/* Ambient Background Elements */}
        <div className="hero-ambient-glow"></div>
        <div className="hero-grid-overlay"></div>

        {/* Hero Title & Bio */}
        <Box className="hero-content">
          <h1 className="name-text">
            Aviroop Banerjee
          </h1>

          <Box className="subtitle-wrapper">
            {/* <DesktopCatPet /> Disabled for now per request */}
            <Text className="subtitle-text">
              Software Development Engineer II with <strong>3+ years of experience</strong> building AI agents, LLM systems, distributed backend infrastructure, and platform-level software.
            </Text>
          </Box>

          {/* CTA Action Buttons */}
          <Box className="cta-buttons">
            <a
              href="/resume.pdf"
              className="glass-button primary-cta"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackCustomEvent('resume_clicked', { location: 'hero' })}
            >
              <IoDocumentTextOutline className="button-icon" />
              <span>View Résumé</span>
              <FiArrowUpRight className="arrow-icon" />
            </a>

            <a
              href="https://calendly.com/aviroopbanerjee/poc-meeting"
              className="glass-button secondary-cta"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackCustomEvent('book_chat_clicked', { location: 'hero' })}
            >
              <IoCalendarOutline className="button-icon" />
              <span>Book 15-min Chat</span>
              <FiArrowUpRight className="arrow-icon" />
            </a>
          </Box>

          {/* Subtle Tertiary Share Action */}
          <button
            type="button"
            className={`tldr-copy-link ${copiedTldr ? 'copied' : ''}`}
            onClick={handleCopyTldr}
          >
            {copiedTldr ? <IoCheckmarkOutline /> : <IoCopyOutline />}
            <span>{copiedTldr ? 'Copied 1-min TL;DR for your team!' : 'Copy 1-min TL;DR for your team'}</span>
          </button>
        </Box>
      </Box>
    );
}
