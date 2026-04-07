/**
 * SecureCode AI - Vulnerability Intelligence Module
 * Advanced Vulnerability Management & Analysis
 * 
 * Features:
 * - Vulnerability CRUD operations
 * - Side modal with detailed information
 * - CWE/OWASP mapping
 * - AI explanations
 * - Secure fix examples
 */

class VulnerabilityIntelligenceModule {
    constructor() {
        this.vulnerabilities = [];
        this.isActive = false;
        this.selectedVuln = null;
    }

    /**
     * Initialize vulnerability management
     */
    async init() {
        if (this.isActive) return;
        
        this.isActive = true;
        await this.loadVulnerabilities();
        this.attachEventListeners();
    }

    /**
     * Cleanup module
     */
    cleanup() {
        this.isActive = false;
        this.vulnerabilities = [];
        this.selectedVuln = null;
    }

    /**
     * Load all vulnerabilities
     */
    async loadVulnerabilities() {
        try {
            const response = await window.api.apiGET('/api/admin/vuln-definitions');
            this.vulnerabilities = response || [];
            
            this.renderVulnerabilitiesTable();
            
        } catch (error) {
            console.error('Vulnerabilities load error:', error);
            this.showError('Failed to load vulnerabilities');
        }
    }

    /**
     * Render vulnerabilities table
     */
    renderVulnerabilitiesTable() {
        const tableBody = document.querySelector('#vulnerabilitiesTable tbody');
        if (!tableBody) return;

        if (this.vulnerabilities.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5" class="text-center" style="opacity: 0.6;">No vulnerability definitions found</td></tr>';
            return;
        }

        tableBody.innerHTML = this.vulnerabilities.map(vuln => this.renderVulnRow(vuln)).join('');
    }

    /**
     * Render vulnerability table row
     */
    renderVulnRow(vuln) {
        const severityBadge = {
            'high': '<span class="badge-high">High</span>',
            'medium': '<span class="badge-medium">Medium</span>',
            'low': '<span class="badge-low">Low</span>'
        }[vuln.severity] || '<span class="badge-low">Info</span>';

        return `
            <tr style="cursor: pointer;" onclick="window.vulnModule.showVulnDetails(${vuln.id})">
                <td>${vuln.id}</td>
                <td><strong>${this.escapeHTML(vuln.type)}</strong></td>
                <td>${severityBadge}</td>
                <td style="max-width: 400px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${this.escapeHTML(vuln.description || 'No description')}
                </td>
                <td>
                    <button class="btn-sm btn-primary-sm" onclick="event.stopPropagation(); window.vulnModule.showVulnDetails(${vuln.id})">View</button>
                    <button class="btn-sm btn-danger-sm" onclick="event.stopPropagation(); window.vulnModule.deleteVulnerability(${vuln.id})">Delete</button>
                </td>
            </tr>
        `;
    }

    /**
     * Show vulnerability details in side modal
     */
    async showVulnDetails(vulnId) {
        try {
            // Find vulnerability
            const vuln = this.vulnerabilities.find(v => v.id === vulnId);
            if (!vuln) return;

            this.selectedVuln = vuln;
            
            // Create or get side modal
            let modal = document.getElementById('vulnDetailModal');
            if (!modal) {
                modal = this.createDetailModal();
            }

            // Populate modal
            this.populateDetailModal(vuln);
            
            // Show modal
            modal.classList.add('show');
            
        } catch (error) {
            console.error('Error showing vulnerability details:', error);
        }
    }

