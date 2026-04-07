/**
 * RESULTS.JS - Scan Results Dashboard Logic
 * Handles vulnerability list rendering, code viewer, and AI recommendations
 */

// API_BASE_URL is defined in main.js

const ResultsPage = {
  scanData: null,
  currentVulnerability: null,

  /**
   * Initialize results page
   */
  async init() {
    console.log('ResultsPage.init() called');
    await this.loadScanData();
    this.renderSummaryCards();
    this.renderVulnerabilityList();
    this.setupVulnerabilityHandlers();
    console.log('ResultsPage initialization complete');
  },

  /**
   * Load scan data — from API if scan ID in URL, else from localStorage
   */
  async loadScanData() {
    console.log('Loading scan data...');

    // Check URL for a scan ID
    const urlParams = new URLSearchParams(window.location.search);
    const scanIdFromUrl = urlParams.get('scanId') || urlParams.get('id');

    if (scanIdFromUrl) {
      try {
        const apiData = await fetch(`${API_BASE_URL}/api/results/${scanIdFromUrl}`);
        if (apiData.ok) {
          const raw = await apiData.json();
          this.scanData = this._mapApiToScanData(raw);
          console.log('Loaded scan data from API:', this.scanData);
          this._updateScanInfo();
          return;
        }
      } catch (err) {
        console.warn('API fetch failed, falling back to localStorage:', err);
      }
    }

    // Fall back to localStorage (set by scan.js after a scan)
    const storedData = localStorage.getItem('currentScan');
    if (storedData) {
      this.scanData = JSON.parse(storedData);
      console.log('Loaded scan data from localStorage:', this.scanData);
    } else {
      console.warn('No scan data found, using demo data');
      this.scanData = this.getDefaultScanData();
    }
    this._updateScanInfo();
  },

  /**
   * Map raw API response (/api/results/{id}) into the internal scanData format
   */
  _mapApiToScanData(raw) {
    return {
      scanId: raw.scan_id,
      timestamp: raw.created_at,
      filename: raw.filename || `code.${raw.language}`,
      language: raw.language,
      totalIssues: raw.summary.total,
      severityCounts: {
        high: raw.summary.high,
        medium: raw.summary.medium,
        low: raw.summary.low
      },
      sourceCode: raw.original_code || '',
      vulnerabilities: (raw.vulnerabilities || []).map((v, idx) => ({
        id: v.id || idx + 1,
        type: v.type,
        severity: (v.severity || 'Low').toLowerCase(),
        file: raw.filename || `code.${raw.language}`,
        line: v.line || 1,
        description: v.description || '',
        impact: v.description || '',
        suggested_fix: v.suggested_fix || '',
        insecureCode: v.snippet || '',
        secureCode: v.suggested_fix || ''
      }))
    };
  },

  /**
   * Update scan info bar in the UI
   */
  _updateScanInfo() {
    const scanInfo = document.getElementById('scanInfo');
    if (scanInfo && this.scanData) {
      scanInfo.textContent = `File: ${this.scanData.filename} | Language: ${this.scanData.language} | Scanned: ${Utils.formatDate(this.scanData.timestamp)}`;
    }
  },

  /**
   * Get default scan data for demo
   * @returns {Object} Default scan data
   */
  getDefaultScanData() {
    return {
      scanId: "SCAN_DEMO_001",
      timestamp: new Date().toISOString(),
      filename: "auth.py",
      language: "Python",
      totalIssues: 15,
      severityCounts: {
        high: 3,
        medium: 7,
        low: 5
      },
      sourceCode: `def authenticate(username, password):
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
    return User(username, email, password)

def generate_token():
    secret = "hardcoded_secret_key_12345"
    return jwt.encode(payload, secret)

def log_error(error_msg):
    print("Error: " + error_msg)
    
def sanitize_input(user_input):
    return user_input.replace("'", "")

def get_user_data(user_id):
    return db.query("SELECT * FROM users WHERE id=" + str(user_id))`,
      vulnerabilities: [
        {
          id: 1,
          type: "SQL Injection",
          severity: "high",
          file: "auth.py",
          line: 2,
          description: "User input is directly concatenated into SQL query without proper sanitization or parameterization",
          impact: "Attackers can execute arbitrary SQL commands, potentially accessing, modifying, or deleting database contents. This could lead to unauthorized data access, data corruption, or complete system compromise.",
          insecureCode: `query = "SELECT * FROM users WHERE username='" + username + "' AND password='" + password + "'"`,
          secureCode: `# Use parameterized queries
query = "SELECT * FROM users WHERE username = ? AND password = ?"
cursor.execute(query, (username, password))`,
          cvssScore: 9.1,
          cweId: "CWE-89"
        },
        {
          id: 2,
          type: "Path Traversal",
          severity: "high",
          file: "auth.py",
          line: 8,
          description: "Unsanitized filename from user input allows directory traversal attacks using sequences like '../'",
          impact: "Attackers can write files to arbitrary locations on the server, potentially overwriting critical system files or uploading malicious code to executable directories.",
          insecureCode: `filepath = "/uploads/" + filename`,
          secureCode: `import os
filename = os.path.basename(file.filename)
filepath = os.path.join("/uploads", filename)
# Additionally validate against whitelist`,
          cvssScore: 8.6,
          cweId: "CWE-22"
        },
        {
          id: 3,
          type: "Cross-Site Scripting (XSS)",
          severity: "medium",
          file: "auth.py",
          line: 12,
          description: "User-provided comment is rendered directly in HTML without escaping special characters",
          impact: "Attackers can inject malicious JavaScript code that executes in other users' browsers, potentially stealing session tokens, credentials, or performing actions on behalf of victims.",
          insecureCode: `return "<div>" + comment + "</div>"`,
          secureCode: `from html import escape
return "<div>" + escape(comment) + "</div>"
# Or use a templating engine with auto-escaping`,
          cvssScore: 6.5,
          cweId: "CWE-79"
        },
        {
          id: 4,
          type: "Code Injection",
          severity: "critical",
          file: "auth.py",
          line: 15,
          description: "Use of eval() with user-controlled input allows arbitrary Python code execution",
          impact: "Attackers can execute any Python code on the server, leading to complete system compromise, data theft, or use of the server for further attacks.",
          insecureCode: `eval(data)`,
          secureCode: `# Use safe alternatives like ast.literal_eval() for data
import ast
result = ast.literal_eval(data)
# Or use JSON for structured data`,
          cvssScore: 9.8,
          cweId: "CWE-94"
        },
        {
          id: 5,
          type: "Hardcoded Credentials",
          severity: "high",
          file: "auth.py",
          line: 18,
          description: "Default password hardcoded in source code is easily discoverable",
          impact: "Attackers who gain access to the source code can use these credentials to compromise accounts. Credentials in source control can persist in history even after removal.",
          insecureCode: `password = "default123"`,
          secureCode: `import os
password = os.environ.get('DEFAULT_PASSWORD')
# Or require password during setup
# Never commit credentials to source control`,
          cvssScore: 8.1,
          cweId: "CWE-798"
        },
        {
          id: 6,
          type: "Hardcoded Secret Key",
          severity: "high",
          file: "auth.py",
          line: 21,
          description: "JWT secret key is hardcoded, compromising token security",
          impact: "Anyone with access to the code can forge authentication tokens, impersonate users, and gain unauthorized access to the application.",
          insecureCode: `secret = "hardcoded_secret_key_12345"`,
          secureCode: `import os
secret = os.environ.get('JWT_SECRET_KEY')
# Generate strong random keys
# Rotate keys regularly`,
          cvssScore: 8.8,
          cweId: "CWE-321"
        },
        {
          id: 7,
          type: "Insufficient Logging",
          severity: "low",
          file: "auth.py",
          line: 24,
          description: "Error messages printed to console instead of proper logging system",
          impact: "Makes incident response and security monitoring difficult. Errors may not be captured in production environments.",
          insecureCode: `print("Error: " + error_msg)`,
          secureCode: `import logging
logger = logging.getLogger(__name__)
logger.error("Error occurred", exc_info=True)`,
          cvssScore: 3.1,
          cweId: "CWE-778"
        },
        {
          id: 8,
          type: "Improper Input Validation",
          severity: "medium",
          file: "auth.py",
          line: 27,
          description: "Simple character replacement is insufficient for input sanitization",
          impact: "Attackers can bypass this weak validation using encoding or alternative attack vectors. Not a defense against SQL injection or XSS.",
          insecureCode: `return user_input.replace("'", "")`,
          secureCode: `# Use proper validation libraries
from wtforms import validators
# Use parameterized queries and output encoding
# Validate against whitelist, not blacklist`,
          cvssScore: 5.3,
          cweId: "CWE-20"
        },
        {
          id: 9,
          type: "SQL Injection",
          severity: "high",
          file: "auth.py",
          line: 30,
          description: "String concatenation in SQL query with user ID parameter",
          impact: "Attackers can manipulate the user_id parameter to access other users' data or execute malicious SQL commands.",
          insecureCode: `return db.query("SELECT * FROM users WHERE id=" + str(user_id))`,
          secureCode: `# Use parameterized query
query = "SELECT * FROM users WHERE id = ?"
return db.query(query, (user_id,))`,
          cvssScore: 9.1,
          cweId: "CWE-89"
        },
        {
          id: 10,
          type: "Missing Authentication",
          severity: "medium",
          file: "auth.py",
          line: 30,
          description: "Function accesses sensitive user data without authentication check",
          impact: "Unauthorized users may be able to access other users' private information if this function is exposed through an API endpoint.",
          insecureCode: `def get_user_data(user_id):
    return db.query(...)`,
          secureCode: `def get_user_data(user_id, current_user):
    if not current_user.is_authenticated:
        raise Unauthorized()
    if current_user.id != user_id and not current_user.is_admin:
        raise Forbidden()
    return db.query(...)`,
          cvssScore: 6.5,
          cweId: "CWE-306"
        },
        {
          id: 11,
          type: "Insecure Deserialization",
          severity: "medium",
          file: "auth.py",
          line: 15,
          description: "Eval can deserialize untrusted data leading to code execution",
          impact: "Maliciously crafted serialized objects can execute arbitrary code during deserialization.",
          insecureCode: `eval(data)`,
          secureCode: `import json
data = json.loads(user_input)
# Use safe serialization formats`,
          cvssScore: 7.5,
          cweId: "CWE-502"
        },
        {
          id: 12,
          type: "Information Exposure",
          severity: "low",
          file: "auth.py",
          line: 24,
          description: "Error messages may contain sensitive information",
          impact: "Detailed error messages can reveal system internals, file paths, or database structure to attackers.",
          insecureCode: `print("Error: " + error_msg)`,
          secureCode: `# Log detailed errors securely
logger.error("Error details", exc_info=True)
# Show generic message to users
return "An error occurred"`,
          cvssScore: 4.3,
          cweId: "CWE-209"
        },
        {
          id: 13,
          type: "Weak Cryptography",
          severity: "medium",
          file: "auth.py",
          line: 21,
          description: "JWT implementation may use weak algorithms or short keys",
          impact: "Weak cryptographic implementations can be brute-forced or cryptanalyzed, compromising authentication tokens.",
          insecureCode: `jwt.encode(payload, secret)`,
          secureCode: `jwt.encode(payload, secret, algorithm='HS256')
# Use strong keys (256+ bits)
# Consider asymmetric algorithms (RS256)`,
          cvssScore: 5.9,
          cweId: "CWE-327"
        },
        {
          id: 14,
          type: "Missing Input Validation",
          severity: "low",
          file: "auth.py",
          line: 1,
          description: "Username and password parameters lack validation",
          impact: "Missing input validation can lead to various attacks including buffer overflows, injection attacks, or application crashes.",
          insecureCode: `def authenticate(username, password):`,
          secureCode: `def authenticate(username, password):
    if not username or len(username) > 50:
        raise ValueError("Invalid username")
    if not password or len(password) < 8:
        raise ValueError("Invalid password")`,
          cvssScore: 4.0,
          cweId: "CWE-20"
        },
        {
          id: 15,
          type: "Use of Insecure Function",
          severity: "low",
          file: "auth.py",
          line: 27,
          description: "Replace() is an insecure way to sanitize input",
          impact: "Can be easily bypassed and provides false sense of security.",
          insecureCode: `user_input.replace("'", "")`,
          secureCode: `# Use proper escaping or parameterized queries
# Validate against whitelist
import re
if not re.match(r'^[a-zA-Z0-9_]+$', user_input):
    raise ValueError("Invalid input")`,
          cvssScore: 3.7,
          cweId: "CWE-676"
        }
      ]
    };
  },

  /**
   * Render summary cards with counts
   */
  renderSummaryCards() {
    console.log('Rendering summary cards...');
    if (!this.scanData) {
      console.error('No scan data available for summary cards');
      return;
    }

    document.getElementById('totalIssues').textContent = this.scanData.totalIssues;
    document.getElementById('highIssues').textContent = this.scanData.severityCounts.high;
    document.getElementById('mediumIssues').textContent = this.scanData.severityCounts.medium;
    document.getElementById('lowIssues').textContent = this.scanData.severityCounts.low;
    console.log('Summary cards rendered successfully');
  },

  /**
   * Render vulnerability list
   */
  renderVulnerabilityList() {
    console.log('Rendering vulnerability list...');
    const listContainer = document.getElementById('vulnerabilityList');
    if (!listContainer || !this.scanData) {
      console.error('List container or scan data not available');
      return;
    }

    listContainer.innerHTML = '';

    this.scanData.vulnerabilities.forEach(vuln => {
      const card = document.createElement('div');
      card.className = 'vulnerability-card';
      card.setAttribute('data-vuln-id', vuln.id);
      
      card.innerHTML = `
        <div class="vulnerability-header">
          <div>
            <div class="vulnerability-type">
              ${Utils.getSeverityIcon(vuln.severity)} ${vuln.type}
            </div>
            <div class="vulnerability-location">
              <span class="badge-severity badge-${vuln.severity}">${vuln.severity.toUpperCase()}</span>
              <span>${vuln.file}:${vuln.line}</span>
            </div>
          </div>
        </div>
      `;

      listContainer.appendChild(card);
    });

    console.log('Rendered', this.scanData.vulnerabilities.length, 'vulnerability cards');

    // Auto-select first vulnerability
    if (this.scanData.vulnerabilities.length > 0) {
      console.log('Auto-selecting first vulnerability');
      this.selectVulnerability(this.scanData.vulnerabilities[0].id);
    }
  },

  /**
   * Setup click handlers for vulnerability cards
   */
  setupVulnerabilityHandlers() {
    console.log('Setting up vulnerability click handlers');
    const listContainer = document.getElementById('vulnerabilityList');
    if (!listContainer) {
      console.error('Vulnerability list container not found');
      return;
    }

    listContainer.addEventListener('click', (e) => {
      const card = e.target.closest('.vulnerability-card');
      if (card) {
        const vulnId = parseInt(card.getAttribute('data-vuln-id'));
        console.log('Vulnerability card clicked, ID:', vulnId);
        this.selectVulnerability(vulnId);
      }
    });
    
    console.log('Vulnerability click handlers set up successfully');
  },

  /**
   * Select and display a vulnerability
   * @param {number} vulnId - Vulnerability ID
   */
  selectVulnerability(vulnId) {
    console.log('selectVulnerability called with ID:', vulnId);
    const vulnerability = this.scanData.vulnerabilities.find(v => v.id === vulnId);
    if (!vulnerability) {
      console.error('Vulnerability not found:', vulnId);
      return;
    }

    console.log('Found vulnerability:', vulnerability);
    this.currentVulnerability = vulnerability;

    // Update active state
    document.querySelectorAll('.vulnerability-card').forEach(card => {
      if (parseInt(card.getAttribute('data-vuln-id')) === vulnId) {
        card.classList.add('active');
      } else {
        card.classList.remove('active');
      }
    });

    console.log('Active card state updated');

    // Render code viewer
    this.renderCodeViewer(vulnerability);

    // Show and update AI recommendation
    this.updateAIRecommendation(vulnerability);
  },

  /**
   * Render code viewer with highlighted vulnerable line
   * @param {Object} vulnerability - Vulnerability object
   */
  renderCodeViewer(vulnerability) {
    console.log('renderCodeViewer called for line:', vulnerability.line);
    const codeViewer = document.getElementById('codeViewer');
    if (!codeViewer) {
      console.error('Code viewer element not found');
      return;
    }

    const lines = this.scanData.sourceCode.split('\n');
    console.log('Total lines in source code:', lines.length);
    let html = '';

    lines.forEach((line, index) => {
      const lineNumber = index + 1;
      const isHighlighted = lineNumber === vulnerability.line;
      
      html += `
        <div class="line ${isHighlighted ? 'highlight' : ''}" data-line="${lineNumber}">
          <span class="line-number">${lineNumber}</span>
          <span class="line-content">${Utils.escapeHtml(line)}</span>
        </div>
      `;
    });

    codeViewer.innerHTML = html;
    console.log('Code viewer rendered with', lines.length, 'lines');

    // Scroll to highlighted line
    const highlightedLine = codeViewer.querySelector('.line.highlight');
    if (highlightedLine) {
      console.log('Scrolling to highlighted line:', vulnerability.line);
      highlightedLine.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      console.warn('No highlighted line found for line:', vulnerability.line);
    }
  },

  /**
   * Update AI recommendation panel
   * @param {Object} vulnerability - Vulnerability object
   */
  updateAIRecommendation(vulnerability) {
    console.log('updateAIRecommendation called with:', vulnerability);
    const recommendationPanel = document.getElementById('aiRecommendation');
    if (!recommendationPanel) {
      console.error('AI recommendation panel not found');
      return;
    }

    // Expand panel using new architecture
    recommendationPanel.classList.add('expanded');
    console.log('AI recommendation panel expanded');

    // Update content - only use elements that exist in HTML
    const descElement = document.getElementById('vulnerabilityDescription');
    const codeElement = document.getElementById('secureCode');
    
    if (descElement) {
      descElement.textContent = vulnerability.description || 'No description available';
    }
    
    if (codeElement) {
      // Use secureCode if available, otherwise use suggested_fix from API
      codeElement.textContent = vulnerability.secureCode || vulnerability.suggested_fix || 'No fix suggested';
    }

    // Update view detail button - it's a button not an anchor, so use onclick
    const viewDetailButton = document.getElementById('viewDetailButton');
    if (viewDetailButton) {
      viewDetailButton.onclick = () => {
        window.location.href = `vulnerability.html?id=${vulnerability.id}`;
      };
    }

    // Smooth scroll to AI panel on mobile
    if (window.innerWidth < 992) {
      setTimeout(() => {
        recommendationPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 300);
    }
  }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
  await ResultsPage.init();
});

// Make available globally
window.ResultsPage = ResultsPage;
