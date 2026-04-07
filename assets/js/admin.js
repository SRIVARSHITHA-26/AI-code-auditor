/**
 * ADMIN.JS - Enterprise Security Command Center
 * SecureCode AI - Admin Dashboard Controller
 * 
 * Features:
 * - Role-based access control
 * - Modular architecture
 * - Real-time monitoring
 * - Lazy loading sections
 * - Security hardening
 * - Complete API integration
 */

// API_BASE_URL is already defined globally in main.js

/**
 * Enterprise Admin Dashboard Controller
 */
class AdminDashboardController {
  constructor() {
    this.currentUser = null;
    this.currentSection = 'dashboard';
    this.modules = {};
    this.activeModule = null;
    this.isInitialized = false;
    this.realtimeRefreshTimer = null;
  }

  /**
   * Initialize admin dashboard
   */
  async init() {
    console.log('� Checking authentication...');
    
    try {
      // CRITICAL: Check authentication FIRST before doing anything
      const isAuthenticated = await this.checkAdminAuth();
      
      if (!isAuthenticated) {
        console.log('❌ Authentication failed - blocking access');
        return; // Stop here - redirect will happen in checkAdminAuth
      }
      
      console.log('✅ Authentication verified - initializing dashboard...');
      
      // Remove auth gate and show content
      this.showAdminContent();
      
      // Initialize API handler
      this.initAPIHandler();
      
      // Initialize modules
      this.initModules();
      
      // Setup UI components
      this.setupLogout();
      this.setupMenuNavigation();
      this.setupLoadingIndicator();
      
      // Setup toast notifications
      this.setupToastNotifications();
      
      // Initialize alerts system (runs globally)
      await this.initAlertsSystem();
      
      // Load dashboard by default
      await this.switchSection('dashboard');

      // Bind real-time admin data (stats, recent scans, users table)
      await this.loadRealtimeAdminData();
      this.startRealtimeRefresh();
      
      this.isInitialized = true;
      console.log('✅ Admin Dashboard initialized successfully');
      
    } catch (error) {
      console.error('❌ Fatal error initializing admin dashboard:', error);
      this.hideAdminContent();
      this.showFatalError('Failed to initialize admin dashboard. Please refresh the page.');
    }
  }

  /**
   * Show admin content after successful authentication
   */
  showAdminContent() {
    const authGate = document.getElementById('authGate');
    const adminContent = document.getElementById('adminContent');
    
    if (authGate) {
      authGate.style.display = 'none';
    }
    
    if (adminContent) {
      adminContent.classList.add('authenticated');
      adminContent.style.display = 'block';
      // Trigger reflow for animation
      setTimeout(() => {
        adminContent.style.opacity = '1';
      }, 10);
    }
  }

  /**
   * Hide admin content (security)
   */
  hideAdminContent() {
    const adminContent = document.getElementById('adminContent');
    if (adminContent) {
      adminContent.style.display = 'none';
      adminContent.classList.remove('authenticated');
    }
  }

  /**
   * Initialize API handler
   */
  initAPIHandler() {
    // API handler is already initialized in api.js
    // Set base URL if needed
    if (window.api) {
      window.api.baseURL = API_BASE_URL;
    }
  }

  /**
   * Initialize all modules
   */
  initModules() {
    console.log('Initializing modules...');
    
    // Create module instances
    this.modules = {
      dashboard: new window.DashboardModule(),
      users: new window.UserManagementModule(),
      scans: new window.ScansManagementModule(),
      'live-monitor': new window.ScansManagementModule(), // Use scans module for live monitoring
      vulnerabilities: new window.VulnerabilityIntelligenceModule(),
      analytics: new window.AnalyticsModule(),
      'audit-logs': new window.AuditLogsModule()
    };
    
    // Expose modules globally for onclick handlers
    window.dashboardModule = this.modules.dashboard;
    window.userModule = this.modules.users;
    window.scansModule = this.modules.scans;
    window.liveMonitorModule = this.modules['live-monitor']; // Expose live-monitor module
    window.vulnModule = this.modules.vulnerabilities;
    window.analyticsModule = this.modules.analytics;
    window.auditModule = this.modules['audit-logs'];
    
    console.log('Modules initialized:', Object.keys(this.modules));
  }

