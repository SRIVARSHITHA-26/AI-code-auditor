# SecureCode AI - Complete Setup Guide

## 🚀 AI-Powered Secure Code Auditor - Final Year Project

Complete setup guide for running the full-stack application with backend and frontend.

---

## 📋 Prerequisites

Before you begin, ensure you have:

- **Python 3.8+** installed ([Download](https://www.python.org/downloads/))
- **pip** (Python package manager - comes with Python)
- **Web Browser** (Chrome, Edge, or Firefox)
- **Text Editor/IDE** (VS Code recommended)

---

## 🏗️ Project Architecture

```
AI-Powered Secure Code Auditor
├── Frontend (HTML/CSS/JavaScript)
│   ├── Landing page (index.html)
│   ├── Code scanning interface (scan.html)
│   ├── Results dashboard (results.html)
│   ├── Vulnerability details (vulnerability.html)
│   ├── Login page (login.html)
│   └── Admin dashboard (admin.html)
│
└── Backend (Python/FastAPI)
    ├── RESTful API (FastAPI)
    ├── Database (SQLite)
    ├── Rules Engine (Pattern matching)
    └── ML Model (TF-IDF + Random Forest)
```

---

## 📦 Installation Steps

### Step 1: Install Backend Dependencies

Open PowerShell/Terminal and navigate to the backend directory:

```powershell
cd "backend"
pip install -r requirements.txt
```

This installs:
- FastAPI (Web framework)
- Uvicorn (ASGI server)
- SQLAlchemy (Database ORM)
- scikit-learn (Machine learning)
- And other dependencies

**⏱️ Expected time:** 2-3 minutes

---

### Step 2: Start the Backend Server

From the `backend` directory, run:

```powershell
uvicorn app:app --reload
```

You should see:

```
🚀 Starting SecureCode AI Backend
=====================================================
📦 Initializing database...
✓ Created admin user (username: admin, password: admin123)
✓ Created vulnerability definition: SQL Injection
✓ Created vulnerability definition: XSS
... (more vulnerability definitions)
✓ Database initialized successfully!

🤖 Setting up ML models...
⚠ Trained model not found. Using dummy model for development.
✓ Created dummy vectorizer at backend\ai\vectorizer.pkl
✓ Created dummy model at backend\ai\model.pkl

✅ Backend startup complete!
📡 Server running at: http://localhost:8000
📚 API docs at: http://localhost:8000/docs
🔐 Admin login: username='admin', password='admin123'
=====================================================

INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Started reloader process
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
```

**✅ Backend is now running at http://localhost:8000**

Leave this terminal window open!

---

### Step 3: Open the Frontend

Open a **new** PowerShell/Terminal window and navigate to the project root:

```powershell
cd "C:\Users\sasan\OneDrive\Desktop\code auditor AI"
```

Open the application in your default browser:

```powershell
Start-Process "index.html"
```

Or simply **double-click `index.html`** in File Explorer.

**✅ The application should now be running!**

---

## 🎯 Using the Application

### 1. **Landing Page (index.html)**
   - Overview of SecureCode AI
   - Features and statistics
   - Click "Start Scanning" to begin

### 2. **Scan Code (scan.html)**
   - **Upload a file** (.py or .js) OR **paste code** directly
   - Select language (Python or JavaScript)
   - Click **"Scan Now"** button
   - Wait for analysis (2-3 seconds)

### 3. **Results Dashboard (results.html)**
   - View vulnerability summary (High/Medium/Low)
   - Browse vulnerability list (left panel)
   - See code viewer with highlighted issues (right panel)
   - Get AI recommendations for fixes
   - Export report or scan new code

### 4. **Login as Admin (login.html)**
   - Username: `admin`
   - Password: `admin123`
   - Access admin dashboard for analytics

### 5. **Admin Dashboard (admin.html)**
   - View scan statistics and trends
   - Manage vulnerability definitions
   - Monitor system activity

---

## 🔍 Testing the Backend API

### Option 1: Interactive API Documentation

Visit: **http://localhost:8000/docs**

- Click on any endpoint
- Click **"Try it out"**
- Fill in parameters
- Click **"Execute"**
- See the response

### Option 2: Using curl (PowerShell)

```powershell
# Test health check
curl http://localhost:8000/health

# Test login
curl -X POST http://localhost:8000/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{""username"": ""admin"", ""password"": ""admin123""}'

# Test code scan
curl -X POST http://localhost:8000/api/scan `
  -H "Content-Type: application/json" `
  -d '{
    ""language"": ""python"",
    ""code"": ""cursor.execute(\""SELECT * FROM users WHERE id=\"" + user_id)""
  }'
```

---

## 📊 Example Code to Scan

### Python - SQL Injection Example

```python
def authenticate(username, password):
    query = "SELECT * FROM users WHERE username='" + username + "'"
    result = db.execute(query)
    return result
```

**Expected Result:** 1 High severity issue (SQL Injection)

### JavaScript - XSS Example

```javascript
function displayComment(comment) {
    document.getElementById('output').innerHTML = comment;
}
```

**Expected Result:** 1 High severity issue (XSS)

### Python - Dangerous Function Example

```python
def process_user_input(data):
    eval(data)
```

**Expected Result:** 1 Low severity issue (Dangerous Function)

---

## 🛠️ Troubleshooting

### Problem: Backend won't start

**Solution:**
1. Make sure you're in the `backend` directory
2. Check Python version: `python --version` (should be 3.8+)
3. Reinstall dependencies: `pip install -r requirements.txt --force-reinstall`

### Problem: Port 8000 already in use

**Solution:**
```powershell
# Use a different port
uvicorn app:app --reload --port 8001
```

Then update frontend `assets/js/scan.js`, `results.js`, etc.:
```javascript
const API_BASE_URL = 'http://localhost:8001/api';
```

### Problem: Frontend can't connect to backend

**Solution:**
1. Verify backend is running: Visit http://localhost:8000/health
2. Check browser console for errors (F12)
3. Ensure CORS is enabled in `backend/config.py`

### Problem: "Module not found" errors

**Solution:**
```powershell
cd backend
pip install -r requirements.txt
```

If still failing, try:
```powershell
pip install fastapi uvicorn sqlalchemy scikit-learn pandas passlib
```

---

## 🎓 For Viva/Presentation

### Key Points to Explain:

1. **Architecture**
   - Explain the 3-tier architecture (Frontend, Backend API, Database)
   - Show the separation of concerns

2. **Security Detection Methods**
   - Rule-based: Pattern matching with regex
   - ML-based: TF-IDF + Random Forest classifier
   - Hybrid approach for better accuracy

3. **Vulnerability Types Detected**
   - SQL Injection
   - Cross-Site Scripting (XSS)
   - Dangerous Functions (eval, exec)
   - Broken Authentication
   - Insecure API calls

4. **Technologies Used**
   - Backend: Python, FastAPI, SQLAlchemy, scikit-learn
   - Frontend: HTML5, CSS3, JavaScript (ES6), Bootstrap 5
   - Database: SQLite (can be upgraded to PostgreSQL)
   - ML: TF-IDF vectorization, Random Forest classifier

5. **Future Enhancements**
   - Train model on larger dataset (SARD, CWE database)
   - Add more languages (Java, C++, PHP)
   - Implement deep learning (LSTM, BERT)
   - Real-time IDE integration
   - CI/CD pipeline integration

---

## 📁 Project Structure

```
code auditor AI/
│
├── index.html              # Landing page
├── scan.html               # Code scanning interface
├── results.html            # Results dashboard
├── vulnerability.html      # Vulnerability details
├── login.html              # Admin login
├── admin.html              # Admin dashboard
│
├── assets/
│   ├── css/
│   │   ├── main.css           # Main stylesheet
│   │   └── components.css     # Component styles
│   ├── js/
│   │   ├── main.js            # Global utilities
│   │   ├── scan.js            # Scanning logic
│   │   ├── results.js         # Results rendering
│   │   ├── vulnerability.js   # Vulnerability details
│   │   ├── admin.js           # Admin dashboard
│   │   └── login.js           # Login logic
│   └── images/
│       └── logo.svg           # Application logo
│
└── backend/
    ├── app.py                 # FastAPI entry point
    ├── config.py              # Configuration
    ├── requirements.txt       # Dependencies
    ├── README.md              # Backend documentation
    │
    ├── db/                    # Database layer
    │   ├── database.py        # DB connection
    │   └── models.py          # ORM models
    │
    ├── routes/                # API endpoints
    │   ├── auth_routes.py     # Authentication
    │   ├── scan_routes.py     # Code scanning
    │   ├── results_routes.py  # Results retrieval
    │   ├── vulnerability_routes.py  # Vulnerability details
    │   └── admin_routes.py    # Admin operations
    │
    ├── core/                  # Business logic
    │   ├── scanner.py         # Main orchestrator
    │   ├── rules_engine.py    # Rule-based detection
    │   ├── ml_model.py        # ML-based detection
    │   ├── severity_classifier.py  # Severity mapping
    │   ├── preprocess.py      # Code preprocessing
    │   └── utils.py           # Utilities
    │
    └── ai/                    # Machine learning
        ├── dataset.csv        # Training data
        ├── train_model.ipynb  # Model training notebook
        ├── vectorizer.pkl     # TF-IDF vectorizer
        └── model.pkl          # Trained model
```

---

## 🔐 Default Credentials

**Admin Account:**
- Username: `admin`
- Password: `admin123`

⚠️ **Important:** Change these credentials in production!

---

## 📚 Additional Resources

- **Backend API Docs**: http://localhost:8000/docs
- **Alternative API Docs**: http://localhost:8000/redoc
- **Backend README**: `backend/README.md`
- **FastAPI Documentation**: https://fastapi.tiangolo.com/
- **SQLAlchemy Documentation**: https://docs.sqlalchemy.org/

---

## 🎉 Success Checklist

- ✅ Backend server is running at http://localhost:8000
- ✅ Frontend opens in browser
- ✅ Can scan code and see results
- ✅ Can view vulnerability details
- ✅ Can login as admin (admin/admin123)
- ✅ API documentation accessible at /docs

---

## 📞 Support

If you encounter any issues:

1. Check the troubleshooting section above
2. Review the backend logs in the terminal
3. Check browser console for frontend errors (F12)
4. Verify all dependencies are installed correctly

---

**Project**: AI-Powered Secure Code Auditor  
**Purpose**: Final Year B.Tech Project  
**Year**: 2024-2025

---

**🚀 Happy Scanning!**
