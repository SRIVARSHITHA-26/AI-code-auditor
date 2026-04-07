/**
 * SecureCode AI - Scans Management Module
 * Live Scan Monitoring & Management
 * 
 * Features:
 * - All scans list with pagination
 * - Live scan monitoring
 * - Progress tracking with polling
 * - Scan deletion
 * - Real-time vulnerability detection feed
 */

class ScansManagementModule {
    constructor() {
        this.scans = [];
        this.liveScans = [];
        this.isActive = false;
        this.liveMonitorInterval = null;
        this.pollingRate = 5000; // 5 seconds
    }

    /**
     * Initialize scans management
     */
    async init() {
        if (this.isActive) return;
        
        this.isActive = true;
        await this.loadScans();
        this.startLiveMonitoring();
    }

    /**
     * Cleanup module
     */
    cleanup() {
        this.isActive = false;
        this.stopLiveMonitoring();
        this.scans = [];
        this.liveScans = [];
    }

    /**
     * Load all scans
     */
    async loadScans() {
        try {
            const response = await window.api.apiGET('/api/results');
            this.scans = response || [];
            
            this.renderScansTable();
            
        } catch (error) {
            console.error('Scans load error:', error);
            this.showError('Failed to load scans');
        }
    }

    /**
     * Render scans table
     */
    renderScansTable() {
        const container = document.getElementById('scansTableContainer');
        if (!container) return;

        if (this.scans.length === 0) {
            container.innerHTML = '<p class="text-center text-muted-custom py-5">No scans found</p>';
            return;
        }

        const table = `
            <div class="table-container">
                <table class="table-custom">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Filename</th>
                            <th>Language</th>
                            <th>Date</th>
                            <th>Vulnerabilities</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.scans.map(scan => this.renderScanRow(scan)).join('')}
                    </tbody>
                </table>
            </div>
        `;

        container.innerHTML = table;
    }

    /**
     * Render scan table row
     */
    renderScanRow(scan) {
        // API returns: scan_id, language, created_at, total_issues, high, medium, low, filename, status
        const scanId = scan.scan_id || scan.id;
        const filename = scan.filename || `code.${scan.language || 'py'}`;
        const scanStatus = scan.status || 'Completed';

        const statusClass = {
            'Completed': 'success',
            'completed': 'success',
            'pending': 'warning',
            'failed': 'danger',
            'scanning': 'info'
        }[scanStatus] || 'success';

        const badges = [];
        if (scan.high > 0) badges.push(`<span class="badge-high">${scan.high}</span>`);
        if (scan.medium > 0) badges.push(`<span class="badge-medium">${scan.medium}</span>`);
        if (scan.low > 0) badges.push(`<span class="badge-low">${scan.low}</span>`);

        return `
            <tr>
                <td>#${scanId}</td>
                <td><code>${this.escapeHTML(filename)}</code></td>
                <td>${this.escapeHTML(scan.language || 'Unknown')}</td>
                <td>${this.escapeHTML(this.formatDate(scan.created_at))}</td>
                <td>${badges.join(' ') || '<span style="opacity:0.5">—</span>'}</td>
                <td><span class="status-badge ${statusClass}">${this.escapeHTML(scanStatus)}</span></td>
                <td>
                    <a href="results.html?id=${scanId}" style="color: var(--color-neon-blue); margin-right: 1rem;">View</a>
                    <button class="btn-sm btn-danger-sm" onclick="window.scansModule.deleteScan(${scanId})">Delete</button>
                </td>
            </tr>
        `;
    }

    /**
     * Start live monitoring
     */
    startLiveMonitoring() {
        this.stopLiveMonitoring();
        
        // Initial load - use recent scans from already loaded data
        this.renderLiveMonitor();
        
        // Note: Real-time polling disabled since /api/scans/live endpoint doesn't exist
        // Live monitor will show most recent scans from the main scans list
    }

    /**
     * Stop live monitoring
     */
    stopLiveMonitoring() {
        if (this.liveMonitorInterval) {
            clearInterval(this.liveMonitorInterval);
            this.liveMonitorInterval = null;
        }
    }

    /**
     * Load live scans - Uses recent scans from main list
     */
    async loadLiveScans() {
        // Use recent completed scans from the main scans list
        // This avoids 404 errors from polling non-existent /api/scans/live
        this.renderLiveMonitor();
    }