  /**
   * Initialize alerts system (runs globally)
   */
  async initAlertsSystem() {
    try {
      const alertsModule = new window.AlertsSystemModule();
      window.alertsModule = alertsModule;
      await alertsModule.init();
      console.log('✅ Alerts system initialized');
    } catch (error) {
      // Silently handle alerts system errors - it's an optional feature
      console.log('ℹ️ Alerts system not available - continuing without notifications');
      // Create a dummy alerts module so other code doesn't break
      window.alertsModule = {
        alerts: [],
        unreadCount: 0,
        loadAlerts: () => Promise.resolve(),
        markAllAsRead: () => {},
        init: () => Promise.resolve(),
        cleanup: () => {}
      };
    }
  }

  /**
   * Check admin authentication and load user data
   */
  async checkAdminAuth() {
    console.log('🔐 Checking admin authentication...');
    
    // IMMEDIATE CHECK: If no basic auth data, redirect immediately
    const isAdminLoggedIn = localStorage.getItem('isAdminLoggedIn');
    const adminUserId = localStorage.getItem('adminUserId');
    const userRole = localStorage.getItem('userRole');
    const username = localStorage.getItem('username');
    
    console.log('📋 Current session data:');
    console.log('  - isAdminLoggedIn:', isAdminLoggedIn);
    console.log('  - adminUserId:', adminUserId);
    console.log('  - userRole:', userRole);
    console.log('  - username:', username);
    
    if (isAdminLoggedIn !== 'true' || !adminUserId || userRole !== 'admin') {
      console.error('❌ Admin authentication failed - missing or invalid session data');
      console.error('  - isAdminLoggedIn check:', isAdminLoggedIn === 'true' ? '✅' : '❌', isAdminLoggedIn);
      console.error('  - adminUserId check:', adminUserId ? '✅' : '❌', adminUserId);
      console.error('  - userRole check:', userRole === 'admin' ? '✅' : '❌', userRole);
      this.redirectToLogin('🔒 Admin login required. Please log in with admin credentials.');
      return false;
    }
    
    console.log('✅ Basic session data valid - proceeding with backend verification');
    
    // Check backend connection
    const isBackendConnected = await this.checkBackendConnection();
    if (!isBackendConnected) {
      this.showFatalError('❌ Backend server is not running. Please start the Python backend first.');
      return false;
    }
    
    try {
      // Try to verify with backend
      const user = await window.api.apiGET('/api/admin/me');
      
      if (!user || user.role !== 'admin') {
        console.error('❌ Backend says user is not an admin');
        this.clearAuthData();
        this.redirectToLogin('⛔ Access denied - Admin privileges required');
        return false;
      }
      
      this.currentUser = user;
      console.log('✅ Admin authenticated via backend:', user.username);
      
      // Update UI with user info
      this.updateUserInfo();
      
      return true;
      
    } catch (error) {
      console.warn('⚠️ Backend verification failed, using cached session:', error.message);
      
      // FALLBACK: Allow offline access with valid cached session data
      const username = localStorage.getItem('username');
      
      this.currentUser = {
        id: parseInt(adminUserId),
        username: username || 'Admin',
        email: username ? `${username}@example.com` : 'admin@example.com',
        role: 'admin'
      };
      
      console.log('✅ Using cached admin session:', this.currentUser.username);
      
      // Update UI with cached data
      this.updateUserInfo();
      
      return true;
    }
  }

