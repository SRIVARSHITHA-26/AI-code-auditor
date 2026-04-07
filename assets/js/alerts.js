/**
 * SecureCode AI - Alerts System Module
 * Smart Notification & Alert Management
 * 
 * Features:
 * - Top navbar notification bell
 * - Real-time alert loading
 * - Unread counter badge
 * - Auto-refresh alerts
 * - Mark as read functionality
 */

class AlertsSystemModule {
    constructor() {
        this.alerts = [];
        this.unreadCount = 0;
        this.isActive = false;
        this.refreshInterval = null;
        this.refreshRate = 30000; // 30 seconds
    }

    /**
     * Initialize alerts system
     */
    async init() {
        if (this.isActive) return;
        
        this.isActive = true;
        this.createNotificationBell();
        await this.loadAlerts();
        this.startAutoRefresh();
    }

    /**
     * Cleanup module
     */
    cleanup() {
        this.isActive = false;
        this.stopAutoRefresh();
        this.alerts = [];
        this.unreadCount = 0;
    }

    /**
     * Create notification bell in navbar
     */
    createNotificationBell() {
        // Check if already exists
        if (document.getElementById('notificationBell')) return;

        const navbar = document.querySelector('.navbar-nav.ms-auto');
        if (!navbar) return;

        const bellItem = document.createElement('li');
        bellItem.className = 'nav-item dropdown';
        bellItem.innerHTML = `
            <a class="nav-link position-relative" href="#" id="notificationBell" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                <span style="font-size: 1.25rem;">🔔</span>
                <span class="notification-badge" id="notificationBadge" style="display: none; position: absolute; top: 5px; right: -5px; background: var(--color-danger); color: white; border-radius: 50%; width: 20px; height: 20px; font-size: 0.7rem; display: flex; align-items: center; justify-content: center; font-weight: 600;"></span>
            </a>
            <div class="dropdown-menu dropdown-menu-end" id="notificationDropdown" style="width: 350px; max-height: 500px; overflow-y: auto; background: var(--color-dark-panel); border: 1px solid var(--color-border); padding: 0;">
                <div style="padding: 1rem; border-bottom: 1px solid var(--color-border); display: flex; justify-content: space-between; align-items: center;">
                    <h6 style="margin: 0; font-weight: 600;">Notifications</h6>
                    <button class="btn-sm btn-primary-sm" onclick="window.alertsModule.markAllAsRead()" style="font-size: 0.75rem;">Mark All Read</button>
                </div>
                <div id="alertsList" style="max-height: 400px; overflow-y: auto;">
                    <p style="padding: 2rem; text-align: center; opacity: 0.6;">Loading alerts...</p>
                </div>
            </div>
        `;

        navbar.insertBefore(bellItem, navbar.firstChild);
    }

    /**
     * Load alerts
     */
    async loadAlerts() {
        try {
            const response = await window.api.apiGET('/api/alerts', { 
                cache: false,
                skipLoading: true,
                silentErrors: true  // Don't log 404 errors for optional alerts endpoint
            });
            
            this.alerts = response.alerts || response || [];
            this.updateUnreadCount();
            this.renderAlertsList();
            this.updateBadge();
            
        } catch (error) {
            // Silently handle 404 - alerts endpoint may not be implemented yet
            if (error.message.includes('404') || error.message.includes('not found') || error.message.includes('Resource not found')) {
                // Don't log anything - this is expected when alerts endpoint doesn't exist
                this.alerts = [];
                this.updateUnreadCount();
                this.renderAlertsList();
                this.updateBadge();
            } else {
                console.error('❌ Alerts load error:', error);
                throw error; // Re-throw unexpected errors
            }
        }
    }

    /**
     * Update unread count
     */
    updateUnreadCount() {
        this.unreadCount = this.alerts.filter(alert => !alert.read).length;
    }

