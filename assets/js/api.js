/**
 * SecureCode AI - Centralized API Handler
 * Enterprise Security Command Center
 * 
 * Features:
 * - JWT auto-attach
 * - Error interceptor
 * - Auto logout on 401
 * - Loading state management
 * - Response caching
 * - CSRF protection
 */

class APIHandler {
    constructor() {
        // Python/FastAPI backend URL
        this.baseURL = 'http://localhost:8000';
        this.cache = new Map();
        this.cacheTTL = 30000; // 30 seconds
        this.activeRequests = new Set();
        this.loadingCallbacks = [];
    }

    /**
     * Get JWT token from localStorage
     */
    getToken() {
        return localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
    }

    /**
     * Get CSRF token if available
     */
    getCSRFToken() {
        return document.querySelector('meta[name="csrf-token"]')?.content || '';
    }

    /**
     * Build headers with JWT and CSRF
     */
    getHeaders(includeContentType = true) {
        const headers = {};
        
        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const csrfToken = this.getCSRFToken();
        if (csrfToken) {
            headers['X-CSRF-Token'] = csrfToken;
        }

        // Add user ID for activity tracking
        const userId = localStorage.getItem('adminUserId') || localStorage.getItem('userId');
        if (userId) {
            headers['X-User-ID'] = userId;
        }

        if (includeContentType) {
            headers['Content-Type'] = 'application/json';
        }

        return headers;
    }

    /**
     * Generate cache key
     */
    getCacheKey(route, method, data = null) {
        return `${method}:${route}:${JSON.stringify(data)}`;
    }

    /**
     * Get cached response if valid
     */
    getCache(key) {
        const cached = this.cache.get(key);
        if (!cached) return null;

        const now = Date.now();
        if (now - cached.timestamp > this.cacheTTL) {
            this.cache.delete(key);
            return null;
        }

        return cached.data;
    }

    /**
     * Set cache
     */
    setCache(key, data) {
        this.cache.set(key, {
            data,
            timestamp: Date.now()
        });
    }

    /**
     * Clear cache
     */
    clearCache() {
        this.cache.clear();
    }

    /**
     * Set loading state
     */
    setLoading(isLoading) {
        this.loadingCallbacks.forEach(callback => callback(isLoading));
    }

    /**
     * Register loading callback
     */
    onLoadingChange(callback) {
        this.loadingCallbacks.push(callback);
    }

    /**
     * Handle API errors
     */
    async handleError(response, route) {
        // Don't auto-logout for auth endpoints (login, register, etc.)
        const isAuthEndpoint = route.includes('/auth/login') || 
                              route.includes('/auth/register') || 
                              route.includes('/login') || 
                              route.includes('/register');
        
        // Auto logout on 401 Unauthorized (but NOT for login/register attempts)
        if (response.status === 401 && !isAuthEndpoint) {
            console.warn('⚠️ Unauthorized access - session expired');
            localStorage.removeItem('authToken');
            sessionStorage.removeItem('authToken');
            localStorage.removeItem('user');
            this.clearCache();
            
            // Redirect to login (but only if not already on login page)
            if (!window.location.pathname.includes('login.html')) {
                window.location.href = 'login.html?session=expired';
            }
            throw new Error('Session expired. Please login again.');
        }

        // Handle 403 Forbidden
        if (response.status === 403) {
            throw new Error('Access denied. Insufficient permissions.');
        }

        // Handle 404 Not Found
        if (response.status === 404) {
            throw new Error(`Resource not found: ${route}`);
        }

        // Handle 500 Server Error
        if (response.status >= 500) {
            throw new Error('Server error. Please try again later.');
        }

        // Try to parse error message from response
        try {
            const errorData = await response.json();
            throw new Error(errorData.message || errorData.error || 'Request failed');
        } catch (e) {
            throw new Error(`Request failed with status ${response.status}`);
        }
    }

    /**
     * Generic request handler
     */
    async request(route, options = {}) {
        const { method = 'GET', data = null, cache = false, skipLoading = false, silentErrors = false } = options;
        
        const fullURL = route.startsWith('http') ? route : `${this.baseURL}${route}`;
        const requestId = `${method}:${route}:${Date.now()}`;

        // Check cache for GET requests
        if (method === 'GET' && cache) {
            const cacheKey = this.getCacheKey(route, method, data);
            const cached = this.getCache(cacheKey);
            if (cached) {
                return cached;
            }
        }

        try {
            // Track active request
            this.activeRequests.add(requestId);
            if (!skipLoading && this.activeRequests.size === 1) {
                this.setLoading(true);
            }

            const fetchOptions = {
                method,
                headers: this.getHeaders(),
                credentials: 'include' // Include cookies
            };

            // Add body for POST/PUT/DELETE
            if (data && ['POST', 'PUT', 'PATCH'].includes(method)) {
                fetchOptions.body = JSON.stringify(data);
            }

            const response = await fetch(fullURL, fetchOptions);

            // Handle errors
            if (!response.ok) {
                await this.handleError(response, route);
            }

            // Parse response
            const contentType = response.headers.get('content-type');
            let result;
            
            if (contentType && contentType.includes('application/json')) {
                result = await response.json();
            } else {
                result = await response.text();
            }

            // Cache GET responses
            if (method === 'GET' && cache) {
                const cacheKey = this.getCacheKey(route, method, data);
                this.setCache(cacheKey, result);
            }

            return result;

        } catch (error) {
            // Only log errors if not silenced
            if (!silentErrors) {
                console.error(`API Error [${method} ${route}]:`, error);
            }
            throw error;
        } finally {
            // Remove from active requests
            this.activeRequests.delete(requestId);
            if (!skipLoading && this.activeRequests.size === 0) {
                this.setLoading(false);
            }
        }
    }

    /**
     * GET request
     */
    async apiGET(route, options = {}) {
        return this.request(route, { ...options, method: 'GET' });
    }

    /**
     * POST request
     */
    async apiPOST(route, data, options = {}) {
        return this.request(route, { ...options, method: 'POST', data });
    }

    /**
     * PUT request
     */
    async apiPUT(route, data, options = {}) {
        return this.request(route, { ...options, method: 'PUT', data });
    }

    /**
     * DELETE request
     */
    async apiDELETE(route, options = {}) {
        return this.request(route, { ...options, method: 'DELETE' });
    }

    /**
     * PATCH request
     */
    async apiPATCH(route, data, options = {}) {
        return this.request(route, { ...options, method: 'PATCH', data });
    }

    /**
     * Upload file
     */
    async uploadFile(route, formData, options = {}) {
        const fullURL = route.startsWith('http') ? route : `${this.baseURL}${route}`;
        
        try {
            this.setLoading(true);

            const headers = {};
            const token = this.getToken();
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await fetch(fullURL, {
                method: 'POST',
                headers,
                body: formData,
                credentials: 'include'
            });

            if (!response.ok) {
                await this.handleError(response, route);
            }

            return await response.json();

        } catch (error) {
            console.error(`Upload Error [${route}]:`, error);
            throw error;
        } finally {
            this.setLoading(false);
        }
    }

    /**
     * Batch requests
     */
    async batchRequest(requests) {
        const promises = requests.map(req => 
            this.request(req.route, {
                method: req.method || 'GET',
                data: req.data || null,
                skipLoading: true
            }).catch(error => ({ error: error.message }))
        );

        this.setLoading(true);
        try {
            return await Promise.all(promises);
        } finally {
            this.setLoading(false);
        }
    }
}

// Create singleton instance
window.api = new APIHandler();

// Export for modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = APIHandler;
}