  /**
   * Check if backend server is running
   */
  async checkBackendConnection() {
    try {
      const response = await fetch(`${API_BASE_URL}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Backend connected:', data.status);
        return true;
      }
      
      console.error('❌ Backend health check failed');
      return false;
      
    } catch (error) {
      console.error('❌ Cannot connect to backend:', error.message);
      return false;
    }
  }

  /**
   * Clear all authentication data
   */
  clearAuthData() {
    localStorage.removeItem('isAdminLoggedIn');
    localStorage.removeItem('adminUserId');
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('username');
    localStorage.removeItem('userId');
    localStorage.removeItem('userRole');
    sessionStorage.clear();
  }

  /**
   * Redirect to login page
   */
  redirectToLogin(message) {
    // Clear any partial auth data
    this.clearAuthData();
    
    // Store redirect message
    if (message) {
      sessionStorage.setItem('loginMessage', message);
    }
    
    // Redirect to login
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 100);
  }

  /**
   * Update user info in UI
   */
  updateUserInfo() {
    if (!this.currentUser) return;
    
    // Update navbar with user info (hide login link, show username)
    const navLoginLink = document.getElementById('navLoginLink');
    const navUserInfo = document.getElementById('navUserInfo');
    const navUsername = document.getElementById('navUsername');
    
    if (navLoginLink) {
      navLoginLink.style.display = 'none';
    }
    
    if (navUserInfo && navUsername) {
      navUserInfo.style.display = 'block';
      navUsername.textContent = this.currentUser.username;
    }
    
    // Update other username displays in the dashboard
    const usernameDisplays = document.querySelectorAll('.admin-username');
    usernameDisplays.forEach(el => {
      el.textContent = this.currentUser.username;
    });
  }



  /**
   * Setup logout button
   */
  setupLogout() {
    const logoutButton = document.getElementById('logoutButton');
    if (logoutButton) {
      logoutButton.addEventListener('click', async (e) => {
        e.preventDefault();
        await this.handleLogout();
      });
    }
  }

  /**
   * Handle secure logout
   */
  async handleLogout() {
    console.log('🚪 Logging out...');
    
    try {
      this.stopRealtimeRefresh();

      // Call backend logout API
      await window.api.apiPOST('/api/auth/logout');
    } catch (error) {
      console.error('Logout API error:', error);
    }
    
    // Clear all authentication data
    this.clearAuthData();
    
    // Clear API cache
    if (window.api) {
      window.api.clearCache();
    }
    
    // Show logout message
    alert('✅ Logged out successfully');
    
    // Redirect to login
    window.location.href = 'login.html';
  }

  /**
   * Setup sidebar menu navigation
   */
  setupMenuNavigation() {
    console.log('Setting up menu navigation');
    const menuLinks = document.querySelectorAll('#adminMenu a[data-section]');
    
    menuLinks.forEach(link => {
      link.addEventListener('click', async (e) => {
        e.preventDefault();
        const section = link.getAttribute('data-section');
        console.log('Menu clicked:', section);
        await this.switchSection(section);
      });
    });
  }

  /**
   * Switch between admin sections with lazy loading
   */
  async switchSection(sectionName) {
    console.log('Switching to section:', sectionName);
    
    // Cleanup previous active module
    if (this.activeModule && this.activeModule !== sectionName) {
      const prevModule = this.modules[this.activeModule];
      if (prevModule && typeof prevModule.cleanup === 'function') {
        prevModule.cleanup();
      }
    }
    
    // Hide all sections
    document.querySelectorAll('.admin-section').forEach(section => {
      section.style.display = 'none';
    });
    
    // Show selected section
    const targetSection = document.getElementById(`${sectionName}Section`);
    if (targetSection) {
      targetSection.style.display = 'block';
      console.log('Section displayed:', sectionName);
    } else {
      console.error('Section not found:', sectionName);
      return;
    }
    
    // Update active menu item
    document.querySelectorAll('#adminMenu a').forEach(link => {
      link.classList.remove('active');
    });
    const activeLink = document.querySelector(`#adminMenu a[data-section="${sectionName}"]`);
    if (activeLink) {
      activeLink.classList.add('active');
    }
    
    // Initialize and load section module
    await this.loadSectionModule(sectionName);

    // Refresh real-time bindings when navigating key sections.
    if (sectionName === 'dashboard' || sectionName === 'users') {
      await this.loadRealtimeAdminData();
    }
    
    this.currentSection = sectionName;
    this.activeModule = sectionName;
  }

  startRealtimeRefresh() {
    this.stopRealtimeRefresh();
    this.realtimeRefreshTimer = setInterval(() => {
      this.loadRealtimeAdminData().catch((error) => {
        console.error('Realtime refresh failed:', error);
      });
    }, 15000);
  }

  stopRealtimeRefresh() {
    if (this.realtimeRefreshTimer) {
      clearInterval(this.realtimeRefreshTimer);
      this.realtimeRefreshTimer = null;
    }
  }

  async loadRealtimeAdminData() {
    if (!window.api) return;

    const [statsResult, scansResult, usersResult] = await Promise.allSettled([
      window.api.apiGET('/api/admin/stats', { cache: false }),
      window.api.apiGET('/api/admin/recent-scans', { cache: false }),
      window.api.apiGET('/api/admin/users', { cache: false })
    ]);

    if (statsResult.status === 'fulfilled') {
      this.bindStats(statsResult.value);
    } else {
      console.error('Failed to fetch admin stats:', statsResult.reason);
      this.showSectionFallback('dashboard', 'Unable to load live dashboard stats.');
    }

    if (scansResult.status === 'fulfilled') {
      this.bindRecentScans(scansResult.value);
    } else {
      console.error('Failed to fetch recent scans:', scansResult.reason);
      this.bindRecentScans([]);
    }

    if (usersResult.status === 'fulfilled') {
      this.bindUsersTable(usersResult.value);
    } else {
      console.error('Failed to fetch users:', usersResult.reason);
      this.bindUsersTable([], true);
    }
  }

  bindStats(stats) {
    const setText = (id, value) => {
      const element = document.getElementById(id);
      if (element) {
        const safeValue = Number.isFinite(value) ? value : 0;
        element.textContent = safeValue.toLocaleString();
      }
    };

    setText('totalUsers', stats.total_users);
    setText('totalScans', stats.total_scans);
    setText('totalVulnerabilities', stats.total_vulnerabilities);
    setText('criticalIssues', stats.high);
  }

  bindRecentScans(scans) {
    const tableBody = document.getElementById('recentScans') || document.getElementById('recentScansTable');
    if (!tableBody) return;

    if (!Array.isArray(scans) || scans.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="6" class="text-center" style="opacity: 0.6;">No recent scans found</td></tr>';
      return;
    }

    tableBody.innerHTML = scans.map((scan) => {
      const language = this.escapeHTML((scan.language || 'unknown').toString());
      const totalIssues = Number.isFinite(scan.total_issues) ? scan.total_issues : 0;
      const timestamp = this.escapeHTML(this.formatDate(scan.timestamp));

      return `
        <tr>
          <td>${timestamp}</td>
          <td><code>${language}</code></td>
          <td>${language}</td>
          <td><span class="badge-low">${totalIssues}</span></td>
          <td><span class="status-badge success">Completed</span></td>
          <td><a href="results.html?id=${scan.id}" style="color: var(--metric-blue); font-weight: 600;">View →</a></td>
        </tr>
      `;
    }).join('');
  }

  bindUsersTable(users, isError = false) {
    const tableBody = document.querySelector('#usersTable tbody');
    if (!tableBody) return;

    if (isError) {
      tableBody.innerHTML = '<tr><td colspan="6" class="text-center" style="opacity: 0.6;">Unable to load users right now</td></tr>';
      return;
    }

    if (!Array.isArray(users) || users.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="6" class="text-center" style="opacity: 0.6;">No users found</td></tr>';
      return;
    }

    tableBody.innerHTML = users.map((user) => {
      const username = this.escapeHTML((user.username || '').toString());
      const email = this.escapeHTML((user.email || '').toString());
      const role = this.escapeHTML((user.role || 'user').toString());
      const status = this.escapeHTML((user.status || 'active').toString());
      const roleBadge = role === 'admin'
        ? '<span class="badge-high">Admin</span>'
        : '<span class="badge-low">User</span>';

      return `
        <tr>
          <td>${user.id}</td>
          <td><strong>${username}</strong></td>
          <td>${email}</td>
          <td>${roleBadge}</td>
          <td><span class="status-badge ${status === 'restricted' ? 'danger' : 'success'}">${this.escapeHTML(status)}</span></td>
          <td><span style="opacity: 0.65;">Managed in Users module</span></td>
        </tr>
      `;
    }).join('');
  }

  showSectionFallback(sectionName, message) {
    const section = document.getElementById(`${sectionName}Section`);
    if (!section) return;

    const existing = section.querySelector('.admin-realtime-fallback');
    if (existing) {
      existing.textContent = message;
      return;
    }

    const fallback = document.createElement('div');
    fallback.className = 'admin-realtime-fallback alert-custom warning mb-3';
    fallback.textContent = message;
    section.prepend(fallback);
  }

  formatDate(timestamp) {
    if (!timestamp) return 'N/A';
    const parsed = new Date(timestamp);
    if (Number.isNaN(parsed.getTime())) return 'N/A';
    return parsed.toLocaleString();
  }

  /**
   * Load section module with lazy initialization
   */
  async loadSectionModule(sectionName) {
    console.log('Loading module for section:', sectionName);
    
    try {
      const module = this.modules[sectionName];
      
      if (!module) {
        console.warn('No module found for section:', sectionName);
        return;
      }
      
      // Initialize module if it has init method
      if (typeof module.init === 'function') {
        await module.init();
      }
      
    } catch (error) {
      console.error(`Error loading ${sectionName} module:`, error);
      this.showError(`Failed to load ${sectionName} section`);
    }
  }

  /**
   * Setup loading indicator
   */
  setupLoadingIndicator() {
    // Create global loading overlay
    let loadingOverlay = document.getElementById('globalLoadingOverlay');
    
    if (!loadingOverlay) {
      loadingOverlay = document.createElement('div');
      loadingOverlay.id = 'globalLoadingOverlay';
      loadingOverlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.7);
        backdrop-filter: blur(4px);
        display: none;
        align-items: center;
        justify-content: center;
        z-index: 9999;
      `;
      loadingOverlay.innerHTML = `
        <div style="background: var(--color-dark-panel); padding: 2rem 3rem; border-radius: 16px; border: 1px solid var(--color-neon-blue); text-align: center;">
          <div class="spinner-border" role="status" style="color: var(--color-neon-blue); width: 3rem; height: 3rem;">
            <span class="visually-hidden">Loading...</span>
          </div>
          <div style="margin-top: 1rem; color: var(--color-neon-blue); font-weight: 600;">Loading...</div>
        </div>
      `;
      document.body.appendChild(loadingOverlay);
    }
    
    // Register loading callback with API handler
    if (window.api) {
      window.api.onLoadingChange((isLoading) => {
        loadingOverlay.style.display = isLoading ? 'flex' : 'none';
      });
    }
  }

  /**
   * Setup toast notification system
   */
  setupToastNotifications() {
    // Create toast container
    let toastContainer = document.getElementById('toastContainer');
    
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.id = 'toastContainer';
      toastContainer.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        z-index: 10000;
        display: flex;
        flex-direction: column;
        gap: 1rem;
        max-width: 400px;
      `;
      document.body.appendChild(toastContainer);
    }
    
    // Global toast function
    window.showToast = (message, type = 'info', duration = 4000) => {
      const colors = {
        success: 'var(--color-success)',
        error: 'var(--color-danger)',
        warning: 'var(--color-warning)',
        info: 'var(--color-neon-blue)'
      };
      
      const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
      };
      
      const toast = document.createElement('div');
      toast.style.cssText = `
        background: var(--color-dark-panel);
        border: 1px solid ${colors[type] || colors.info};
        border-left: 4px solid ${colors[type] || colors.info};
        border-radius: 8px;
        padding: 1rem 1.5rem;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        display: flex;
        align-items: start;
        gap: 0.75rem;
        animation: slideInRight 0.3s ease;
      `;
      
      toast.innerHTML = `
        <div style="font-size: 1.25rem;">${icons[type] || icons.info}</div>
        <div style="flex: 1; color: var(--color-text-light);">${this.escapeHTML(message)}</div>
        <button onclick="this.parentElement.remove()" style="background: none; border: none; color: var(--color-text-light); cursor: pointer; font-size: 1.25rem; padding: 0; opacity: 0.6;">&times;</button>
      `;
      
      toastContainer.appendChild(toast);
      
      // Auto remove
      setTimeout(() => {
        toast.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => toast.remove(), 300);
      }, duration);
    };
    
