/**
 * SecureCode AI - User Management Module
 * Enterprise User Control System
 * 
 * Features:
 * - Advanced user CRUD operations
 * - Role-based access control
 * - User restriction/unrestriction
 * - Force logout capability
 * - Admin self-protection
 */

class UserManagementModule {
    constructor() {
        this.users = [];
        this.currentUser = null;
        this.isActive = false;
    }

    /**
     * Initialize user management
     */
    async init() {
        if (this.isActive) return;
        
        this.isActive = true;
        await this.loadCurrentUser();
        await this.loadUsers();
        this.attachEventListeners();
    }

    /**
     * Cleanup module
     */
    cleanup() {
        this.isActive = false;
        this.users = [];
    }

    /**
     * Load current admin user
     */
    async loadCurrentUser() {
        try {
            const user = await window.api.apiGET('/api/admin/me', { cache: true });
            this.currentUser = user;
            
            // Store in global context
            window.currentAdmin = user;
            
        } catch (error) {
            console.error('Failed to load current user:', error);
        }
    }

    /**
     * Load all users
     */
    async loadUsers() {
        try {
            const response = await window.api.apiGET('/api/admin/users');
            this.users = response || [];
            
            this.renderUsersTable();
            
        } catch (error) {
            console.error('Users load error:', error);
            this.showError('Failed to load users');
        }
    }

    /**
     * Render users table
     */
    renderUsersTable() {
        const tableBody = document.querySelector('#usersTable tbody');
        if (!tableBody) return;

        if (this.users.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center" style="opacity: 0.6;">No users found</td></tr>';
            return;
        }

        tableBody.innerHTML = this.users.map(user => this.renderUserRow(user)).join('');
    }

    /**
     * Render user table row
     */
    renderUserRow(user) {
        const isCurrentUser = this.currentUser && user.id === this.currentUser.id;
        const isAdmin = user.role === 'admin';
        const isRestricted = user.status === 'restricted';

        const statusBadge = isRestricted 
            ? '<span class="status-badge danger">Restricted</span>'
            : '<span class="status-badge success">Active</span>';

        const roleBadge = isAdmin
            ? '<span class="badge-high">Admin</span>'
            : '<span class="badge-low">User</span>';

        // Action buttons
        let actions = [];
        
        if (!isCurrentUser) {
            // Restrict/Unrestrict button
            if (!isAdmin) {
                if (isRestricted) {
                    actions.push(`<button class="btn-sm btn-success-sm" onclick="window.userModule.unrestrictUser(${user.id})" title="Unrestrict User">✓ Unrestrict</button>`);
                } else {
                    actions.push(`<button class="btn-sm btn-warning-sm" onclick="window.userModule.restrictUser(${user.id})" title="Restrict User">⚠ Restrict</button>`);
                }
            }

            // Promote to admin (only for non-admins)
            if (!isAdmin) {
                actions.push(`<button class="btn-sm btn-primary-sm" onclick="window.userModule.promoteToAdmin(${user.id})" title="Promote to Admin">⬆ Admin</button>`);
            }

            // Force logout
            actions.push(`<button class="btn-sm btn-info-sm" onclick="window.userModule.forceLogout(${user.id})" title="Force Logout">🚪 Logout</button>`);

            // Delete user (only non-admins)
            if (!isAdmin) {
                actions.push(`<button class="btn-sm btn-danger-sm" onclick="window.userModule.deleteUser(${user.id}, '${this.escapeHTML(user.username)}')" title="Delete User">🗑 Delete</button>`);
            }
        } else {
            actions.push('<span style="opacity: 0.5; font-size: 0.85rem;">You</span>');
        }

        return `
            <tr>
                <td>${user.id}</td>
                <td><strong>${this.escapeHTML(user.username)}</strong></td>
                <td>${this.escapeHTML(user.email)}</td>
                <td>${roleBadge}</td>
                <td>${statusBadge}</td>
                <td>
                    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                        ${actions.join('')}
                    </div>
                </td>
            </tr>
        `;
    }

