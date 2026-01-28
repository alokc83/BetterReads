// Default configuration
let activeConfig = {
  minRatings: 10000,
  minAvg: 4.0,
  minWeightedRating: 0, // 0 means disabled by default
  enabled: true
};

const CONSTANTS = {
  HIDE_CLASS: 'goodreads-high-rated-hidden',
  STYLE_ID: 'goodreads-high-rated-style',
  BADGE_ID: 'goodreads-high-rated-badge'
};

const BOOK_CONTAINER_SELECTORS = [
  'tr.book_id',
  'tr.bookalike',
  'tr.shelfRow',
  'li.elementList',
  'div.elementList',
  '.bookalike',
  '.elementList',
  '.listWithSeparator__item',
  '.ListBooks__item',
  '.SearchResults__item',
  '.searchResults__item',
  '.coverWrapper',
  '.bookBox',
  '.stackedBookList li'
];

function ensureStyle() {
  if (document.getElementById(CONSTANTS.STYLE_ID)) {
    return;
  }
  const style = document.createElement('style');
  style.id = CONSTANTS.STYLE_ID;
  style.textContent = `
    .${CONSTANTS.HIDE_CLASS} { display: none !important; }
    #${CONSTANTS.BADGE_ID} {
      /* Position relative in flow, but could be adjusted */
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      margin-right: 12px;
      cursor: pointer;
      color: #7bed8d;
      background: #222;
      border: 1px solid #444; 
      border-radius: 50%;
      transition: all 0.2s ease;
      /* Ensure it sits nicely in the flex row */
      align-self: center;
    }
    #${CONSTANTS.BADGE_ID}:hover {
      background: rgba(51, 51, 51, 0.2);
      transform: scale(1.1);
    }
    #${CONSTANTS.BADGE_ID}.disabled {
      filter: grayscale(100%);
      opacity: 0.5;
    }
    #${CONSTANTS.BADGE_ID} svg {
      width: 20px;
      height: 20px;
      fill: currentColor;
    }
    /* Tooltip positioned below */
    #${CONSTANTS.BADGE_ID}::after {
      content: attr(data-tooltip);
      position: absolute;
      top: 100%;
      left: 0;
      background: rgba(0,0,0,0.9);
      color: #fff;
      padding: 6px 10px;
      border-radius: 4px;
      font-size: 12px;
      white-space: nowrap;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s;
      margin-top: 10px;
      z-index: 10000;
      pointer-events: none;
    }
    #${CONSTANTS.BADGE_ID}:hover::after {
      opacity: 1;
    }
    
    /* Weighted Rating Pill Styles */
    .wr-score-line {
      display: inline-block;
      padding: 4px 8px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 6px;
      line-height: 1;
      box-shadow: 0 1px 2px rgba(0,0,0,0.2);
      transition: background-color 0.2s, color 0.2s;
    }
  `;
  (document.head || document.documentElement).appendChild(style);
}

function findBookContainer(node) {
  const selector = BOOK_CONTAINER_SELECTORS.join(',');
  return (
    node.closest(selector) ||
    node.closest('tr') ||
    node.closest('li') ||
    node.closest('div') ||
    node
  );
}

function createIcon() {
  // Material Design 'filter list' icon
  return `
<svg viewBox="0 0 24 24">
  <path d="M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z"/>
</svg>
  `;
}