    // Add animations
    if (!document.getElementById('toastAnimations')) {
      const style = document.createElement('style');
      style.id = 'toastAnimations';
      style.textContent = `
        @keyframes slideInRight {
          from { transform: translateX(400px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOutRight {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(400px); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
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
   * Show fatal error
   */
  showFatalError(message) {
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.9);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 99999;
    `;
    
    overlay.innerHTML = `
      <div style="background: var(--color-dark-panel); padding: 3rem; border-radius: 16px; border: 2px solid var(--color-danger); text-align: center; max-width: 500px;">
        <div style="font-size: 4rem; margin-bottom: 1rem;">⚠️</div>
        <h2 style="color: var(--color-danger); margin-bottom: 1rem;">System Error</h2>
        <p style="color: var(--color-text-light); margin-bottom: 2rem;">${this.escapeHTML(message)}</p>
        <button onclick="window.location.reload()" class="btn-primary-custom">Reload Page</button>
      </div>
    `;
    
    document.body.appendChild(overlay);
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

// Create global instance
const AdminDashboard = new AdminDashboardController();

// Backward compatibility - expose AdminPage for existing code
window.AdminPage = {
  init: () => AdminDashboard.init(),
  restrictUser: (id, name) => window.userModule?.restrictUser(id),
  unrestrictUser: (id, name) => window.userModule?.unrestrictUser(id),
  deleteUser: (id, name) => window.userModule?.deleteUser(id, name),
  editVulnerability: (id) => window.vulnModule?.editVulnerability(id),
  deleteVulnerability: (id) => window.vulnModule?.deleteVulnerability(id)
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => AdminDashboard.init());
} else {
  AdminDashboard.init();
}
