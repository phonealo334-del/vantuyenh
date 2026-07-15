/**
 * Performance optimization utilities
 * Debounce, throttle, and lazy loading helpers
 */

(function () {
  'use strict';

  // Debounce function - prevents rapid function calls
  window.debounce = function (func, delay) {
    let timeoutId;
    return function (...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => func.apply(this, args), delay);
    };
  };

  // Throttle function - limits function calls frequency
  window.throttle = function (func, limit) {
    let isThrottled = false;
    return function (...args) {
      if (!isThrottled) {
        func.apply(this, args);
        isThrottled = true;
        setTimeout(() => {
          isThrottled = false;
        }, limit);
      }
    };
  };

  // Lazy load images
  window.lazyLoadImages = function () {
    if ('IntersectionObserver' in window) {
      const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const img = entry.target;
            if (img.dataset.src) {
              img.src = img.dataset.src;
              img.removeAttribute('data-src');
            }
            observer.unobserve(img);
          }
        });
      });

      document.querySelectorAll('img[data-src]').forEach((img) => {
        imageObserver.observe(img);
      });
    } else {
      // Fallback for older browsers
      document.querySelectorAll('img[data-src]').forEach((img) => {
        img.src = img.dataset.src;
        img.removeAttribute('data-src');
      });
    }
  };

  // Optimize animations with requestAnimationFrame
  window.animateValue = function (element, prop, start, end, duration, callback) {
    let startTime = null;
    const animate = (currentTime) => {
      if (startTime === null) startTime = currentTime;
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const value = start + (end - start) * progress;
      element.style[prop] = value;
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else if (callback) {
        callback();
      }
    };
    requestAnimationFrame(animate);
  };

  // Smooth scroll polyfill for better performance
  window.smoothScroll = function (element, duration = 300) {
    if (!element) return;
    const targetPosition = element.getBoundingClientRect().top + window.scrollY;
    const startPosition = window.scrollY;
    let startTime = null;

    const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);

    const scroll = (currentTime) => {
      if (startTime === null) startTime = currentTime;
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = easeInOutQuad(progress);
      window.scrollTo(0, startPosition + (targetPosition - startPosition) * ease);
      if (progress < 1) {
        requestAnimationFrame(scroll);
      }
    };

    if ('scrollBehavior' in document.documentElement.style) {
      element.scrollIntoView({ behavior: 'smooth' });
    } else {
      requestAnimationFrame(scroll);
    }
  };

  // Batch DOM updates
  window.batchDOMUpdates = function (updates) {
    requestAnimationFrame(() => {
      updates();
    });
  };

  // Prefetch links for faster navigation
  window.prefetchLinks = function (selector = 'a[href]') {
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => {
        document.querySelectorAll(selector).forEach((link) => {
          const href = link.getAttribute('href');
          if (href && !href.startsWith('#') && !href.startsWith('http')) {
            const link_el = document.createElement('link');
            link_el.rel = 'prefetch';
            link_el.href = href;
            document.head.appendChild(link_el);
          }
        });
      });
    }
  };

  // Initialize on page load
  document.addEventListener('DOMContentLoaded', () => {
    lazyLoadImages();
    prefetchLinks();
  });
})();