    /**
     * Render live monitor
     */
    renderLiveMonitor() {
        const container = document.getElementById('liveScansContainer');
        const recentContainer = document.getElementById('recentScansActivity');
        
        if (!container) {
            console.warn('Live scans container not found');
            return;
        }

        // Use recent scans from main scans list (last 5 completed)
        const recentScans = this.scans
            .filter(scan => scan.scan_id) // Ensure valid scan
            .slice(0, 5);

        if (recentScans.length === 0) {
            container.innerHTML = `
                <div class="text-center py-5">
                    <div style="font-size: 3rem; margin-bottom: 1rem;">🔍</div>
                    <h4 style="font-weight: 600; margin-bottom: 0.5rem;">No Scan History</h4>
                    <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">Start your first security scan to see activity here</p>
                    <a href="scan.html" class="btn-primary-custom" style="text-decoration: none;">Start New Scan</a>
                </div>
            `;
        } else {
            // Show recent scan statistics
            container.innerHTML = `
                <div class="row g-4">
                    <div class="col-12">
                        <div class="glass-panel p-4">
                            <h5 style="margin-bottom: 1.5rem; font-weight: 600;">Recent Scan Activity</h5>
                            <div class="table-container">
                                <table class="table-custom">
                                    <thead>
                                        <tr>
                                            <th>Scan ID</th>
                                            <th>Language</th>
                                            <th>Date</th>
                                            <th>Critical</th>
                                            <th>High</th>
                                            <th>Medium</th>
                                            <th>Low</th>
                                            <th>Total</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${recentScans.map(scan => `
                                            <tr>
                                                <td><strong>#${scan.scan_id}</strong></td>
                                                <td><span class="badge" style="background: rgba(0,200,255,0.2); color: #00c8ff; padding: 0.25rem 0.75rem; border-radius: 4px;">${this.escapeHTML(scan.language || 'N/A')}</span></td>
                                                <td>${this.formatDate(scan.created_at)}</td>
                                                <td><span class="badge-high">${scan.high || 0}</span></td>
                                                <td><span class="badge-high">${scan.high || 0}</span></td>
                                                <td><span class="badge-medium">${scan.medium || 0}</span></td>
                                                <td><span class="badge-low">${scan.low || 0}</span></td>
                                                <td><strong>${scan.total_issues || 0}</strong></td>
                                                <td><a href="results.html?id=${scan.scan_id}" class="btn-sm" style="color: var(--metric-blue); text-decoration: none; font-weight: 600;">View →</a></td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
        
        // Render recent activity in sidebar
        if (recentContainer) {
            this.renderRecentActivity(recentContainer);
        }
    }

    /**
     * Render recent scan activity
     */
    renderRecentActivity(container) {
        // Get recent completed scans (last 5)
        const recentScans = this.scans
            .filter(scan => scan.status === 'completed')
            .sort((a, b) => new Date(b.completed_at || b.created_at) - new Date(a.completed_at || a.created_at))
            .slice(0, 5);
        
        if (recentScans.length === 0) {
            container.innerHTML = `
                <p class="text-center py-4" style="color: var(--text-secondary);">No recent scan activity</p>
            `;
            return;
        }
        
        container.innerHTML = `
            <div class="list-group" style="background: transparent; border: none;">
                ${recentScans.map(scan => `
                    <div class="list-group-item" style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.1); margin-bottom: 0.75rem; border-radius: 8px; padding: 1rem;">
                        <div class="d-flex justify-content-between align-items-start">
                            <div style="flex: 1;">
                                <h6 style="margin: 0 0 0.25rem 0; font-weight: 600;">${this.escapeHTML(scan.filename)}</h6>
                                <p style="margin: 0; font-size: 0.85rem; color: var(--text-secondary);">
                                    ${scan.vulnerabilities_count || 0} vulnerabilities found
                                    <span style="margin-left: 1rem; opacity: 0.6;">${this.formatDate(scan.completed_at || scan.created_at)}</span>
                                </p>
                            </div>
                            <a href="results.html?id=${scan.id}" class="btn-sm btn-primary-sm" style="text-decoration: none; white-space: nowrap;">View Report</a>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * Render live scan card
     */
    renderLiveScanCard(scan) {
        const progress = scan.progress || 0;
        const progressColor = progress < 30 ? 'var(--color-danger)' : 
                             progress < 70 ? 'var(--color-warning)' : 
                             'var(--color-success)';

        return `
            <div class="col-md-6 col-lg-4">
                <div class="card-custom">
                    <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                        <div>
                            <h5 style="margin: 0; font-weight: 600;">${this.escapeHTML(scan.filename)}</h5>
                            <p style="margin: 0.25rem 0 0 0; font-size: 0.85rem; opacity: 0.7;">${this.escapeHTML(scan.language || 'Unknown')}</p>
                        </div>
                        <span class="status-badge info">Scanning</span>
                    </div>
                    
                    <!-- Progress Bar -->
                    <div style="margin-bottom: 1rem;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                            <span style="font-size: 0.9rem;">Progress</span>
                            <span style="font-weight: 600;" id="progress-${scan.id}">${progress}%</span>
                        </div>
                        <div style="background: rgba(255,255,255,0.1); height: 8px; border-radius: 4px; overflow: hidden;">
                            <div id="progressBar-${scan.id}" style="background: ${progressColor}; height: 100%; width: ${progress}%; transition: width 0.3s;"></div>
                        </div>
                    </div>
                    
                    <!-- Current Stats -->
                    <div style="display: flex; gap: 1rem; font-size: 0.9rem;">
                        <div>
                            <span style="opacity: 0.7;">Found:</span>
                            <strong id="foundCount-${scan.id}">${scan.vulnerabilities_found || 0}</strong>
                        </div>
                        <div>
                            <span style="opacity: 0.7;">Lines:</span>
                            <strong>${scan.lines_scanned || 0}/${scan.total_lines || 0}</strong>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Load scan progress
     */
    async loadScanProgress(scanId) {
        try {
            const progress = await window.api.apiGET(`/api/scans/progress/${scanId}`, { 
                skipLoading: true,
                cache: false 
            });
            
            // Update progress bar
            const progressText = document.getElementById(`progress-${scanId}`);
            const progressBar = document.getElementById(`progressBar-${scanId}`);
            const foundCount = document.getElementById(`foundCount-${scanId}`);
            
            if (progressText) progressText.textContent = `${progress.progress || 0}%`;
            if (progressBar) progressBar.style.width = `${progress.progress || 0}%`;
            if (foundCount) foundCount.textContent = progress.vulnerabilities_found || 0;
            
        } catch (error) {
            console.error('Progress load error:', error);
        }
    }

    /**
     * Render vulnerability feed
     */
    renderVulnerabilityFeed() {
        const feed = [];
        
        this.liveScans.forEach(scan => {
            if (scan.recent_vulnerabilities) {
                scan.recent_vulnerabilities.forEach(vuln => {
                    feed.push({
                        scanId: scan.id,
                        filename: scan.filename,
                        ...vuln
                    });
                });
            }
        });

        if (feed.length === 0) {
            return '<p class="text-center text-muted-custom py-4">No vulnerabilities detected yet...</p>';
        }

        return feed.map(item => {
            const severityColor = {
                'high': 'var(--color-danger)',
                'medium': 'var(--color-warning)',
                'low': 'var(--color-success)'
            }[item.severity] || 'var(--color-text-light)';

            return `
                <div style="padding: 1rem; border-bottom: 1px solid rgba(255,255,255,0.05); display: flex; align-items: start; gap: 1rem;">
                    <div style="width: 8px; height: 8px; background: ${severityColor}; border-radius: 50%; margin-top: 0.5rem; flex-shrink: 0;"></div>
                    <div style="flex: 1;">
                        <div style="font-weight: 500;">${this.escapeHTML(item.type || 'Unknown Vulnerability')}</div>
                        <div style="font-size: 0.85rem; opacity: 0.7; margin-top: 0.25rem;">
                            ${this.escapeHTML(item.filename)} - Line ${item.line || 'N/A'}
                        </div>
                    </div>
                    <span class="badge-${item.severity}" style="flex-shrink: 0;">${this.escapeHTML(item.severity).toUpperCase()}</span>
                </div>
            `;
        }).join('');
    }

    /**
     * Delete scan
     */
    async deleteScan(scanId) {
        if (!confirm('Are you sure you want to delete this scan? This action cannot be undone.')) {
            return;
        }

        try {
            await window.api.apiDELETE(`/api/results/${scanId}`);
            this.showSuccess('Scan deleted successfully');
            await this.loadScans();
            
        } catch (error) {
            this.showError(error.message || 'Failed to delete scan');
        }
    }

    /**
     * Format date
     */
    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /**
     * Show success notification
     */
    showSuccess(message) {
        if (window.showToast) {
            window.showToast(message, 'success');
        } else {
            alert(message);
        }
    }

    /**
     * Show error notification
     */
    showError(message) {
        if (window.showToast) {
            window.showToast(message, 'error');
        } else {
            alert(message);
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
window.ScansManagementModule = ScansManagementModule;
