const POSTHOG_KEY = process.env.REACT_APP_POSTHOG_KEY || 'phc_rqyaFZE7xmpDDKAxpJYzcvNo7cSDfgxpP38A9dNCHDMD';
const POSTHOG_HOST = process.env.REACT_APP_POSTHOG_HOST || 'https://us.i.posthog.com';

let posthogInstance = null;
let isInitialized = false;
const pendingEvents = [];

export const initPostHog = () => {
  if (isInitialized || !POSTHOG_KEY) return;

  const start = async () => {
    try {
      // Dynamic import keeps ~50KB+ posthog-js out of the critical initial JS bundle
      const { default: posthog } = await import('posthog-js');
      posthog.init(POSTHOG_KEY, {
        api_host: POSTHOG_HOST,
        person_profiles: 'identified_only',
        capture_pageview: true,
        capture_pageleave: true,
        autocapture: true,
        disable_session_recording: false,
        session_recording: {
          recordCrossOriginIframes: false,
        },
      });
      posthogInstance = posthog;
      isInitialized = true;

      // Flush any events (such as initial section_viewed) captured before idle init finished
      while (pendingEvents.length > 0) {
        const { eventName, properties } = pendingEvents.shift();
        posthog.capture(eventName, properties);
      }
    } catch (err) {
      // Graceful error handling
    }
  };

  // Run asynchronously during browser idle time so initial FCP is never delayed
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    window.requestIdleCallback(start, { timeout: 2000 });
  } else {
    setTimeout(start, 300);
  }
};

export const trackSectionView = (sectionName) => {
  if (!POSTHOG_KEY) return;
  if (isInitialized && posthogInstance) {
    posthogInstance.capture('section_viewed', { section: sectionName });
  } else {
    pendingEvents.push({ eventName: 'section_viewed', properties: { section: sectionName } });
  }
};

export const trackCustomEvent = (eventName, properties = {}) => {
  if (!POSTHOG_KEY) return;
  if (isInitialized && posthogInstance) {
    posthogInstance.capture(eventName, properties);
  } else {
    pendingEvents.push({ eventName, properties });
  }
};
