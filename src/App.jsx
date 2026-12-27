import React, { useState, useEffect, Suspense, lazy } from 'react';
import './global.scss';
import './App.scss';
import Intro from "./components/jsx_files/intro";
import CustomCursor from './components/jsx_files/CustomCursor';
import { 
  FiGithub, 
  FiLinkedin,
  FiCode,
  FiMoon,
  FiSun
} from 'react-icons/fi';

import { motion } from 'framer-motion';
import ScrambleText from './components/jsx_files/ScrambleText';
import { initPostHog, trackSectionView } from './utils/posthog';

// Code-split below-the-fold sections & heavy interactive modules so initial landing payload is minimal
const Experience = lazy(() => import('./components/jsx_files/Experience'));
const Skills = lazy(() => import('./components/jsx_files/Skills'));
const Projects = lazy(() => import('./components/jsx_files/Projects'));
const Education = lazy(() => import('./components/jsx_files/Education'));
const Testimonials = lazy(() => import('./components/jsx_files/Testimonials'));
const Blogs = lazy(() => import('./components/jsx_files/Blogs'));
const Contact = lazy(() => import('./components/jsx_files/Contact'));
const AgenticPlaygroundPage = lazy(() => import('./components/jsx_files/AgenticPlaygroundPage'));
const CommandPalette = lazy(() => import('./components/jsx_files/CommandPalette'));

