/**
 * ADMIN ENHANCEMENTS - Modern UI Animations & Chart.js Integration
 * SecureCode AI - Enterprise Admin Dashboard
 */

(function() {
    'use strict';

    // Dashboard chart is rendered by dashboard.js using live API data.
    function initTrendChart() {
        return;
    }

    // ========== METRIC COUNTER ANIMATION ==========
    /**
     * Animate number count-up effect
     */
    function animateCounter(element, target, duration = 1500) {
        if (!element) return;
        
        const start = 0;
        const increment = target / (duration / 16);
        let current = start;

        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                element.textContent = target;
                clearInterval(timer);
            } else {
                element.textContent = Math.floor(current);
            }
        }, 16);
    }

    /**
     * Initialize all metric counters
     */
    function initMetricCounters() {
        const metrics = [
            { id: 'totalScans' },
            { id: 'totalVulnerabilities' },
            { id: 'totalUsers' },
            { id: 'criticalIssues' }
        ];

        metrics.forEach(metric => {
            const element = document.getElementById(metric.id);
            if (element) {
                const value = parseInt(element.textContent, 10);
                if (!Number.isNaN(value) && value > 0) {
                    animateCounter(element, value);
                }
            }
        });
    }

    // ========== SECTION TRANSITIONS ==========
    /**
     * Handle smooth section transitions
     */
    function initSectionTransitions() {
        const menuLinks = document.querySelectorAll('.admin-sidebar-menu a:not(#logoutButton)');
        const sections = document.querySelectorAll('.admin-section');

        menuLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                
                const sectionName = this.getAttribute('data-section');
                const targetSection = document.getElementById(sectionName + 'Section');
                
                if (!targetSection) return;

                // Remove active from all links
                menuLinks.forEach(l => l.classList.remove('active'));
                this.classList.add('active');

                // Hide all sections with fade out
                sections.forEach(section => {
                    section.classList.remove('active');
                    // Use timeout to allow fade animation
                    setTimeout(() => {
                        if (!section.classList.contains('active')) {
                            section.style.display = 'none';
                        }
                    }, 350);
                });

                // Show target section with fade in
                setTimeout(() => {
                    targetSection.style.display = 'block';
                    requestAnimationFrame(() => {
                        targetSection.classList.add('active');
                    });
                }, 150);
            });
        });
    }

    // ========== NAVBAR SCROLL EFFECT ==========
    /**
     * Add shadow to navbar on scroll
     */
    function initNavbarScroll() {
        const navbar = document.querySelector('.navbar-floating');
        if (!navbar) return;

        let lastScroll = 0;

        window.addEventListener('scroll', () => {
            const currentScroll = window.pageYOffset;

            if (currentScroll > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }

            lastScroll = currentScroll;
        });
    }

    // ========== TABLE ROW ANIMATIONS ==========
    /**
     * Enhance table interactions
     */
    function initTableEnhancements() {
        const tables = document.querySelectorAll('.table-custom tbody');
        
        tables.forEach(tbody => {
            const rows = tbody.querySelectorAll('tr');
            rows.forEach((row, index) => {
                // Stagger animation
                row.style.animationDelay = `${index * 0.05}s`;
                row.style.animation = 'fadeSlideUp 0.4s ease-out forwards';
            });
        });
    }

    // ========== SEVERITY BAR ANIMATIONS ==========
    /**
     * Animate severity distribution bars
     */
    function animateSeverityBars() {
        const bars = document.querySelectorAll('.chart-container [style*="width:"]');
        
        bars.forEach((bar, index) => {
            const targetWidth = bar.style.width;
            bar.style.width = '0';
            
            setTimeout(() => {
                bar.style.width = targetWidth;
            }, 300 + (index * 150));
        });
    }

    // ========== INITIALIZATION ==========
    /**
     * Initialize all enhancements when DOM is ready
     */
    function init() {
        // Wait for DOM to be fully loaded
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init);
            return;
        }

        // Initialize components
        initTrendChart();
        initMetricCounters();
        initSectionTransitions();
        initNavbarScroll();
        
        // Delay table animations slightly
        setTimeout(() => {
            initTableEnhancements();
            animateSeverityBars();
        }, 500);

    }

    // Start initialization
    init();

    // ========== PUBLIC API ==========
    // Expose functions for external use if needed
    window.AdminEnhancements = {
        reinitChart: initTrendChart,
        updateMetrics: initMetricCounters,
        animateCounter: animateCounter
    };

})();
