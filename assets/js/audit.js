/**
 * SecureCode AI - Audit Logs Module
 * Comprehensive Activity Tracking & Compliance
 * 
 * Features:
 * - Complete system audit trail
 * - User activity monitoring
 * - Filterable logs
 * - Pagination support
 * - Export capabilities
 */

class AuditLogsModule {
    constructor() {
        this.logs = [];
        this.currentPage = 1;
        this.pageSize = 50;
        this.totalLogs = 0;
        this.filters = {
            action: '',
            actor: '',
            startDate: '',
            endDate: ''
        };
        this.isActive = false;
    }

    /**
     * Initialize audit logs
     */
    async init() {
        if (this.isActive) return;
        
        this.isActive = true;
        await this.loadLogs();
        this.attachEventListeners();
    }

    /**
     * Cleanup module
     */
    cleanup() {
        this.isActive = false;
        this.logs = [];
        this.currentPage = 1;
    }

    /**
     * Load audit logs
     */
    async loadLogs() {
        try {
            const params = new URLSearchParams({
                page: this.currentPage,
                page_size: this.pageSize,
                ...this.filters
            });

            const response = await window.api.apiGET(`/api/admin/audit-logs?${params}`, {
                silentErrors: true // Don't log errors if endpoint doesn't exist yet
            });
            
            this.logs = response.logs || response.data || response || [];
            this.totalLogs = response.total || this.logs.length;
            
            this.renderAuditSection();
            
        } catch (error) {
            // Silently handle 404 - audit logs endpoint may not exist yet
            if (!error.message.includes('404') && !error.message.includes('not found')) {
                console.error('Audit logs load error:', error);
            }
            // Show empty state
            this.logs = [];
            this.totalLogs = 0;
            this.renderAuditSection();
        }
    }

    /**
     * Render audit logs section
     */
    renderAuditSection() {
        const section = document.getElementById('audit-logsSection');
        if (!section) {
            // Create section in sidebar if it doesn't exist
            this.addAuditLogsSidebarItem();
            return;
        }

        const totalPages = Math.ceil(this.totalLogs / this.pageSize);

        section.innerHTML = `
            <div class="mb-5">
                <h1 style="font-size: 2.5rem; font-weight: 700; margin-bottom: 0.75rem;">Audit Logs</h1>
                <p class="text-muted-custom" style="font-size: 1.05rem;">Complete system activity trail and compliance monitoring</p>
            </div>

            <!-- Stats -->
            <div class="row g-4 mb-4">
                <div class="col-md-3">
                    <div class="card-custom">
                        <div style="font-size: 0.85rem; opacity: 0.7; margin-bottom: 0.5rem;">Total Events</div>
                        <div style="font-size: 2rem; font-weight: 700; color: var(--color-neon-blue);">${this.totalLogs.toLocaleString()}</div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card-custom">
                        <div style="font-size: 0.85rem; opacity: 0.7; margin-bottom: 0.5rem;">Today's Events</div>
                        <div style="font-size: 2rem; font-weight: 700; color: var(--color-success);">${this.getTodayCount()}</div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card-custom">
                        <div style="font-size: 0.85rem; opacity: 0.7; margin-bottom: 0.5rem;">Active Users</div>
                        <div style="font-size: 2rem; font-weight: 700; color: var(--color-purple);">${this.getUniqueActors()}</div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card-custom">
                        <div style="font-size: 0.85rem; opacity: 0.7; margin-bottom: 0.5rem;">Failed Actions</div>
                        <div style="font-size: 2rem; font-weight: 700; color: var(--color-danger);">${this.getFailedCount()}</div>
                    </div>
                </div>
            </div>

            <!-- Filters -->
            <div class="card-custom mb-4">
                <h4 class="mb-3">Filters</h4>
                <div class="row g-3">
                    <div class="col-md-3">
                        <label class="form-label" style="font-size: 0.9rem;">Action Type</label>
                        <select class="form-control" id="filterAction" style="background: var(--color-navy); border: 1px solid var(--color-border); color: var(--color-text-light);">
                            <option value="">All Actions</option>
                            <option value="login">Login</option>
                            <option value="logout">Logout</option>
                            <option value="scan">Scan</option>
                            <option value="user_created">User Created</option>
                            <option value="user_deleted">User Deleted</option>
                            <option value="settings_changed">Settings Changed</option>
                        </select>
                    </div>
                    <div class="col-md-3">
                        <label class="form-label" style="font-size: 0.9rem;">User</label>
                        <input type="text" class="form-control" id="filterActor" placeholder="Enter username" style="background: var(--color-navy); border: 1px solid var(--color-border); color: var(--color-text-light);">
                    </div>
                    <div class="col-md-2">
                        <label class="form-label" style="font-size: 0.9rem;">Start Date</label>
                        <input type="date" class="form-control" id="filterStartDate" style="background: var(--color-navy); border: 1px solid var(--color-border); color: var(--color-text-light);">
                    </div>
                    <div class="col-md-2">
                        <label class="form-label" style="font-size: 0.9rem;">End Date</label>
                        <input type="date" class="form-control" id="filterEndDate" style="background: var(--color-navy); border: 1px solid var(--color-border); color: var(--color-text-light);">
                    </div>
                    <div class="col-md-2 d-flex align-items-end gap-2">
                        <button class="btn-primary-custom" onclick="window.auditModule.applyFilters()" style="flex: 1;">Apply</button>
                        <button class="btn-secondary-custom" onclick="window.auditModule.resetFilters()">Reset</button>
                    </div>
                </div>
            </div>

            <!-- Logs Table -->
            <div class="card-custom">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                    <h4 style="margin: 0;">Activity Log</h4>
                    <button class="btn-secondary-custom" onclick="window.auditModule.exportLogs()">📥 Export CSV</button>
                </div>
                
                <div class="table-container">
                    <table class="table-custom">
                        <thead>
                            <tr>
                                <th>Timestamp</th>
                                <th>Actor</th>
                                <th>Action</th>
                                <th>Target</th>
                                <th>IP Address</th>
                                <th>Status</th>
                                <th>Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${this.logs.length > 0 ? this.logs.map(log => this.renderLogRow(log)).join('') : '<tr><td colspan="7" class="text-center" style="padding: 3rem; opacity: 0.6;">No audit logs found</td></tr>'}
                        </tbody>
                    </table>
                </div>

                <!-- Pagination -->
                ${totalPages > 1 ? this.renderPagination(totalPages) : ''}
            </div>
        `;
    }

