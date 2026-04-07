/**
 * SecureCode AI - Analytics Module
 * Advanced Data Visualization & Insights
 * 
 * Features:
 * - Vulnerability trends chart
 * - Severity distribution
 * - Language risk analysis
 * - Chart.js integration with proper cleanup
 */

class AnalyticsModule {
    constructor() {
        this.charts = {};
        this.isActive = false;
    }

    /**
     * Initialize analytics
     */
    async init() {
        if (this.isActive) return;
        
        this.isActive = true;
        
        // Wait for Chart.js to load
        await this.ensureChartJS();
        
        await this.loadAnalytics();
    }

    /**
     * Cleanup module
     */
    cleanup() {
        this.isActive = false;
        this.destroyAllCharts();
    }

    /**
     * Ensure Chart.js is loaded
     */
    async ensureChartJS() {
        if (window.Chart) return;

        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    /**
     * Load all analytics
     */
    async loadAnalytics() {
        try {
            await Promise.all([
                this.loadTrendsChart(),
                this.loadSeverityChart(),
                this.loadLanguageChart()
            ]);
        } catch (error) {
            console.error('Analytics load error:', error);
            this.showError('Failed to load analytics data');
        }
    }

    /**
     * Load vulnerability trends chart
     */
    async loadTrendsChart() {
        try {
            const data = await window.api.apiGET('/api/admin/analytics/trends', { cache: true });
            
            // Find or create container
            let canvas = document.getElementById('trendsChart');
            if (!canvas) {
                const container = this.createChartContainer('trendsChart', 'Vulnerability Trends', 'analyticsSection');
                if (!container) return;
                canvas = container.querySelector('canvas');
            }

            // Destroy existing chart
            this.destroyChart('trends');

            const ctx = canvas.getContext('2d');
            
            this.charts.trends = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: data.labels || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                    datasets: [{
                        label: 'Vulnerabilities Found',
                        data: data.values || [12, 19, 15, 25, 18, 13, 10],
                        borderColor: 'rgb(0, 200, 255)',
                        backgroundColor: 'rgba(0, 200, 255, 0.1)',
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true,
                        pointBackgroundColor: 'rgb(0, 200, 255)',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        pointRadius: 5,
                        pointHoverRadius: 7
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: true,
                            labels: {
                                color: 'rgba(255, 255, 255, 0.8)',
                                font: { size: 12 }
                            }
                        },
                        tooltip: {
                            backgroundColor: 'rgba(10, 25, 47, 0.9)',
                            titleColor: 'rgb(0, 200, 255)',
                            bodyColor: 'rgba(255, 255, 255, 0.8)',
                            borderColor: 'rgb(0, 200, 255)',
                            borderWidth: 1,
                            padding: 12,
                            displayColors: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: {
                                color: 'rgba(255, 255, 255, 0.05)',
                                drawBorder: false
                            },
                            ticks: {
                                color: 'rgba(255, 255, 255, 0.6)',
                                font: { size: 11 }
                            }
                        },
                        x: {
                            grid: {
                                display: false
                            },
                            ticks: {
                                color: 'rgba(255, 255, 255, 0.6)',
                                font: { size: 11 }
                            }
                        }
                    }
                }
            });

        } catch (error) {
            console.error('Trends chart error:', error);
        }
    }

    /**
     * Load severity distribution chart
     */
    async loadSeverityChart() {
        try {
            const data = await window.api.apiGET('/api/admin/analytics/severity', { cache: true });
            
            let canvas = document.getElementById('severityChart');
            if (!canvas) {
                const container = this.createChartContainer('severityChart', 'Severity Distribution', 'analyticsSection');
                if (!container) return;
                canvas = container.querySelector('canvas');
            }

            this.destroyChart('severity');

            const ctx = canvas.getContext('2d');
            
            this.charts.severity = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['High', 'Medium', 'Low'],
                    datasets: [{
                        data: data.values || [23, 47, 30],
                        backgroundColor: [
                            'rgb(255, 78, 78)',
                            'rgb(255, 193, 7)',
                            'rgb(76, 175, 80)'
                        ],
                        borderColor: 'rgba(10, 25, 47, 0.8)',
                        borderWidth: 3
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                color: 'rgba(255, 255, 255, 0.8)',
                                font: { size: 12 },
                                padding: 15
                            }
                        },
                        tooltip: {
                            backgroundColor: 'rgba(10, 25, 47, 0.9)',
                            titleColor: 'rgb(0, 200, 255)',
                            bodyColor: 'rgba(255, 255, 255, 0.8)',
                            borderColor: 'rgb(0, 200, 255)',
                            borderWidth: 1,
                            padding: 12,
                            callbacks: {
                                label: function(context) {
                                    const label = context.label || '';
                                    const value = context.parsed || 0;
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((value / total) * 100).toFixed(1);
                                    return `${label}: ${value} (${percentage}%)`;
                                }
                            }
                        }
                    }
                }
            });

        } catch (error) {
            console.error('Severity chart error:', error);
        }
    }

    /**
     * Load language risk chart
     */
    async loadLanguageChart() {
        try {
            const data = await window.api.apiGET('/api/admin/analytics/languages', { cache: true });
            
            let canvas = document.getElementById('languageChart');
            if (!canvas) {
                const container = this.createChartContainer('languageChart', 'Risk by Programming Language', 'analyticsSection');
                if (!container) return;
                canvas = container.querySelector('canvas');
            }

            this.destroyChart('language');

            const ctx = canvas.getContext('2d');
            
            this.charts.language = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: data.labels || ['Python', 'JavaScript', 'Java', 'PHP', 'C#'],
                    datasets: [{
                        label: 'Vulnerabilities',
                        data: data.values || [45, 32, 28, 18, 12],
                        backgroundColor: [
                            'rgba(0, 200, 255, 0.6)',
                            'rgba(123, 90, 241, 0.6)',
                            'rgba(255, 78, 78, 0.6)',
                            'rgba(255, 193, 7, 0.6)',
                            'rgba(76, 175, 80, 0.6)'
                        ],
                        borderColor: [
                            'rgb(0, 200, 255)',
                            'rgb(123, 90, 241)',
                            'rgb(255, 78, 78)',
                            'rgb(255, 193, 7)',
                            'rgb(76, 175, 80)'
                        ],
                        borderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            backgroundColor: 'rgba(10, 25, 47, 0.9)',
                            titleColor: 'rgb(0, 200, 255)',
                            bodyColor: 'rgba(255, 255, 255, 0.8)',
                            borderColor: 'rgb(0, 200, 255)',
                            borderWidth: 1,
                            padding: 12
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: {
                                color: 'rgba(255, 255, 255, 0.05)',
                                drawBorder: false
                            },
                            ticks: {
                                color: 'rgba(255, 255, 255, 0.6)',
                                font: { size: 11 }
                            }
                        },
                        x: {
                            grid: {
                                display: false
                            },
                            ticks: {
                                color: 'rgba(255, 255, 255, 0.6)',
                                font: { size: 11 }
                            }
                        }
                    }
                }
            });

        } catch (error) {
            console.error('Language chart error:', error);
        }
    }

    /**
     * Create chart container
     */
    createChartContainer(canvasId, title, sectionId) {
        const section = document.getElementById(sectionId);
        if (!section) return null;

        // Create charts row if doesn't exist
        let chartsRow = section.querySelector('.analytics-charts-row');
        if (!chartsRow) {
            chartsRow = document.createElement('div');
            chartsRow.className = 'row g-4 analytics-charts-row';
            section.appendChild(chartsRow);
        }

        const container = document.createElement('div');
        container.className = 'col-lg-4';
        container.innerHTML = `
            <div class="chart-container" style="background: rgba(10, 25, 47, 0.9); border: 1px solid rgba(0, 200, 255, 0.1); border-radius: 16px; padding: 2rem;">
                <h4 class="chart-title" style="color: var(--color-neon-blue); font-size: 1.25rem; font-weight: 600; margin-bottom: 1.5rem;">
                    ${this.escapeHTML(title)}
                </h4>
                <div style="position: relative; height: 300px;">
                    <canvas id="${canvasId}"></canvas>
                </div>
            </div>
        `;

        chartsRow.appendChild(container);
        return container;
    }

    /**
     * Destroy specific chart
     */
    destroyChart(name) {
        if (this.charts[name]) {
            this.charts[name].destroy();
            delete this.charts[name];
        }
    }

    /**
     * Destroy all charts
     */
    destroyAllCharts() {
        Object.keys(this.charts).forEach(name => {
            this.destroyChart(name);
        });
    }

    /**
     * Show error notification
     */
    showError(message) {
        if (window.showToast) {
            window.showToast(message, 'error');
        } else {
            console.error(message);
        }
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
window.AnalyticsModule = AnalyticsModule;
