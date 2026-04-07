/**
 * SecureCode AI - Dashboard Module
 * AI Security Command Center
 * 
 * Features:
 * - Real-time statistics
 * - AI Risk Score meter
 * - Auto-refresh every 15 seconds
 * - Live activity feed
 * - Recent scans table
 */

class DashboardModule {
    constructor() {
        this.refreshInterval = null;
        this.refreshRate = 15000; // 15 seconds
        this.isActive = false;
        this.trendChart = null;
        this.isLoading = false;
    }

    /**
     * Initialize dashboard
     */
    async init() {
        console.log('📊 Dashboard init called - isActive:', this.isActive);
        
        if (this.isActive) {
            console.log('⚠️ Dashboard already active - skipping init');
            return;
        }
        
        this.isActive = true;
        console.log('✅ Initializing dashboard...');
        await this.loadDashboard();
        this.startAutoRefresh();
    }

    /**
     * Cleanup dashboard
     */
    cleanup() {
        this.isActive = false;
        this.stopAutoRefresh();
        if (this.trendChart) {
            this.trendChart.destroy();
            this.trendChart = null;
        }
    }

    /**
     * Load all dashboard data
     */
    async loadDashboard() {
        if (this.isLoading) return;
        this.isLoading = true;
        
        try {
            // Load comprehensive dashboard data
            await Promise.all([
                this.loadDashboardData(),
                this.loadRiskScore(),
                this.loadTrendsChart()
            ]);
        } catch (error) {
            console.error('Dashboard load error:', error);
            this.showError('Failed to load dashboard data');
        } finally {
            this.isLoading = false;
        }
    }

    /**
     * Load comprehensive dashboard data
     */
    async loadDashboardData() {
        try {
            const data = await window.api.apiGET('/api/admin/dashboard-data');
            
            // Update stat cards with animation
            this.updateStatCard('totalScans', data.total_scans || 0);
            this.updateStatCard('totalVulnerabilities', data.total_vulnerabilities || 0);
            this.updateStatCard('totalUsers', data.total_users || 0);
            this.updateStatCard('criticalIssues', data.critical_issues || 0);

            // Update severity distribution
            if (data.severity_distribution) {
                this.updateSeverityDistribution(data.severity_distribution);
            }

            // Update recent scans table
            if (data.recent_scans) {
                this.renderRecentScans(data.recent_scans);
            }

        } catch (error) {
            console.error('Dashboard data load error:', error);
        }
    }

    /**
     * Update stat card with animation
     */
    updateStatCard(elementId, value) {
        const element = document.getElementById(elementId);
        if (!element) return;

        const currentValue = parseInt(element.textContent) || 0;
        
        if (currentValue === value) return;

        // Animate number counting
        this.animateNumber(element, currentValue, value, 1000);
    }

