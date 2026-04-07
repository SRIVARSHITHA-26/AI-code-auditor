/**
 * MAIN.JS - Global JavaScript Utilities
 * Handles navbar, smooth scrolling, and common functionality
 */

// API Configuration - Python/FastAPI backend URL (exposed globally)
window.API_BASE_URL = 'http://localhost:8000';
const API_BASE_URL = window.API_BASE_URL;

const App = {
  /**
   * Initialize all global features
   */
  init() {
    this.setupNavbar();
    this.setupSmoothScroll();
    this.setupMobileMenu();
    this.highlightActiveNav();
  },

  /**
   * Setup navbar scroll effect and behavior
   */
  setupNavbar() {
    const navbar = document.querySelector('.navbar-custom');
    
    if (!navbar) return;

    // Add scroll effect to navbar
    window.addEventListener('scroll', () => {
      if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    });
  },

  /**
   * Setup smooth scrolling for anchor links
   */
  setupSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        
        // Skip if href is just "#"
        if (href === '#') {
          e.preventDefault();
          return;
        }

        const target = document.querySelector(href);
        
        if (target) {
          e.preventDefault();
          target.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        }
      });
    });
  },

  /**
   * Setup mobile menu toggle functionality
   */
  setupMobileMenu() {
    const navbarToggler = document.querySelector('.navbar-toggler');
    const navbarCollapse = document.querySelector('.navbar-collapse');
    
    if (!navbarToggler || !navbarCollapse) return;

    // Close mobile menu when clicking a nav link
    document.querySelectorAll('.navbar-nav .nav-link').forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth < 992) {
          const bsCollapse = bootstrap.Collapse.getInstance(navbarCollapse);
          if (bsCollapse) {
            bsCollapse.hide();
          }
        }
      });
    });
  },

  /**
   * Highlight active navigation link based on current page
   */
  highlightActiveNav() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    
    document.querySelectorAll('.navbar-nav .nav-link').forEach(link => {
      const href = link.getAttribute('href');
      
      if (href === currentPage) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }
};

/**
 * Utility Functions
 */
const Utils = {
  /**
   * Format date to readable string
   * @param {Date|string} date - Date to format
   * @returns {string} Formatted date string
   */
  formatDate(date) {
    const d = new Date(date);
    const options = { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return d.toLocaleDateString('en-US', options);
  },

  /**
   * Generate unique ID
   * @returns {string} Unique ID
   */
  generateId() {
    return 'SCAN_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  },

  /**
   * Show loading overlay
   * @param {string} message - Loading message
   */
  showLoading(message = 'Loading...') {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
      const loadingText = overlay.querySelector('.loading-text');
      if (loadingText) {
        loadingText.textContent = message;
      }
      overlay.style.display = 'flex';
    }
  },

  /**
   * Hide loading overlay
   */
  hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
      overlay.style.display = 'none';
    }
  },

  /**
   * Update progress bar
   * @param {number} percent - Progress percentage (0-100)
   */
  updateProgress(percent) {
    const progressBar = document.getElementById('progressBar');
    if (progressBar) {
      progressBar.style.width = percent + '%';
    }
  },

  /**
   * Show toast notification
   * @param {string} message - Notification message
   * @param {string} type - Type: success, warning, danger, info
   */
  showToast(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert-custom ${type}`;
    alertDiv.style.position = 'fixed';
    alertDiv.style.top = '100px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '10000';
    alertDiv.style.minWidth = '300px';
    alertDiv.innerHTML = `
      <span style="font-size: 1.25rem;">
        ${type === 'success' ? '✅' : type === 'warning' ? '⚠️' : type === 'danger' ? '❌' : 'ℹ️'}
      </span>
      <div>${message}</div>
    `;
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
      alertDiv.style.opacity = '0';
      alertDiv.style.transition = 'opacity 0.3s';
      setTimeout(() => alertDiv.remove(), 300);
    }, 3000);
  },

  /**
   * Get severity icon
   * @param {string} severity - Severity level
   * @returns {string} Icon emoji
   */
  getSeverityIcon(severity) {
    const icons = {
      'high': '🔴',
      'critical': '🔴',
      'medium': '🟡',
      'low': '🟢'
    };
    return icons[severity.toLowerCase()] || '⚪';
  },

  /**
   * Get severity color
   * @param {string} severity - Severity level
   * @returns {string} CSS color variable
   */
  getSeverityColor(severity) {
    const colors = {
      'high': 'var(--color-danger)',
      'critical': 'var(--color-critical)',
      'medium': 'var(--color-warning)',
      'low': 'var(--color-success)'
    };
    return colors[severity.toLowerCase()] || 'var(--color-text-light)';
  },

  /**
   * Escape HTML to prevent XSS
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  /**
   * Simple syntax highlighting for code
   * @param {string} code - Code to highlight
   * @param {string} language - Programming language
   * @returns {string} Highlighted HTML
   */
  highlightCode(code, language = 'python') {
    let highlighted = this.escapeHtml(code);
    
    if (language === 'python') {
      // Python keywords
      const keywords = ['def', 'class', 'import', 'from', 'return', 'if', 'else', 'elif', 'for', 'while', 'try', 'except', 'with', 'as'];
      keywords.forEach(keyword => {
        const regex = new RegExp(`\\b${keyword}\\b`, 'g');
        highlighted = highlighted.replace(regex, `<span class="keyword">${keyword}</span>`);
      });
      
      // Strings
      highlighted = highlighted.replace(/(["'])(?:(?=(\\?))\2.)*?\1/g, '<span class="string">$&</span>');
      
      // Comments
      highlighted = highlighted.replace(/(#.*$)/gm, '<span class="comment">$&</span>');
    } else if (language === 'javascript') {
      // JavaScript keywords
      const keywords = ['function', 'const', 'let', 'var', 'return', 'if', 'else', 'for', 'while', 'try', 'catch', 'class', 'import', 'export'];
      keywords.forEach(keyword => {
        const regex = new RegExp(`\\b${keyword}\\b`, 'g');
        highlighted = highlighted.replace(regex, `<span class="keyword">${keyword}</span>`);
      });
      
      // Strings
      highlighted = highlighted.replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="string">$&</span>');
      
      // Comments
      highlighted = highlighted.replace(/(\/\/.*$)/gm, '<span class="comment">$&</span>');
      highlighted = highlighted.replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="comment">$&</span>');
    }
    
    return highlighted;
  }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

// Export for use in other modules
window.App = App;
window.Utils = Utils;
