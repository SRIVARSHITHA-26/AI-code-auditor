/**
 * SCAN.JS - Code Scanning Interface Logic
 * Handles file upload, code pasting, and scan initiation
 */

// API_BASE_URL is defined in main.js

const ScanPage = {
  selectedFile: null,
  activeTab: 'upload',
  MAX_FREE_TRIALS: 2,

  /**
   * Initialize scan page
   */
  init() {
    console.log('🚀 ScanPage.init() called');
    console.log('Active tab:', this.activeTab);
    
    this.initializeTrialSystem();
    this.setupTabs();
    this.setupFileUpload();
    this.setupDragDrop();
    this.setupScanButton();
    this.updateTrialDisplay();
    
    console.log('✅ ScanPage initialization complete');
  },

  /**
   * Initialize trial tracking system
   */
  initializeTrialSystem() {
    if (!localStorage.getItem('scanTrialsUsed')) {
      localStorage.setItem('scanTrialsUsed', '0');
    }
    console.log('Trial system initialized. Trials used:', this.getTrialsUsed());
  },

  /**
   * Check if user is logged in
   * @returns {boolean}
   */
  isUserLoggedIn() {
    return localStorage.getItem('isAuthenticated') === 'true';
  },

  /**
   * Get number of trials used
   * @returns {number}
   */
  getTrialsUsed() {
    return parseInt(localStorage.getItem('scanTrialsUsed') || '0');
  },

  /**
   * Get remaining trials
   * @returns {number}
   */
  getRemainingTrials() {
    return this.MAX_FREE_TRIALS - this.getTrialsUsed();
  },

  /**
   * Check if user can scan
   * @returns {boolean}
   */
  canUserScan() {
    if (this.isUserLoggedIn()) {
      return true;
    }
    return this.getRemainingTrials() > 0;
  },

  /**
   * Use one trial
   */
  useOneTrial() {
    if (!this.isUserLoggedIn()) {
      const trialsUsed = this.getTrialsUsed();
      localStorage.setItem('scanTrialsUsed', (trialsUsed + 1).toString());
      this.updateTrialDisplay();
    }
  },

  /**
   * Update trial display in UI
   */
  updateTrialDisplay() {
    const trialBanner = document.getElementById('trialBanner');
    const trialCount = document.getElementById('trialCount');
    const trialPlural = document.getElementById('trialPlural');
    
    if (!trialBanner || !trialCount) return;

    if (this.isUserLoggedIn()) {
      trialBanner.style.display = 'none';
    } else {
      const remaining = this.getRemainingTrials();
      trialBanner.style.display = 'flex';
      trialCount.textContent = remaining;
      
      // Update plural
      if (trialPlural) {
        trialPlural.textContent = remaining === 1 ? '' : 'S';
      }
      
      if (remaining === 0) {
        trialBanner.className = 'trial-banner trial-exhausted';
      } else if (remaining === 1) {
        trialBanner.className = 'trial-banner trial-warning';
      } else {
        trialBanner.className = 'trial-banner trial-active';
      }
    }
  },

  /**
   * Setup tab switching functionality
   */
  setupTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    console.log('Setting up tabs. Found', tabButtons.length, 'tab buttons');

    tabButtons.forEach(button => {
      button.addEventListener('click', () => {
        const tabName = button.getAttribute('data-tab');
        console.log('Tab clicked:', tabName);
        
        // Update active tab
        tabButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        
        // Show corresponding content
        tabContents.forEach(content => {
          if (content.id === `${tabName}-tab`) {
            content.classList.add('active');
          } else {
            content.classList.remove('active');
          }
        });
        
        this.activeTab = tabName;
        console.log('Active tab updated to:', this.activeTab);
      });
    });
  },

  /**
   * Setup file input handling
   */
  setupFileUpload() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');

    if (dropZone && fileInput) {
      // Click to browse
      dropZone.addEventListener('click', () => {
        fileInput.click();
      });

      // File selection
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          this.handleFileSelect(file);
        }
      });
    }
  },

  /**
   * Setup drag and drop functionality
   */
  setupDragDrop() {
    const dropZone = document.getElementById('dropZone');

    if (!dropZone) return;

    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      dropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
    });

    // Highlight drop zone when dragging over it
    ['dragenter', 'dragover'].forEach(eventName => {
      dropZone.addEventListener(eventName, () => {
        dropZone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropZone.addEventListener(eventName, () => {
        dropZone.classList.remove('drag-over');
      });
    });

    // Handle dropped files
    dropZone.addEventListener('drop', (e) => {
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        this.handleFileSelect(files[0]);
      }
    });
  },

  /**
   * Handle file selection
   * @param {File} file - Selected file
   */
  handleFileSelect(file) {
    // Validate file type
    const validExtensions = ['.py', '.js', '.txt'];
    const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    
    if (!validExtensions.includes(fileExtension)) {
      Utils.showToast('Please select a .py, .js, or .txt file', 'danger');
      return;
    }

    this.selectedFile = file;

    // Auto-detect language
    const languageSelect = document.getElementById('languageSelect');
    if (languageSelect) {
      if (fileExtension === '.py') {
        languageSelect.value = 'python';
      } else if (fileExtension === '.js') {
        languageSelect.value = 'javascript';
      }
    }

    // Show file preview
    this.showFilePreview(file);

    // Read file content
    const reader = new FileReader();
    reader.onload = (e) => {
      const codeTextarea = document.getElementById('codeTextarea');
      if (codeTextarea) {
        codeTextarea.value = e.target.result;
      }
    };
    reader.readAsText(file);

    Utils.showToast('File loaded successfully!', 'success');
  },

  /**
   * Show file preview
   * @param {File} file - File to preview
   */
  showFilePreview(file) {
    const previewDiv = document.getElementById('filePreview');
    if (!previewDiv) return;

    previewDiv.innerHTML = `
      <div class="file-preview">
        <div>
          <span style="font-size: 1.5rem; margin-right: 8px;">📄</span>
          <span class="file-preview-name">${file.name}</span>
          <span style="opacity: 0.6; margin-left: 8px;">(${this.formatFileSize(file.size)})</span>
        </div>
        <button class="file-preview-remove" onclick="ScanPage.removeFile()">×</button>
      </div>
    `;
  },

  /**
   * Remove selected file
   */
  removeFile() {
    this.selectedFile = null;
    
    const fileInput = document.getElementById('fileInput');
    if (fileInput) {
      fileInput.value = '';
    }

    const previewDiv = document.getElementById('filePreview');
    if (previewDiv) {
      previewDiv.innerHTML = '';
    }

    const codeTextarea = document.getElementById('codeTextarea');
    if (codeTextarea) {
      codeTextarea.value = '';
    }
  },

  /**
   * Format file size for display
   * @param {number} bytes - File size in bytes
   * @returns {string} Formatted size
   */
  formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  },

  /**
   * Setup scan button functionality
   */
  setupScanButton() {
    const scanButton = document.getElementById('scanButton');
    
    console.log('Setting up scan button...', scanButton);
    
    if (!scanButton) {
      console.error('ERROR: Scan button not found! Check if id="scanButton" exists in HTML');
      return;
    }

    scanButton.addEventListener('click', (e) => {
      console.log('Scan button clicked!');
      e.preventDefault();
      this.startScan();
    });
    
    console.log('Scan button event listener attached successfully');
  },

  /**
   * Validate form before scanning
   * @returns {boolean} True if valid
   */
  validateForm() {
    console.log('Validating form...');
    const codeTextarea = document.getElementById('codeTextarea');
    
    console.log('codeTextarea found:', !!codeTextarea);
    console.log('codeTextarea value length:', codeTextarea ? codeTextarea.value.length : 0);
    console.log('Active tab:', this.activeTab);
    
    // Check if code is provided
    if (this.activeTab === 'paste') {
      if (!codeTextarea || !codeTextarea.value.trim()) {
        console.log('Validation failed: No code in paste tab');
        Utils.showToast('Please paste some code to scan', 'warning');
        return false;
      }
    } else if (this.activeTab === 'upload') {
      if (!this.selectedFile && (!codeTextarea || !codeTextarea.value.trim())) {
        console.log('Validation failed: No file selected and no code pasted');
        Utils.showToast('Please upload a file or paste code', 'warning');
        return false;
      }
    }

    console.log('Validation passed!');
    return true;
  },

  /**
   * Start the scan process
   */
  async startScan() {
    console.log('📝 startScan() called');
    console.log('Current active tab:', this.activeTab);
    
    // Check if user can scan (logged in or has trials)
    if (!this.canUserScan()) {
      console.log('❌ No trials remaining and user not logged in');
      Utils.showToast('Free trials exhausted! Please login to continue scanning.', 'error');
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 2000);
      return;
    }
    
    // Validate form
    if (!this.validateForm()) {
      console.log('❌ Form validation failed');
      return;
    }
    
    console.log('✅ Form validation passed');

    // Get scan data
    const codeTextarea = document.getElementById('codeTextarea');
    const languageSelect = document.getElementById('languageSelect');
    
    console.log('codeTextarea element:', codeTextarea);
    console.log('languageSelect element:', languageSelect);
    
    const code = codeTextarea ? codeTextarea.value : '';
    const language = languageSelect ? languageSelect.value : 'python';

    console.log('Code to scan (length):', code.length);
    console.log('Selected language:', language);

    // Show loading overlay
    console.log('Showing loading overlay...');
    Utils.showLoading('Analyzing Code...');
    
    try {
      // Simulate progress animation
      this.simulateProgress();

      // Call backend API
      console.log('Sending scan request to:', `${API_BASE_URL}/api/scan`);
      console.log('Language:', language);
      console.log('Code length:', code.length);
      
      // Get user_id and filename from localStorage/selection
      const userId = localStorage.getItem('userId');
      const filename = this.selectedFile
        ? this.selectedFile.name
        : `code.${language === 'python' ? 'py' : language === 'javascript' ? 'js' : language}`;
      
      const response = await fetch(`${API_BASE_URL}/api/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          language: language,
          code: code,
          user_id: userId ? parseInt(userId) : null,
          filename: filename
        })
      });
      
      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error:', response.status, errorData);
        
        // Check for restriction error (403)
        if (response.status === 403) {
          Utils.hideLoading();
          alert('⛔ Your account has been restricted by admin. You cannot perform scans.\n\nPlease contact support.');
          
          // Disable scan button
          const scanButton = document.getElementById('scanButton');
          if (scanButton) {
            scanButton.disabled = true;
            scanButton.textContent = 'Account Restricted';
          }
          return;
        }
        
        throw new Error(`API Error: ${response.status} - ${errorData.detail || 'Unknown error'}`);
      }

      const results = await response.json();
      console.log('Scan results received:', results);

      // Use one trial if user is not logged in
      this.useOneTrial();

      // Store results in localStorage for results page
      localStorage.setItem('currentScan', JSON.stringify({
        scanId: results.scan_id,
        timestamp: new Date().toISOString(),
        filename: this.selectedFile ? this.selectedFile.name : `code.${language === 'python' ? 'py' : 'js'}`,
        language: language,
        totalIssues: results.summary.total,
        severityCounts: {
          high: results.summary.high,
          medium: results.summary.medium,
          low: results.summary.low
        },
        sourceCode: code,
        vulnerabilities: results.vulnerabilities
      }));

      // Redirect to results page
      window.location.href = `results.html?scanId=${results.scan_id}`;

    } catch (error) {
      console.error('Scan error:', error);
      Utils.hideLoading();
      alert(`Scan failed: ${error.message}. Please ensure the backend server is running at ${API_BASE_URL}`);
    }
  },

  /**
   * Simulate scan progress animation
   */
  simulateProgress() {
    const progressBar = document.getElementById('progressBar');
    if (!progressBar) return;

    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15;
      if (progress >= 90) {
        progress = 90;
        clearInterval(interval);
      }
      progressBar.style.width = progress + '%';
    }, 200);
  },

  /**
   * Simulate scan progress
   */
  async simulateScan() {
    const delays = [300, 500, 400, 600, 300];
    const progress = [20, 45, 65, 85, 100];

    for (let i = 0; i < delays.length; i++) {
      await new Promise(resolve => setTimeout(resolve, delays[i]));
      Utils.updateProgress(progress[i]);
    }
  },

  /**
   * Generate mock scan results
   * @param {Object} scanData - Scan data
   * @returns {Object} Mock results
   */
  generateMockResults(scanData) {
    // This is the mock data structure that will be used by results.js
    return {
      timestamp: scanData.timestamp,
      filename: scanData.filename,
      language: scanData.language,
      totalIssues: 15,
      severityCounts: {
        high: 3,
        medium: 7,
        low: 5
      },
      sourceCode: scanData.code || this.getDefaultSourceCode(scanData.language),
      vulnerabilities: this.getDefaultVulnerabilities(scanData.language)
    };
  },

  /**
   * Get default source code for demo
   * @param {string} language - Programming language
   * @returns {string} Default code
   */
  getDefaultSourceCode(language) {
    if (language === 'python') {
      return `def authenticate(username, password):
    query = "SELECT * FROM users WHERE username='" + username + "' AND password='" + password + "'"
    result = db.execute(query)
    return result

def upload_file(file):
    filename = file.filename
    filepath = "/uploads/" + filename
    file.save(filepath)
    return filepath

def render_comment(comment):
    return "<div>" + comment + "</div>"

def process_user_input(data):
    eval(data)
    
def create_user(username, email):
    password = "default123"
    return User(username, email, password)`;
    } else {
      return `function authenticate(username, password) {
    const query = "SELECT * FROM users WHERE username='" + username + "'";
    return db.execute(query);
}

function uploadFile(file) {
    const filepath = "/uploads/" + file.name;
    fs.writeFile(filepath, file.data);
}

function renderComment(comment) {
    return "<div>" + comment + "</div>";
}

function processInput(data) {
    eval(data);
}

const apiKey = "sk_live_1234567890abcdef";`;
    }
  },

  /**
   * Get default vulnerabilities for demo
   * @param {string} language - Programming language
   * @returns {Array} Vulnerability list
   */
  getDefaultVulnerabilities(language) {
    const pythonVulns = [
      {
        id: 1,
        type: "SQL Injection",
        severity: "high",
        file: "auth.py",
        line: 2,
        description: "User input is directly concatenated into SQL query without sanitization",
        impact: "Attackers can execute arbitrary SQL commands, potentially accessing or modifying database contents",
        insecureCode: `query = "SELECT * FROM users WHERE username='" + username + "'"`,
        secureCode: `query = "SELECT * FROM users WHERE username = ?"
cursor.execute(query, (username,))`,
        cvssScore: 9.1,
        cweId: "CWE-89"
      },
      {
        id: 2,
        type: "Path Traversal",
        severity: "high",
        file: "auth.py",
        line: 8,
        description: "Unsanitized filename allows directory traversal attacks",
        impact: "Attackers can write files to arbitrary locations on the server",
        insecureCode: `filepath = "/uploads/" + filename`,
        secureCode: `import os
filename = os.path.basename(file.filename)
filepath = os.path.join("/uploads", filename)`,
        cvssScore: 8.6,
        cweId: "CWE-22"
      },
      {
        id: 3,
        type: "Cross-Site Scripting (XSS)",
        severity: "medium",
        file: "auth.py",
        line: 12,
        description: "User input rendered without HTML escaping",
        impact: "Attackers can inject malicious JavaScript code",
        insecureCode: `return "<div>" + comment + "</div>"`,
        secureCode: `from html import escape
return "<div>" + escape(comment) + "</div>"`,
        cvssScore: 6.5,
        cweId: "CWE-79"
      }
    ];

    const jsVulns = [
      {
        id: 1,
        type: "SQL Injection",
        severity: "high",
        file: "server.js",
        line: 2,
        description: "User input is directly concatenated into SQL query",
        impact: "Attackers can execute arbitrary SQL commands",
        insecureCode: `const query = "SELECT * FROM users WHERE username='" + username + "'";`,
        secureCode: `const query = "SELECT * FROM users WHERE username = ?";
db.execute(query, [username]);`,
        cvssScore: 9.1,
        cweId: "CWE-89"
      },
      {
        id: 2,
        type: "Path Traversal",
        severity: "high",
        file: "server.js",
        line: 7,
        description: "Unsanitized file path allows directory traversal",
        impact: "Attackers can access or write files outside intended directory",
        insecureCode: `const filepath = "/uploads/" + file.name;`,
        secureCode: `const path = require('path');
const filepath = path.join('/uploads', path.basename(file.name));`,
        cvssScore: 8.6,
        cweId: "CWE-22"
      },
      {
        id: 3,
        type: "Cross-Site Scripting (XSS)",
        severity: "medium",
        file: "server.js",
        line: 11,
        description: "User input rendered without sanitization",
        impact: "Attackers can inject malicious scripts",
        insecureCode: `return "<div>" + comment + "</div>";`,
        secureCode: `const escapeHtml = require('escape-html');
return "<div>" + escapeHtml(comment) + "</div>";`,
        cvssScore: 6.5,
        cweId: "CWE-79"
      }
    ];

    // Add more generic vulnerabilities
    const commonVulns = [
      {
        id: 4,
        type: "Code Injection",
        severity: "critical",
        file: language === 'python' ? 'auth.py' : 'server.js',
        line: 14,
        description: "Use of eval() with user input allows arbitrary code execution",
        impact: "Attackers can execute arbitrary code on the server",
        insecureCode: language === 'python' ? `eval(data)` : `eval(data);`,
        secureCode: "Remove eval() and use safe parsing methods like JSON.parse() or ast.literal_eval()",
        cvssScore: 9.8,
        cweId: "CWE-94"
      },
      {
        id: 5,
        type: "Hardcoded Credentials",
        severity: "high",
        file: language === 'python' ? 'auth.py' : 'server.js',
        line: 17,
        description: "Hardcoded default password in source code",
        impact: "Attackers can easily gain unauthorized access",
        insecureCode: language === 'python' ? `password = "default123"` : `const apiKey = "sk_live_1234...";`,
        secureCode: "Use environment variables or secure credential storage",
        cvssScore: 8.1,
        cweId: "CWE-798"
      }
    ];

    const baseVulns = language === 'python' ? pythonVulns : jsVulns;
    return [...baseVulns, ...commonVulns];
  }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  ScanPage.init();
});

// Make available globally
window.ScanPage = ScanPage;