    /**
     * Animate number counting
     */
    animateNumber(element, start, end, duration) {
        const range = end - start;
        const startTime = Date.now();
        
        const timer = setInterval(() => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const current = Math.floor(start + range * this.easeOutQuad(progress));
            element.textContent = current.toLocaleString();
            
            if (progress === 1) {
                clearInterval(timer);
            }
        }, 16); // ~60fps
    }

    /**
     * Easing function
     */
    easeOutQuad(t) {
        return t * (2 - t);
    }

    /**
     * Update severity distribution bars
     */
    updateSeverityDistribution(distribution) {
        // Update High severity
        const highBar = document.querySelector('#dashboardSection .row.g-4 + .row.g-4 .col-lg-4 div[style*="width: 23%"]');
        const highPercent = document.querySelector('#dashboardSection .row.g-4 + .row.g-4 .col-lg-4 span[style*="--metric-red"]');
        
        if (highBar && highPercent) {
            highBar.style.width = distribution.high + '%';
            highPercent.textContent = distribution.high + '%';
        }

        // Update Medium severity
        const mediumBar = document.querySelector('#dashboardSection .row.g-4 + .row.g-4 .col-lg-4 div[style*="width: 47%"]');
        const mediumPercent = document.querySelector('#dashboardSection .row.g-4 + .row.g-4 .col-lg-4 span[style*="--status-warning"]');
        
        if (mediumBar && mediumPercent) {
            mediumBar.style.width = distribution.medium + '%';
            mediumPercent.textContent = distribution.medium + '%';
        }

        // Update Low severity
        const lowBar = document.querySelector('#dashboardSection .row.g-4 + .row.g-4 .col-lg-4 div[style*="width: 30%"]');
        const lowPercent = document.querySelector('#dashboardSection .row.g-4 + .row.g-4 .col-lg-4 span[style*="--status-success"]');
        
        if (lowBar && lowPercent) {
            lowBar.style.width = distribution.low + '%';
            lowPercent.textContent = distribution.low + '%';
        }
    }

    /**
     * Render recent scans table
     */
    renderRecentScans(scans) {
        const tableBody = document.getElementById('recentScans') || document.getElementById('recentScansTable');
        if (!tableBody) return;

        if (!scans || scans.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center" style="opacity: 0.6;">No recent scans</td></tr>';
            return;
        }

        tableBody.innerHTML = scans.map(scan => {
            const dateValue = scan.date || this.formatTimestamp(scan.timestamp);
            const displayLanguage = this.escapeHTML(scan.language || 'unknown');
            const highIssues = Number.isFinite(scan.high_issues) ? scan.high_issues : 0;
            const mediumIssues = Number.isFinite(scan.medium_issues) ? scan.medium_issues : 0;
            const lowIssues = Number.isFinite(scan.low_issues) ? scan.low_issues : 0;
            const totalIssues = Number.isFinite(scan.total_issues) ? scan.total_issues : 0;
            const status = this.escapeHTML(scan.status || 'Completed');

            const issueBadges = highIssues || mediumIssues || lowIssues
                ? `
                    ${highIssues > 0 ? `<span class="badge-high">${highIssues}</span>` : ''}
                    ${mediumIssues > 0 ? `<span class="badge-medium">${mediumIssues}</span>` : ''}
                    ${lowIssues > 0 ? `<span class="badge-low">${lowIssues}</span>` : ''}
                  `
                : `<span class="badge-low">${totalIssues}</span>`;

            return `
            <tr>
                <td>${this.escapeHTML(dateValue)}</td>
                <td><code>${displayLanguage}</code></td>
                <td>${displayLanguage}</td>
                <td>
                    ${issueBadges}
                </td>
                <td><span class="status-badge success">${status}</span></td>
                <td><a href="results.html?id=${scan.id}" style="color: var(--metric-blue); font-weight: 600;">View →</a></td>
            </tr>
            `;
        }).join('');
    }

    formatTimestamp(timestamp) {
        if (!timestamp) return 'N/A';
        const parsedDate = new Date(timestamp);
        if (Number.isNaN(parsedDate.getTime())) return 'N/A';
        return parsedDate.toLocaleString();
    }

    /**
     * Load AI Risk Score
     */
    async loadRiskScore() {
        try {
            const riskData = await window.api.apiGET('/api/admin/risk-score');
            
            const score = riskData.score || 0;
            const severity = riskData.severity || 'Low';
            const color = riskData.color || 'green';
            
            // You can add risk score visualization here if needed
            console.log('Risk Score:', score, severity);

        } catch (error) {
            console.error('Risk score load error:', error);
        }
    }

    /**
     * Load trends chart
     */
    async loadTrendsChart() {
        try {
            const trendsData = await window.api.apiGET('/api/admin/analytics/trends?days=7');
            
            const canvas = document.getElementById('trendChart');
            if (!canvas) {
                console.log('⚠️ Trend chart canvas not found');
                return;
            }

            // Ensure canvas is visible and in DOM
            if (!canvas.offsetParent && canvas.style.display !== 'block') {
                console.log('⚠️ Trend chart canvas not visible - skipping chart creation');
                return;
            }

            console.log('📊 Creating trends chart...');
            
            // Destroy existing chart if it exists
            if (this.trendChart) {
                console.log('🗑️ Destroying existing trendChart instance');
                try {
                    this.trendChart.destroy();
                } catch (e) {
                    console.warn('Error destroying trendChart:', e);
                }
                this.trendChart = null;
            }
            
            // Also check for any Chart.js instance attached to this canvas
            try {
                const existingChart = Chart.getChart(canvas);
                if (existingChart) {
                    console.log('🗑️ Destroying existing Chart.js instance on canvas');
                    existingChart.destroy();
                }
            } catch (e) {
                console.warn('Error checking for existing chart:', e);
            }

            // Get the canvas context
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                console.error('❌ Failed to get 2D context from canvas');
                return;
            }

            // Create new chart with error handling
            console.log('✅ Creating new trend chart');
            try {
                this.trendChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: trendsData.labels || [],
                    datasets: [{
                        label: 'Vulnerabilities Found',
                        data: trendsData.data || [],
                        borderColor: 'rgb(0, 200, 255)',
                        backgroundColor: 'rgba(0, 200, 255, 0.1)',
                        borderWidth: 2,
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: {
                                color: 'rgba(255, 255, 255, 0.05)'
                            },
                            ticks: {
                                color: 'rgba(255, 255, 255, 0.7)'
                            }
                        },
                        x: {
                            grid: {
                                color: 'rgba(255, 255, 255, 0.05)'
                            },
                            ticks: {
                                color: 'rgba(255, 255, 255, 0.7)'
                            }
                        }
                    }
                }
            });
            
            console.log('✅ Trend chart created successfully');
            
            } catch (chartError) {
                console.error('❌ Error creating Chart.js instance:', chartError);
                // If canvas is null or detached, just skip chart creation
                if (chartError.message && (chartError.message.includes('ownerDocument') || chartError.message.includes('null'))) {
                    console.warn('⚠️ Canvas element issue - chart creation skipped');
                }
                this.trendChart = null;
            }

        } catch (error) {
            console.error('❌ Trends chart load error:', error.message);
            
            // If it's a "canvas already in use" error, try one more time after cleanup
            if (error.message && error.message.includes('already in use')) {
                console.warn('⚠️ Chart canvas conflict detected - attempting recovery...');
                
                try {
                    // Force cleanup all charts on this canvas
                    const canvas = document.getElementById('trendChart');
                    if (canvas) {
                        const charts = Chart.instances;
                        Object.keys(charts).forEach(key => {
                            const chart = charts[key];
                            if (chart.canvas === canvas) {
                                console.log('🗑️ Force destroying chart instance:', key);
                                chart.destroy();
                            }
                        });
                    }
                } catch (cleanupError) {
                    console.error('Cleanup failed:', cleanupError);
                }
            }
        }
    }

    /**
     * Start auto-refresh
     */
    startAutoRefresh() {
        this.stopAutoRefresh();
        
        this.refreshInterval = setInterval(() => {
            if (this.isActive) {
                this.loadDashboard();
            }
        }, this.refreshRate);
    }

    /**
     * Stop auto-refresh
     */
    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    /**
     * Show error message
     */
    showError(message) {
        // You can implement toast notification here
        console.error('Dashboard error:', message);
    }

    /**
     * Escape HTML to prevent XSS
     */
    escapeHTML(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}

// Export module
window.DashboardModule = DashboardModule;