    /**
     * Create detail modal
     */
    createDetailModal() {
        const modal = document.createElement('div');
        modal.id = 'vulnDetailModal';
        modal.className = 'vuln-detail-modal';
        modal.innerHTML = `
            <div class="vuln-detail-overlay" onclick="window.vulnModule.hideVulnDetails()"></div>
            <div class="vuln-detail-panel">
                <div class="vuln-detail-header">
                    <h3 id="vulnDetailTitle">Vulnerability Details</h3>
                    <button class="vuln-detail-close" onclick="window.vulnModule.hideVulnDetails()">&times;</button>
                </div>
                <div class="vuln-detail-body" id="vulnDetailBody">
                    <p>Loading...</p>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Add styles
        this.injectModalStyles();
        
        return modal;
    }

    /**
     * Populate detail modal
     */
    populateDetailModal(vuln) {
        const titleEl = document.getElementById('vulnDetailTitle');
        const bodyEl = document.getElementById('vulnDetailBody');
        
        if (titleEl) {
            titleEl.textContent = vuln.type;
        }

        if (bodyEl) {
            const severityColor = {
                'high': 'var(--color-danger)',
                'medium': 'var(--color-warning)',
                'low': 'var(--color-success)'
            }[vuln.severity] || 'var(--color-text-light)';

            bodyEl.innerHTML = `
                <!-- Severity Badge -->
                <div style="margin-bottom: 2rem;">
                    <span style="display: inline-block; padding: 8px 16px; background: ${severityColor}22; color: ${severityColor}; border-radius: 20px; font-weight: 600; font-size: 1.1rem;">
                        ${this.escapeHTML(vuln.severity).toUpperCase()} SEVERITY
                    </span>
                </div>

                <!-- Description -->
                <div style="margin-bottom: 2rem;">
                    <h4 style="font-size: 1.1rem; font-weight: 600; margin-bottom: 0.75rem; color: var(--color-neon-blue);">📋 Description</h4>
                    <p style="line-height: 1.6;">${this.escapeHTML(vuln.description || 'No description available')}</p>
                </div>

                <!-- CWE & OWASP -->
                <div style="margin-bottom: 2rem;">
                    <h4 style="font-size: 1.1rem; font-weight: 600; margin-bottom: 0.75rem; color: var(--color-neon-blue);">🔍 Classification</h4>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                        <div style="padding: 1rem; background: rgba(0, 200, 255, 0.05); border-radius: 8px;">
                            <div style="font-size: 0.85rem; opacity: 0.7; margin-bottom: 0.25rem;">CWE ID</div>
                            <div style="font-weight: 600;">${this.escapeHTML(vuln.cwe_id || 'N/A')}</div>
                        </div>
                        <div style="padding: 1rem; background: rgba(0, 200, 255, 0.05); border-radius: 8px;">
                            <div style="font-size: 0.85rem; opacity: 0.7; margin-bottom: 0.25rem;">OWASP Category</div>
                            <div style="font-weight: 600;">${this.escapeHTML(vuln.owasp_category || 'N/A')}</div>
                        </div>
                    </div>
                </div>

                <!-- AI Explanation -->
                <div style="margin-bottom: 2rem;">
                    <h4 style="font-size: 1.1rem; font-weight: 600; margin-bottom: 0.75rem; color: var(--color-neon-blue);">🤖 AI Explanation</h4>
                    <div style="padding: 1.25rem; background: rgba(123, 90, 241, 0.1); border-left: 3px solid var(--color-purple); border-radius: 8px;">
                        <p style="line-height: 1.6; margin: 0;">${this.escapeHTML(vuln.ai_explanation || 'AI analysis not available for this vulnerability type.')}</p>
                    </div>
                </div>

                <!-- Secure Fix Example -->
                <div style="margin-bottom: 2rem;">
                    <h4 style="font-size: 1.1rem; font-weight: 600; margin-bottom: 0.75rem; color: var(--color-neon-blue);">✅ Secure Fix Example</h4>
                    <pre style="background: rgba(10, 25, 47, 0.8); padding: 1.25rem; border-radius: 8px; overflow-x: auto; border: 1px solid rgba(0, 200, 255, 0.2);"><code>${this.escapeHTML(vuln.fix_example || '// No fix example available')}</code></pre>
                </div>

                <!-- References -->
                ${vuln.references ? `
                <div style="margin-bottom: 2rem;">
                    <h4 style="font-size: 1.1rem; font-weight: 600; margin-bottom: 0.75rem; color: var(--color-neon-blue);">📚 References</h4>
                    <ul style="line-height: 1.8;">
                        ${vuln.references.split('\n').map(ref => 
                            `<li><a href="${ref}" target="_blank" style="color: var(--color-neon-blue);">${this.escapeHTML(ref)}</a></li>`
                        ).join('')}
                    </ul>
                </div>
                ` : ''}

                <!-- Action Buttons -->
                <div style="display: flex; gap: 1rem; margin-top: 2rem; padding-top: 2rem; border-top: 1px solid rgba(255,255,255,0.1);">
                    <button class="btn-primary-custom" onclick="window.vulnModule.editVulnerability(${vuln.id})">✏️ Edit</button>
                    <button class="btn-secondary-custom" onclick="window.vulnModule.hideVulnDetails()">Close</button>
                </div>
            `;
        }
    }

    /**
     * Hide vulnerability details
     */
    hideVulnDetails() {
        const modal = document.getElementById('vulnDetailModal');
        if (modal) {
            modal.classList.remove('show');
        }
    }

    /**
     * Edit vulnerability
     */
    editVulnerability(vulnId) {
        // TODO: Implement edit modal
        alert('Edit functionality coming soon!');
    }

    /**
     * Delete vulnerability
     */
    async deleteVulnerability(vulnId) {
        if (!confirm('Are you sure you want to delete this vulnerability definition?')) {
            return;
        }

        try {
            await window.api.apiDELETE(`/api/vulnerabilities/${vulnId}`);
            this.showSuccess('Vulnerability deleted successfully');
            await this.loadVulnerabilities();
            
        } catch (error) {
            this.showError(error.message || 'Failed to delete vulnerability');
        }
    }

    /**
     * Attach event listeners
     */
    attachEventListeners() {
        const addVulnBtn = document.getElementById('addVulnButton');
        if (addVulnBtn) {
            addVulnBtn.addEventListener('click', () => this.showAddVulnModal());
        }
    }

    /**
     * Show add vulnerability modal
     */
    showAddVulnModal() {
        alert('Add vulnerability functionality coming soon!');
    }

    /**
     * Inject modal styles
     */
    injectModalStyles() {
        if (document.getElementById('vulnModalStyles')) return;

        const style = document.createElement('style');
        style.id = 'vulnModalStyles';
        style.textContent = `
            .vuln-detail-modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 10000;
                display: none;
            }
            .vuln-detail-modal.show {
                display: block;
            }
            .vuln-detail-overlay {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.7);
                backdrop-filter: blur(4px);
            }
            .vuln-detail-panel {
                position: absolute;
                top: 0;
                right: 0;
                width: 600px;
                max-width: 90%;
                height: 100%;
                background: var(--color-dark-panel);
                box-shadow: -4px 0 24px rgba(0, 0, 0, 0.3);
                display: flex;
                flex-direction: column;
                animation: slideInRight 0.3s ease;
            }
            @keyframes slideInRight {
                from {
                    transform: translateX(100%);
                }
                to {
                    transform: translateX(0);
                }
            }
            .vuln-detail-header {
                padding: 2rem;
                border-bottom: 1px solid var(--color-border);
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .vuln-detail-header h3 {
                margin: 0;
                font-size: 1.5rem;
                font-weight: 700;
                color: var(--color-neon-blue);
            }
            .vuln-detail-close {
                background: none;
                border: none;
                font-size: 2rem;
                color: var(--color-text-light);
                cursor: pointer;
                padding: 0;
                width: 40px;
                height: 40px;
                display: flex;
                align-items: center;
                justify-content: center;
                border-radius: 50%;
                transition: all 0.2s;
            }
            .vuln-detail-close:hover {
                background: rgba(255, 255, 255, 0.1);
            }
            .vuln-detail-body {
                flex: 1;
                overflow-y: auto;
                padding: 2rem;
            }
        `;
        document.head.appendChild(style);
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
window.VulnerabilityIntelligenceModule = VulnerabilityIntelligenceModule;