function updateBadge() {
  let badge = document.getElementById(CONSTANTS.BADGE_ID);

  if (!badge) {
    // Try to find the logo to insert before
    const logo = document.querySelector('.siteHeader__logo');
    if (logo && logo.parentNode) {
      badge = document.createElement('div');
      badge.id = CONSTANTS.BADGE_ID;
      badge.innerHTML = createIcon();
      badge.addEventListener('click', toggleFilter);
      // Insert BEFORE the logo
      logo.parentNode.insertBefore(badge, logo);
    } else {
      // Fallback to fixed positioning if logo not found (e.g. partial load or different layout)
      badge = document.createElement('div');
      badge.id = CONSTANTS.BADGE_ID;
      badge.innerHTML = createIcon();
      badge.addEventListener('click', toggleFilter);
      // Add fallback fixed styles inline to override
      Object.assign(badge.style, {
        position: 'fixed',
        bottom: '2rem',
        right: '2rem',
        background: '#333',
        zIndex: '99999'
      });
      document.body.appendChild(badge);
    }
  }

  if (activeConfig.enabled) {
    badge.classList.remove('disabled');
    badge.setAttribute('data-tooltip', `Filtered: >${activeConfig.minRatings} & >${activeConfig.minAvg}★`);
  } else {
    badge.classList.add('disabled');
    badge.setAttribute('data-tooltip', 'Filter Disabled');
  }
}

function toggleFilter() {
  activeConfig.enabled = !activeConfig.enabled;

  // Save new state
  if (chrome.storage && chrome.storage.sync) {
    chrome.storage.sync.set({ enabled: activeConfig.enabled });
  }

  updateBadge();
  debouncedFilter();
}

function parseRatingText(text) {
  if (!text) return null;

  // REORDERED REGEX to fix precedence bug (swapped lines)
  // Now we look for "X.X avg rating" FIRST
  const avgPatterns = [
    /([\d.]+)\s+(?:average|avg)\s+rating/i,
    /(?:average|avg)\s+rating\s*(?:[:\-–—]*)\s*([\d.]+)/i
  ];

  let avg = NaN;
  for (const pattern of avgPatterns) {
    const match = text.match(pattern);
    if (match) {
      const val = parseFloat(match[1]);
      // Sanity check: rating is typically 0-5
      if (!isNaN(val) && val <= 5.0) {
        avg = val;
        break;
      }
    }
  }

  // Fallback if structured patterns fail
  if (isNaN(avg)) {
    const fallback = text.match(/([\d]+\.[\d]+)/);
    if (fallback) {
      avg = parseFloat(fallback[1]);
    } else {
      const simple = text.match(/([\d.]+)/);
      if (simple) {
        // Check if this simple number is plausibly a rating (< 5)
        const val = parseFloat(simple[1]);
        if (val <= 5.0) avg = val;
      }
    }
  }

  const ratingTextMatch = text.match(/([\d,]+)\s+ratings?/i);
  let count = NaN;
  if (ratingTextMatch) {
    count = parseInt(ratingTextMatch[1].replace(/,/g, ''), 10);
  }

  if (isNaN(avg) || isNaN(count)) {
    return null;
  }

  return { avg, count };
}