    /**
     * Render log table row
     */
    renderLogRow(log) {
        const statusClass = log.status === 'success' ? 'success' : 'danger';
        const actionIcon = this.getActionIcon(log.action);

        return `
            <tr>
                <td style="white-space: nowrap;">${this.escapeHTML(this.formatDateTime(log.timestamp))}</td>
                <td><strong>${this.escapeHTML(log.actor || 'System')}</strong></td>
                <td>
                    <span style="display: inline-flex; align-items: center; gap: 0.5rem;">
                        ${actionIcon} ${this.escapeHTML(log.action)}
                    </span>
                </td>
                <td>${this.escapeHTML(log.target || '-')}</td>
                <td><code>${this.escapeHTML(log.ip_address || 'N/A')}</code></td>
                <td><span class="status-badge ${statusClass}">${this.escapeHTML(log.status || 'unknown')}</span></td>
                <td>
                    ${log.details ? `<button class="btn-sm btn-info-sm" onclick="window.auditModule.showLogDetails(${log.id})">View</button>` : '-'}
                </td>
            </tr>
        `;
    }

    /**
     * Get action icon
     */
    getActionIcon(action) {
        const icons = {
            'login': '🔑',
            'logout': '🚪',
            'scan': '🔍',
            'user_created': '👤',
            'user_deleted': '🗑️',
            'user_restricted': '⚠️',
            'settings_changed': '⚙️',
            'vulnerability_added': '🛡️',
            'scan_deleted': '❌'
        };
        return icons[action] || '📌';
    }