    /**
     * Update notification badge
     */
    updateBadge() {
        const badge = document.getElementById('notificationBadge');
        if (!badge) return;

        if (this.unreadCount > 0) {
            badge.textContent = this.unreadCount > 99 ? '99+' : this.unreadCount;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    }

    /**
     * Render alerts list
     */
    renderAlertsList() {
        const container = document.getElementById('alertsList');
        if (!container) return;

        if (this.alerts.length === 0) {
            container.innerHTML = '<p style="padding: 2rem; text-align: center; opacity: 0.6;">No notifications</p>';
            return;
        }

        container.innerHTML = this.alerts.map(alert => this.renderAlertItem(alert)).join('');
    }

    /**
     * Render alert item
     */
    renderAlertItem(alert) {
        const typeIcons = {
            'critical': '🔴',
            'warning': '⚠️',
            'info': 'ℹ️',
            'success': '✅',
            'security': '🛡️'
        };

        const icon = typeIcons[alert.type] || '📌';
        const unreadStyle = !alert.read ? 'background: rgba(0, 200, 255, 0.05);' : '';

        return `
            <div class="alert-item" onclick="window.alertsModule.markAsRead(${alert.id})" style="padding: 1rem; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer; transition: background 0.2s; ${unreadStyle}" onmouseover="this.style.background='rgba(0, 200, 255, 0.1)'" onmouseout="this.style.background='${unreadStyle}'">
                <div style="display: flex; gap: 0.75rem;">
                    <div style="font-size: 1.5rem; flex-shrink: 0;">${icon}</div>
                    <div style="flex: 1;">
                        <div style="font-weight: 600; margin-bottom: 0.25rem; ${!alert.read ? 'color: var(--color-neon-blue);' : ''}">${this.escapeHTML(alert.title)}</div>
                        <div style="font-size: 0.85rem; opacity: 0.8; line-height: 1.4;">${this.escapeHTML(alert.message)}</div>
                        <div style="font-size: 0.75rem; opacity: 0.5; margin-top: 0.5rem;">${this.escapeHTML(this.formatTimeAgo(alert.created_at))}</div>
                    </div>
                    ${!alert.read ? '<div style="width: 8px; height: 8px; background: var(--color-neon-blue); border-radius: 50%; flex-shrink: 0; margin-top: 0.5rem;"></div>' : ''}
                </div>
            </div>
        `;
    }

    /**
     * Mark alert as read
     */
    async markAsRead(alertId) {
        try {
            await window.api.apiPUT(`/api/alerts/${alertId}/read`, { read: true });
            
            // Update local state
            const alert = this.alerts.find(a => a.id === alertId);
            if (alert) {
                alert.read = true;
            }
            
            this.updateUnreadCount();
            this.renderAlertsList();
            this.updateBadge();
            
        } catch (error) {
            console.error('Mark as read error:', error);
        }
    }

    /**
     * Mark all alerts as read
     */
    async markAllAsRead() {
        try {
            // Mark all unread alerts
            const unreadAlerts = this.alerts.filter(a => !a.read);
            
            await Promise.all(
                unreadAlerts.map(alert => 
                    window.api.apiPUT(`/api/alerts/${alert.id}/read`, { read: true })
                )
            );
            
            // Update local state
            this.alerts.forEach(alert => alert.read = true);
            
            this.updateUnreadCount();
            this.renderAlertsList();
            this.updateBadge();
            
            this.showSuccess('All notifications marked as read');
            
        } catch (error) {
            console.error('Mark all as read error:', error);
            this.showError('Failed to mark all as read');
        }
    }

    /**
     * Render alerts section page
     */
    renderAlertsSection() {
        const section = document.getElementById('alertsSection');
        if (!section) return;

        const criticalAlerts = this.alerts.filter(a => a.type === 'critical');
        const warningAlerts = this.alerts.filter(a => a.type === 'warning');
        const infoAlerts = this.alerts.filter(a => a.type === 'info');

        section.innerHTML = `
            <div class="mb-5">
                <h1 style="font-size: 2.5rem; font-weight: 700; margin-bottom: 0.75rem;">System Alerts</h1>
                <p class="text-muted-custom" style="font-size: 1.05rem;">Monitor critical events and notifications</p>
            </div>

            <!-- Stats -->
            <div class="row g-4 mb-4">
                <div class="col-md-4">
                    <div class="card-custom text-center">
                        <div style="font-size: 2rem; margin-bottom: 0.5rem;">🔴</div>
                        <h3 style="color: var(--color-danger); font-size: 2rem; margin-bottom: 0.25rem;">${criticalAlerts.length}</h3>
                        <p style="margin: 0; opacity: 0.8;">Critical Alerts</p>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card-custom text-center">
                        <div style="font-size: 2rem; margin-bottom: 0.5rem;">⚠️</div>
                        <h3 style="color: var(--color-warning); font-size: 2rem; margin-bottom: 0.25rem;">${warningAlerts.length}</h3>
                        <p style="margin: 0; opacity: 0.8;">Warnings</p>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card-custom text-center">
                        <div style="font-size: 2rem; margin-bottom: 0.5rem;">ℹ️</div>
                        <h3 style="color: var(--color-neon-blue); font-size: 2rem; margin-bottom: 0.25rem;">${infoAlerts.length}</h3>
                        <p style="margin: 0; opacity: 0.8;">Info</p>
                    </div>
                </div>
            </div>

            <!-- Alerts List -->
            <div class="card-custom">
                <h4 class="mb-4">All Alerts</h4>
                <div id="alertsFullList">
                    ${this.alerts.map(alert => this.renderFullAlertCard(alert)).join('')}
                </div>
            </div>
        `;
    }

    /**
     * Render full alert card
     */
    renderFullAlertCard(alert) {
        const typeClass = {
            'critical': 'danger',
            'warning': 'warning',
            'info': 'info',
            'success': 'success'
        }[alert.type] || 'info';

        const typeIcons = {
            'critical': '🔴',
            'warning': '⚠️',
            'info': 'ℹ️',
            'success': '✅'
        };

        return `
            <div class="alert-custom ${typeClass} mb-3">
                <span style="font-size: 1.25rem;">${typeIcons[alert.type] || '📌'}</span>
                <div style="flex: 1;">
                    <strong>${this.escapeHTML(alert.title)}</strong>
                    <div style="margin-top: 0.25rem;">${this.escapeHTML(alert.message)}</div>
                    <div style="font-size: 0.85rem; opacity: 0.7; margin-top: 0.5rem;">
                        ${this.escapeHTML(this.formatTimeAgo(alert.created_at))}
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Start auto-refresh
     */
    startAutoRefresh() {
        this.stopAutoRefresh();
        
        this.refreshInterval = setInterval(() => {
            if (this.isActive) {
                this.loadAlerts();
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
     * Format time ago
     */
    formatTimeAgo(dateString) {
        if (!dateString) return 'N/A';
        
        const date = new Date(dateString);
        const now = new Date();
        const seconds = Math.floor((now - date) / 1000);

        if (seconds < 60) return 'Just now';
        if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
        return `${Math.floor(seconds / 86400)} days ago`;
    }

    /**
     * Show success notification
     */
    showSuccess(message) {
        if (window.showToast) {
            window.showToast(message, 'success');
        }
    }

    /**
     * Show error notification
     */
    showError(message) {
        if (window.showToast) {
            window.showToast(message, 'error');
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
window.AlertsSystemModule = AlertsSystemModule;