function App() {
  const [activeSection, setActiveSection] = useState('intro');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState('dark');

  // Initialize PostHog Analytics on App mount
  useEffect(() => {
    initPostHog();
  }, []);

  // URL Path / Hash Router
  const [route, setRoute] = useState(() => {
    const path = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    return (path.includes('playground') || hash.includes('playground')) ? 'playground' : 'home';
  });

  useEffect(() => {
    const handleRouteChange = () => {
      const path = window.location.pathname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      setRoute((path.includes('playground') || hash.includes('playground')) ? 'playground' : 'home');
    };

    window.addEventListener('popstate', handleRouteChange);
    window.addEventListener('hashchange', handleRouteChange);
    return () => {
      window.removeEventListener('popstate', handleRouteChange);
      window.removeEventListener('hashchange', handleRouteChange);
    };
  }, []);

  // Track section views when activeSection changes
  useEffect(() => {
    if (activeSection) {
      trackSectionView(activeSection);
    }
  }, [activeSection]);

  const navigateToHome = () => {
    window.history.pushState({}, '', '/#experience');
    setRoute('home');
    setTimeout(() => {
      const el = document.getElementById('experience');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem('portfolio-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Zero-overhead native IntersectionObserver replaces synchronous scroll reflow
  useEffect(() => {
    if (route !== 'home') return;

    const sections = ['intro', 'about', 'experience', 'skills', 'projects', 'education', 'testimonials', 'blogs', 'contact'];
    const elements = sections.map(id => document.getElementById(id)).filter(Boolean);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver((entries) => {
      const intersecting = entries.filter(e => e.isIntersecting);
      if (intersecting.length > 0) {
        intersecting.sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top));
        setActiveSection(intersecting[0].target.id);
      }
    }, {
      rootMargin: '-10% 0px -40% 0px',
      threshold: [0, 0.25]
    });

    elements.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [route]);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navLinks = [
    { id: 'experience', name: 'Experience' },
    { id: 'projects', name: 'Projects' },
    { id: 'skills', name: 'Skills' },
    { id: 'testimonials', name: 'Recommendations' }
  ];

  const sectionVariants = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } }
  };

  // If on /playground route, render dedicated AgenticPlaygroundPage
  if (route === 'playground') {
    return (
      <div className="App modern-theme">
        <CustomCursor />
        <Suspense fallback={null}>
          <CommandPalette />
          <AgenticPlaygroundPage onBack={navigateToHome} />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="App modern-theme">
      <CustomCursor />
      <Suspense fallback={null}>
        <CommandPalette />
      </Suspense>

      {/* Modern Sticky Navbar */}
      <nav className="modern-navbar">
        <div className="nav-brand" onClick={() => scrollToSection('intro')}>
          {/* Brand removed per request */}
        </div>
        
        {/* Mobile Hamburger Toggle */}
        <button 
          className="mobile-menu-toggle"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? '✕' : '☰'}
        </button>

        <div className={`nav-links ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
          {navLinks.map((link) => (
            <button
              key={link.id}
              className={`nav-btn ${activeSection === link.id ? 'active' : ''}`}
              onClick={() => {
                scrollToSection(link.id);
                setIsMobileMenuOpen(false);
              }}
            >
              {link.name}
            </button>
          ))}
          
          <button 
            className="cmd-k-hint"
            onClick={() => {
              const event = new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true });
              document.dispatchEvent(event);
            }}
          >
            <span>Search</span>
            <span className="kb-shortcut">⌘K</span>
          </button>

          <button className="theme-toggle-btn" onClick={toggleTheme} title="Toggle theme">
            {theme === 'dark' ? <FiSun /> : <FiMoon />}
          </button>
          
          <a 
            href="/resume.pdf" 
            target="_blank" 
            rel="noopener noreferrer"
            className="resume-btn"
          >
            Résumé
          </a>
        </div>
      </nav>

      {/* Main Scrolling Content */}
      <main className="scrolling-content">
        <section id="intro" className="page-section">
          <div className="section-container">
            <Intro />
          </div>
        </section>

        <section id="about" className="page-section">
          <motion.div 
            className="section-container about-container"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            variants={sectionVariants}
          >
            <ScrambleText as="h2" text="About Me" className="section-title" />
            
            {/* Modern Bento Grid */}
            <div className="about-bento-grid">
              {/* Card 1: Scalability, Performance & Platform Architecture */}
              <div className="bento-card bento-hero">
                <div className="bento-card-header">
                  <span className="card-badge">ENGINEERING PHILOSOPHY</span>
                </div>
                <h3 className="hero-title">Scalability, Performance & Platform Architecture</h3>
                <p className="hero-desc">
                  Software Development Engineer II focused on architecting highly scalable distributed backends, resilient auth platforms, and high-concurrency microservices. I design platform-wide golden path foundation libraries, event-driven streaming pipelines (Kafka, AWS Lambda, S3), and multi-agent LLM systems engineered for mission-critical production scale.
                </p>
              </div>

              {/* Card 2: 6 Key Production Impact Metrics */}
              <div className="bento-card bento-metrics">
                <div className="bento-card-header">
                  <span className="card-badge">PRODUCTION IMPACT METRICS</span>
                </div>
                <div className="metrics-bento-grid">
                  <div className="m-item">
                    <span className="m-val">2.4ms</span>
                    <span className="m-lbl">Session p50 (from 224ms)</span>
                  </div>
                  <div className="m-item">
                    <span className="m-val">1M+</span>
                    <span className="m-lbl">Auth Calls Saved/Day</span>
                  </div>
                  <div className="m-item">
                    <span className="m-val">15×</span>
                    <span className="m-lbl">Bug Triage Speedup</span>
                  </div>
                  <div className="m-item">
                    <span className="m-val">0.62s</span>
                    <span className="m-lbl">User Details p95 (from 19s)</span>
                  </div>
                  <div className="m-item">
                    <span className="m-val">11M</span>
                    <span className="m-lbl">Users Served</span>
                  </div>
                  <div className="m-item">
                    <span className="m-val">0%</span>
                    <span className="m-lbl">Outage-Driven Logouts</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <Suspense fallback={null}>
          <section id="experience" className="page-section">
            <motion.div 
              className="section-container"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={sectionVariants}
            >
              <ScrambleText as="h2" text="Experience" className="section-title" />
              <Experience />
            </motion.div>
          </section>

          <section id="skills" className="page-section">
            <motion.div 
              className="section-container"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={sectionVariants}
            >
              <ScrambleText as="h2" text="Skills" className="section-title" />
              <Skills />
            </motion.div>
          </section>

          <section id="projects" className="page-section">
            <motion.div 
              className="section-container"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={sectionVariants}
            >
              <ScrambleText as="h2" text="Projects" className="section-title" />
              <Projects />
            </motion.div>
          </section>

          <section id="education" className="page-section">
            <motion.div 
              className="section-container"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={sectionVariants}
            >
              <ScrambleText as="h2" text="Education" className="section-title" />
              <Education />
            </motion.div>
          </section>

          <section id="testimonials" className="page-section">
            <motion.div 
              className="section-container"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={sectionVariants}
            >
              <ScrambleText as="h2" text="Testimonials" className="section-title" />
              <Testimonials />
            </motion.div>
          </section>

          <section id="blogs" className="page-section">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={sectionVariants}
              className="section-container"
            >
              <ScrambleText as="h2" text="Blogs" className="section-title" />
              <Blogs />
            </motion.div>
          </section>

          <section id="contact" className="page-section">
            <motion.div 
              className="section-container"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={sectionVariants}
            >
              <ScrambleText as="h2" text="Contact" className="section-title" />
              <Contact />
            </motion.div>
          </section>
        </Suspense>
      </main>

      {/* Floating Socials Pill */}
      <div className="floating-socials-pill">
        <a href="https://github.com/Aviroop-001" target="_blank" rel="noreferrer" title="GitHub"><FiGithub /></a>
        <a href="https://www.linkedin.com/in/aviroop-banerjee-0775a621b/" target="_blank" rel="noreferrer" title="LinkedIn"><FiLinkedin /></a>
        <a href="https://leetcode.com/Aviroop_01/" target="_blank" rel="noreferrer" title="LeetCode"><FiCode /></a>
      </div>
    </div>
  );
}

export default App;