function filterBooks() {
  ensureStyle();
  updateBadge();

  const ratingNodes = document.querySelectorAll('.minirating, .greyText.smallText');
  if (!ratingNodes.length) return;

  ratingNodes.forEach(node => {
    const container = findBookContainer(node);
    if (!container) return;

    // If disabled, show everything
    if (!activeConfig.enabled) {
      container.classList.remove(CONSTANTS.HIDE_CLASS);
      if (container.style.display === 'none') {
        container.style.removeProperty('display');
      }
      return;
    }

    const stats = parseRatingText(node.textContent || '');
    if (!stats) {
      // Could not parse, show it by default to be safe
      container.classList.remove(CONSTANTS.HIDE_CLASS);
      return;
    }

    // CALCULATE WEIGHTED RATING
    // Bayesian Average: (v / (v+m)) * R + (m / (v+m)) * C
    // R = avg rating, v = count, m = 1000, C = 4.0
    const m = 1000;
    const C = 4.0;
    const weightedRating = (stats.count / (stats.count + m)) * stats.avg + (m / (stats.count + m)) * C;

    // Inject WR into DOM
    // User requested: "Above the book title" with format "⭐ WR: X.XX"

    // 1. Cleanup old inline span if it exists (from previous version)
    const oldScore = node.querySelector('.wr-score');
    if (oldScore) oldScore.remove();

    // 2. Find the target location (Title)
    const titleNode = container.querySelector('.bookTitle') || container.querySelector('[itemprop="name"]');

    const wrElClass = 'wr-score-line';
    let wrEl = container.querySelector('.' + wrElClass);
    if (!wrEl) {
      wrEl = document.createElement('div');
      wrEl.className = wrElClass;

      // Force new line / block display
      wrEl.style.display = 'table';
      wrEl.style.marginBottom = '4px';
      wrEl.style.fontSize = '12px';
      wrEl.style.fontWeight = 'bold';
      wrEl.style.padding = '2px 6px';
      wrEl.style.borderRadius = '4px';
      wrEl.style.lineHeight = '1.2';
      wrEl.style.width = 'fit-content';

      if (titleNode) {
        titleNode.parentNode.insertBefore(wrEl, titleNode);
      } else {
        node.parentNode.insertBefore(wrEl, node);
      }
    }

    // Dynamic Styling Logic with Robust Contrast Check
    let isDark = false;
    try {
      const bodyBg = window.getComputedStyle(document.body).backgroundColor;
      const rgb = bodyBg.match(/\d+/g);
      if (rgb && rgb.length >= 3) {
        // Brightness formula: (R*299 + G*587 + B*114) / 1000
        const brightness = (parseInt(rgb[0]) * 299 + parseInt(rgb[1]) * 587 + parseInt(rgb[2]) * 114) / 1000;
        if (brightness < 128) isDark = true;
      }
    } catch (e) {
      isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    // Light Page -> Dark Pill | Dark Page -> Light Pill
    let pillBg = '#2c3e50';
    let pillText = '#ecf0f1';
    if (isDark) {
      pillBg = '#ecf0f1';
      pillText = '#2c3e50';
    }

    wrEl.style.backgroundColor = pillBg;
    wrEl.style.color = pillText;
    wrEl.textContent = `⭐ WR: ${weightedRating.toFixed(2)}`;

    // Filter Logic
    // 1. Check Min Ratings
    const passCount = stats.count >= activeConfig.minRatings;

    // 2. Check Avg Rating OR Weighted Rating
    // If minWeightedRating is set (>0), we use it. Otherwise fall back to minAvg.
    const useWeighted = activeConfig.minWeightedRating && activeConfig.minWeightedRating > 0;

    let passScore;
    if (useWeighted) {
      passScore = weightedRating >= activeConfig.minWeightedRating;
    } else {
      passScore = stats.avg >= activeConfig.minAvg;
    }

    const matchesCriteria = passCount && passScore;

    if (!matchesCriteria) {
      container.classList.add(CONSTANTS.HIDE_CLASS);
    } else {
      container.classList.remove(CONSTANTS.HIDE_CLASS);
      // Clean up inline styles from previous potential manipulations
      if (container.style.display === 'none') {
        container.style.removeProperty('display');
      }
    }
  });
}

function debounce(fn, delay) {
  let timeout;
  return function () {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(), delay);
  };
}

const debouncedFilter = debounce(filterBooks, 250);
const domObserver = new MutationObserver(debouncedFilter);

function attachObserver() {
  const target = document.body || document.documentElement;
  if (!target) {
    window.addEventListener('DOMContentLoaded', attachObserver, { once: true });
    return;
  }
  domObserver.observe(target, { childList: true, subtree: true });
}

function loadConfigAndRun() {
  // Load settings from storage
  if (chrome.storage && chrome.storage.sync) {
    chrome.storage.sync.get({
      minRatings: 10000,
      minAvg: 4.0,
      minWeightedRating: 0,
      enabled: true
    }, (items) => {
      activeConfig = items;
      debouncedFilter();
    });
  } else {
    // Fallback if storage not available (?)
    debouncedFilter();
  }
}

// Initial Run
ensureStyle();
loadConfigAndRun();
attachObserver();
