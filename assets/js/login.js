/**
 * LOGIN.JS - Login Page Logic
 * Handles user authentication
 */

// API_BASE_URL is already defined globally in main.js

const LoginPage = {
  /**
   * Initialize login page
   */
  init() {
    console.log('🔧 Initializing login page...');
    console.log('📡 API Base URL:', API_BASE_URL);
    
    this.setupLoginForm();
    this.setupSignupForm();
    this.setupFormSwitching();
    this.setupPasswordToggles();
    this.displayStoredMessage();
    
    console.log('✅ Login page initialized');
  },

  /**
   * Display stored login message (from redirect)
   */
  displayStoredMessage() {
    const message = sessionStorage.getItem('loginMessage');
    if (message) {
      this.showMessage(message, 'warning');
      sessionStorage.removeItem('loginMessage');
    }
  },

  /**
   * Setup form switching between login and signup
   */
  setupFormSwitching() {
    const showSignup = document.getElementById('showSignup');
    const showLogin = document.getElementById('showLogin');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');

    if (showSignup) {
      showSignup.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.style.display = 'none';
        signupForm.style.display = 'block';
        this.hideAllMessages();
      });
    }

    if (showLogin) {
      showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        signupForm.style.display = 'none';
        loginForm.style.display = 'block';
        this.hideAllMessages();
      });
    }
  },

  /**
   * Setup password toggle buttons
   */
  setupPasswordToggles() {
    const toggleSignupPassword = document.getElementById('toggleSignupPassword');
    const signupPasswordInput = document.getElementById('signupPassword');
    const signupEyeIcon = document.getElementById('signupEyeIcon');

    if (toggleSignupPassword && signupPasswordInput && signupEyeIcon) {
      toggleSignupPassword.addEventListener('click', function() {
        const type = signupPasswordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        signupPasswordInput.setAttribute('type', type);
        signupEyeIcon.textContent = type === 'password' ? '👁️' : '🙈';
      });
    }
  },

  /**
   * Hide all message divs
   */
  hideAllMessages() {
    ['loginError', 'loginSuccess', 'loginWarning', 'signupError', 'signupSuccess'].forEach(id => {
      const elem = document.getElementById(id);
      if (elem) elem.style.display = 'none';
    });
  },

  /**
   * Setup login form submission handler
   */
  setupLoginForm() {
    const loginForm = document.getElementById('loginForm');
    
    if (!loginForm) return;

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleLogin(e);
    });
  },

  /**
   * Setup signup form submission handler
   */
  setupSignupForm() {
    const signupForm = document.getElementById('signupForm');
    
    if (!signupForm) return;

    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleSignup(e);
    });
  },

  /**
   * Handle signup form submission
   */
  async handleSignup(event) {
    event.preventDefault();

    const username = document.getElementById('signupUsername')?.value;
    const email = document.getElementById('signupEmail')?.value;
    const password = document.getElementById('signupPassword')?.value;
    const confirmPassword = document.getElementById('signupConfirmPassword')?.value;

    // Validation
    if (!username || !email || !password || !confirmPassword) {
      this.showSignupError('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      this.showSignupError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      this.showSignupError('Password must be at least 6 characters long');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      this.showSignupError('Please enter a valid email address');
      return;
    }

    // Show loading state
    const submitButton = event.target.querySelector('button[type="submit"]');
    const originalText = submitButton.textContent;
    submitButton.textContent = 'Creating Account...';
    submitButton.disabled = true;

    try {
      console.log('Attempting signup for user:', username);
      
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: username,
          email: email,
          password: password
        })
      });

      console.log('Signup response status:', response.status);
      const data = await response.json();
      console.log('Signup response data:', data);

      if (response.ok && data.status === 'success') {
        this.showSignupSuccess('Account created successfully! You can now sign in.');
        
        // Clear form
        document.getElementById('signupUsername').value = '';
        document.getElementById('signupEmail').value = '';
        document.getElementById('signupPassword').value = '';
        document.getElementById('signupConfirmPassword').value = '';
        
        // Switch to login form after 2 seconds
        setTimeout(() => {
          document.getElementById('signupForm').style.display = 'none';
          document.getElementById('loginForm').style.display = 'block';
          this.hideAllMessages();
        }, 2000);
      } else {
        this.showSignupError(data.detail || 'Registration failed. Please try again.');
        submitButton.textContent = originalText;
        submitButton.disabled = false;
      }
    } catch (error) {
      console.error('Signup error:', error);
      this.showSignupError(`Registration failed: ${error.message}. Please ensure the backend server is running.`);
      submitButton.textContent = originalText;
      submitButton.disabled = false;
    }
  },

  /**
   * Handle login form submission
   */
  async handleLogin(event) {
    event.preventDefault();

    const username = document.getElementById('username')?.value;
    const password = document.getElementById('password')?.value;

    console.log('🔐 Login attempt started for username:', username);

    if (!username || !password) {
      console.error('❌ Missing credentials');
      this.showError('Please enter both username and password');
      return;
    }

    // Show loading state
    const submitButton = event.target.querySelector('button[type="submit"]');
    const originalText = submitButton.textContent;
    submitButton.textContent = 'Logging in...';
    submitButton.disabled = true;

    try {
      const apiUrl = `${API_BASE_URL}/api/auth/login`;
      console.log('📡 Calling login API:', apiUrl);
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: username,
          password: password
        })
      });

      console.log('📥 Response status:', response.status);
      
      const data = await response.json();
      console.log('📦 Response data:', data);

      if (response.ok && data.status === 'success') {
        console.log('✅ Login successful! Role:', data.role);
        
        // Store auth info in localStorage
        const authData = {
          isAuthenticated: 'true',
          username: data.username || username,
          userId: data.user_id.toString(),
          userRole: data.role
        };
        
        console.log('💾 Storing auth data:', authData);
        
        localStorage.setItem('isAuthenticated', authData.isAuthenticated);
        localStorage.setItem('username', authData.username);
        localStorage.setItem('userId', authData.userId);
        localStorage.setItem('userRole', authData.userRole);
        
        // Force localStorage to persist (some browsers need this)
        try {
          localStorage.setItem('_persist_test', 'test');
          localStorage.removeItem('_persist_test');
        } catch (e) {
          console.warn('⚠️ localStorage persistence test failed:', e);
        }
        
        // Check if user is admin
        if (data.role === 'admin') {
          console.log('👑 Admin user detected - setting admin flags');
          localStorage.setItem('isAdminLoggedIn', 'true');
          localStorage.setItem('adminUserId', data.user_id.toString());
          
          // Verify data was stored
          const verifyStorage = () => {
            const stored = {
              isAdminLoggedIn: localStorage.getItem('isAdminLoggedIn'),
              adminUserId: localStorage.getItem('adminUserId'),
              userRole: localStorage.getItem('userRole'),
              username: localStorage.getItem('username')
            };
            console.log('✅ Admin session created and verified:');
            console.log('  - isAdminLoggedIn:', stored.isAdminLoggedIn);
            console.log('  - adminUserId:', stored.adminUserId);
            console.log('  - userRole:', stored.userRole);
            console.log('  - username:', stored.username);
            
            // Validate all required fields are present
            if (stored.isAdminLoggedIn !== 'true') {
              console.error('❌ isAdminLoggedIn not set correctly!');
              return false;
            }
            if (!stored.adminUserId) {
              console.error('❌ adminUserId not set!');
              return false;
            }
            if (stored.userRole !== 'admin') {
              console.error('❌ userRole not set to admin!');
              return false;
            }
            return true;
          };
          
          // Verify storage was successful
          if (!verifyStorage()) {
            console.error('❌ Failed to store admin session data!');
            this.showError('Login failed - unable to create session. Please try again.');
            submitButton.textContent = originalText;
            submitButton.disabled = false;
            return;
          }
          
          this.showSuccess('✅ Admin login successful! Redirecting to admin panel...');
          
          // Immediate redirect - don't wait
          console.log('🔄 Starting redirect to admin.html NOW...');
          
          // Force redirect with multiple methods for reliability
          const doRedirect = () => {
            console.log('🚀 Executing redirect to admin.html');
            console.log('📍 Current location:', window.location.href);
            console.log('📍 Target location: admin.html');
            
            // Double-check storage one more time
            console.log('🔍 Final storage check before redirect:');
            console.log('  - isAdminLoggedIn:', localStorage.getItem('isAdminLoggedIn'));
            console.log('  - adminUserId:', localStorage.getItem('adminUserId'));
            console.log('  - userRole:', localStorage.getItem('userRole'));
            
            try {
              console.log('🔄 Attempting window.location.href redirect...');
              window.location.href = 'admin.html';
              
              // If still here after 100ms, try alternative
              setTimeout(() => {
                console.warn('⚠️ Primary redirect may have failed, trying window.location.replace...');
                window.location.replace('admin.html');
              }, 100);
              
            } catch (e) {
              console.error('❌ Redirect failed with error:', e);
              console.error('Stack:', e.stack);
              
              // Last resort - show manual link
              const successDiv = document.getElementById('loginSuccess');
              if (successDiv) {
                successDiv.innerHTML = '✅ Login successful! <a href="admin.html" style="color: white; text-decoration: underline; font-weight: bold;">Click here to continue to admin panel</a>';
              }
            }
          };
          
          // Try redirect after a short delay to ensure localStorage persists
          setTimeout(doRedirect, 800);
          
        } else {
          console.log('👤 Regular user detected - redirecting to scan page');
          this.showSuccess('✅ Login successful! Redirecting...');
          
          setTimeout(() => {
            console.log('🚀 Executing redirect to scan.html');
            window.location.href = 'scan.html';
          }, 500);
        }
        
        // Don't re-enable button - we're redirecting
        
      } else {
        console.error('❌ Login failed:', data.detail || 'Unknown error');
        this.showError(data.detail || 'Invalid username or password');
        submitButton.textContent = originalText;
        submitButton.disabled = false;
      }
    } catch (error) {
      console.error('❌ Login error:', error);
      console.error('Stack trace:', error.stack);
      this.showError(`Login failed: ${error.message}. Please ensure the backend server is running on ${API_BASE_URL}`);
      submitButton.textContent = originalText;
      submitButton.disabled = false;
    }
  },

  /**
   * Show error message
   */
  showError(message) {
    const errorDiv = document.getElementById('loginError') || this.createMessageDiv('error');
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
    
    setTimeout(() => {
      errorDiv.style.display = 'none';
    }, 5000);
  },

  /**
   * Show success message
   */
  showSuccess(message) {
    const successDiv = document.getElementById('loginSuccess') || this.createMessageDiv('success');
    successDiv.textContent = message;
    successDiv.style.display = 'block';
  },

  /**
   * Show warning message
   */
  showWarning(message) {
    const warningDiv = document.getElementById('loginWarning') || this.createMessageDiv('warning');
    warningDiv.textContent = message;
    warningDiv.style.display = 'block';
    
    setTimeout(() => {
      warningDiv.style.display = 'none';
    }, 6000);
  },

  /**
   * Show message with custom type
   */
  showMessage(message, type = 'info') {
    switch(type) {
      case 'error':
        this.showError(message);
        break;
      case 'success':
        this.showSuccess(message);
        break;
      case 'warning':
        this.showWarning(message);
        break;
      default:
        // For 'info' or any other type, show as warning
        this.showWarning(message);
    }
  },

  /**
   * Show signup error message
   */
  showSignupError(message) {
    const errorDiv = document.getElementById('signupError');
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = 'block';
      
      setTimeout(() => {
        errorDiv.style.display = 'none';
      }, 5000);
    }
  },

  /**
   * Show signup success message
   */
  showSignupSuccess(message) {
    const successDiv = document.getElementById('signupSuccess');
    if (successDiv) {
      successDiv.textContent = message;
      successDiv.style.display = 'block';
    }
  },

  /**
   * Create message div if it doesn't exist
   */
  createMessageDiv(type) {
    const div = document.createElement('div');
    
    // Map type to Bootstrap alert class and element ID
    let alertClass, divId;
    switch(type) {
      case 'error':
        alertClass = 'danger';
        divId = 'loginError';
        break;
      case 'success':
        alertClass = 'success';
        divId = 'loginSuccess';
        break;
      case 'warning':
        alertClass = 'warning';
        divId = 'loginWarning';
        break;
      default:
        alertClass = 'info';
        divId = 'loginInfo';
    }
    
    div.id = divId;
    div.className = `alert alert-${alertClass} mt-3`;
    div.style.display = 'none';
    
    const form = document.getElementById('loginForm');
    if (form) {
      form.appendChild(div);
    }
    
    return div;
  }
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => LoginPage.init());
} else {
  LoginPage.init();
}