    /**
     * Render pagination
     */
    renderPagination(totalPages) {
        const pages = [];
        const maxPages = 5;
        let startPage = Math.max(1, this.currentPage - Math.floor(maxPages / 2));
        let endPage = Math.min(totalPages, startPage + maxPages - 1);

        if (endPage - startPage < maxPages - 1) {
            startPage = Math.max(1, endPage - maxPages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }

        return `
            <div style="display: flex; justify-content: center; align-items: center; gap: 0.5rem; margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid rgba(255,255,255,0.05);">
                <button class="btn-secondary-custom" onclick="window.auditModule.goToPage(${this.currentPage - 1})" ${this.currentPage === 1 ? 'disabled' : ''}>Previous</button>
                ${pages.map(page => `
                    <button class="btn-${page === this.currentPage ? 'primary' : 'secondary'}-custom" onclick="window.auditModule.goToPage(${page})">${page}</button>
                `).join('')}
                <button class="btn-secondary-custom" onclick="window.auditModule.goToPage(${this.currentPage + 1})" ${this.currentPage === totalPages ? 'disabled' : ''}>Next</button>
            </div>
        `;
    }

    /**
     * Go to page
     */
    async goToPage(page) {
        this.currentPage = page;
        await this.loadLogs();
    }

    /**
     * Apply filters
     */
    async applyFilters() {
        this.filters.action = document.getElementById('filterAction')?.value || '';
        this.filters.actor = document.getElementById('filterActor')?.value || '';
        this.filters.startDate = document.getElementById('filterStartDate')?.value || '';
        this.filters.endDate = document.getElementById('filterEndDate')?.value || '';
        
        this.currentPage = 1;
        await this.loadLogs();
    }

    /**
     * Reset filters
     */
    async resetFilters() {
        this.filters = {
            action: '',
            actor: '',
            startDate: '',
            endDate: ''
        };
        
        const filterAction = document.getElementById('filterAction');
        const filterActor = document.getElementById('filterActor');
        const filterStartDate = document.getElementById('filterStartDate');
        const filterEndDate = document.getElementById('filterEndDate');
        
        if (filterAction) filterAction.value = '';
        if (filterActor) filterActor.value = '';
        if (filterStartDate) filterStartDate.value = '';
        if (filterEndDate) filterEndDate.value = '';
        
        this.currentPage = 1;
        await this.loadLogs();
    }

    /**
     * Export logs to CSV
     */
    exportLogs() {
        const csv = this.generateCSV();
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }

    /**
     * Generate CSV
     */
    generateCSV() {
        const headers = ['Timestamp', 'Actor', 'Action', 'Target', 'IP Address', 'Status'];
        const rows = this.logs.map(log => [
            this.formatDateTime(log.timestamp),
            log.actor || 'System',
            log.action,
            log.target || '',
            log.ip_address || '',
            log.status || ''
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        return csvContent;
    }

    /**
     * Show log details
     */
    showLogDetails(logId) {
        const log = this.logs.find(l => l.id === logId);
        if (!log || !log.details) return;

        alert(`Details:\n\n${JSON.stringify(log.details, null, 2)}`);
    }

    /**
     * Get today's count
     */
    getTodayCount() {
        const today = new Date().toDateString();
        return this.logs.filter(log => {
            const logDate = new Date(log.timestamp).toDateString();
            return logDate === today;
        }).length;
    }

    /**
     * Get unique actors
     */
    getUniqueActors() {
        return new Set(this.logs.map(log => log.actor).filter(Boolean)).size;
    }

    /**
     * Get failed count
     */
    getFailedCount() {
        return this.logs.filter(log => log.status === 'failed' || log.status === 'error').length;
    }

    /**
     * Format date time
     */
    formatDateTime(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    /**
     * Add audit logs sidebar item
     */
    addAuditLogsSidebarItem() {
        const menu = document.getElementById('adminMenu');
        if (!menu || document.querySelector('[data-section="audit-logs"]')) return;

        const item = document.createElement('li');
        item.style.marginBottom = '0.5rem';
        item.innerHTML = `
            <a href="#" data-section="audit-logs" style="display: block; padding: 0.75rem 1rem; border-radius: 8px; color: var(--color-text-light); transition: all 0.2s;">
                📋 Audit Logs
            </a>
        `;
        
        const settingsItem = menu.querySelector('[data-section="settings"]')?.parentElement;
        if (settingsItem) {
            menu.insertBefore(item, settingsItem);
        } else {
            menu.appendChild(item);
        }
    }

    /**
     * Attach event listeners
     */
    attachEventListeners() {
        // Event listeners are handled via onclick in HTML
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
window.AuditLogsModule = AuditLogsModule;