    /**
     * Attach event listeners
     */
    attachEventListeners() {
        // Add user button
        const addUserBtn = document.getElementById('addUserButton');
        if (addUserBtn) {
            addUserBtn.addEventListener('click', () => this.showAddUserModal());
        }

        // Add user form submit
        const addUserForm = document.getElementById('addUserForm');
        if (addUserForm) {
            addUserForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.createUser();
            });
        }
    }

    /**
     * Show add user modal
     */
    showAddUserModal() {
        const modal = new bootstrap.Modal(document.getElementById('addUserModal'));
        modal.show();
        
        // Clear form
        document.getElementById('addUserForm').reset();
        document.getElementById('addUserError').style.display = 'none';
        document.getElementById('addUserSuccess').style.display = 'none';
    }

    /**
     * Create new user
     */
    async createUser() {
        const username = document.getElementById('newUsername').value.trim();
        const email = document.getElementById('newEmail').value.trim();
        const password = document.getElementById('newPassword').value;
        const role = document.getElementById('newRole').value;

        // Validation
        if (!username || !email || !password) {
            this.showModalError('All fields are required');
            return;
        }

        if (password.length < 6) {
            this.showModalError('Password must be at least 6 characters');
            return;
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            this.showModalError('Invalid email format');
            return;
        }

        try {
            const newUser = await window.api.apiPOST('/api/admin/users', {
                username,
                email,
                password,
                role
            });

            this.showModalSuccess('User created successfully');
            
            // Reload users after 1 second
            setTimeout(() => {
                this.loadUsers();
                bootstrap.Modal.getInstance(document.getElementById('addUserModal')).hide();
            }, 1000);

        } catch (error) {
            this.showModalError(error.message || 'Failed to create user');
        }
    }

    /**
     * Restrict user
     */
    async restrictUser(userId) {
        if (!confirm('Are you sure you want to restrict this user? They will not be able to perform scans.')) {
            return;
        }

        try {
            await window.api.apiPUT(`/api/admin/users/${userId}/restrict`, { restricted: true });
            this.showSuccess('User restricted successfully');
            await this.loadUsers();
            
        } catch (error) {
            this.showError(error.message || 'Failed to restrict user');
        }
    }

    /**
     * Unrestrict user
     */
    async unrestrictUser(userId) {
        try {
            await window.api.apiPUT(`/api/admin/users/${userId}/unrestrict`, { restricted: false });
            this.showSuccess('User unrestricted successfully');
            await this.loadUsers();
            
        } catch (error) {
            this.showError(error.message || 'Failed to unrestrict user');
        }
    }

    /**
     * Promote user to admin
     */
    async promoteToAdmin(userId) {
        if (!confirm('Are you sure you want to promote this user to admin? They will gain full administrative access.')) {
            return;
        }

        try {
            await window.api.apiPUT(`/api/admin/users/${userId}/role`, { role: 'admin' });
            this.showSuccess('User promoted to admin successfully');
            await this.loadUsers();
            
        } catch (error) {
            this.showError(error.message || 'Failed to promote user');
        }
    }

    /**
     * Force logout user
     */
    async forceLogout(userId) {
        if (!confirm('Force logout this user from all sessions?')) {
            return;
        }

        try {
            await window.api.apiPOST(`/api/admin/users/${userId}/force-logout`);
            this.showSuccess('User logged out successfully');
            
        } catch (error) {
            this.showError(error.message || 'Failed to logout user');
        }
    }

    /**
     * Delete user
     */
    async deleteUser(userId, username) {
        if (!confirm(`Are you sure you want to delete user "${username}"? This action cannot be undone.`)) {
            return;
        }

        // Double confirmation for safety
        const confirmText = prompt(`Type "${username}" to confirm deletion:`);
        if (confirmText !== username) {
            this.showError('Deletion cancelled - username did not match');
            return;
        }

        try {
            await window.api.apiDELETE(`/api/admin/users/${userId}`);
            this.showSuccess('User deleted successfully');
            await this.loadUsers();
            
        } catch (error) {
            this.showError(error.message || 'Failed to delete user');
        }
    }

    /**
     * Update user
     */
    async updateUser(userId, updates) {
        try {
            await window.api.apiPUT(`/api/admin/users/${userId}`, updates);
            this.showSuccess('User updated successfully');
            await this.loadUsers();
            
        } catch (error) {
            this.showError(error.message || 'Failed to update user');
        }
    }

    /**
     * Show modal error
     */
    showModalError(message) {
        const errorEl = document.getElementById('addUserError');
        if (errorEl) {
            errorEl.textContent = message;
            errorEl.style.display = 'block';
        }
        
        const successEl = document.getElementById('addUserSuccess');
        if (successEl) {
            successEl.style.display = 'none';
        }
    }

    /**
     * Show modal success
     */
    showModalSuccess(message) {
        const successEl = document.getElementById('addUserSuccess');
        if (successEl) {
            successEl.textContent = message;
            successEl.style.display = 'block';
        }
        
        const errorEl = document.getElementById('addUserError');
        if (errorEl) {
            errorEl.style.display = 'none';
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

// Custom CSS for button styles (inject once)
if (!document.getElementById('userModuleStyles')) {
    const style = document.createElement('style');
    style.id = 'userModuleStyles';
    style.textContent = `
        .btn-sm {
            padding: 4px 8px;
            font-size: 0.75rem;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            transition: all 0.2s;
        }
        .btn-success-sm { background: var(--color-success); color: white; }
        .btn-success-sm:hover { opacity: 0.8; }
        .btn-warning-sm { background: var(--color-warning); color: white; }
        .btn-warning-sm:hover { opacity: 0.8; }
        .btn-danger-sm { background: var(--color-danger); color: white; }
        .btn-danger-sm:hover { opacity: 0.8; }
        .btn-primary-sm { background: var(--color-neon-blue); color: white; }
        .btn-primary-sm:hover { opacity: 0.8; }
        .btn-info-sm { background: var(--color-purple); color: white; }
        .btn-info-sm:hover { opacity: 0.8; }
    `;
    document.head.appendChild(style);
}

// Export module
window.UserManagementModule = UserManagementModule;
