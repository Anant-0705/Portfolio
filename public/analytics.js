'use strict'
// Vercel Web Analytics initialization
// See: https://vercel.com/docs/analytics/quickstart

// Initialize the queue if not already present
if (!window.va) {
  window.va = function() {
    (window.vaq = window.vaq || []).push(arguments);
  };
}

// Inject the analytics script
(function() {
  var script = document.createElement('script');
  script.defer = true;
  script.src = '/_vercel/insights/script.js';
  document.head.appendChild(script);
})();
