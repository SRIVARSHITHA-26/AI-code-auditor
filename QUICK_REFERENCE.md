# Quick Reference Card - SecureCode AI

## 🚀 Start the Application

### 1. Start Backend
```powershell
cd backend
uvicorn app:app --reload
```
**Server:** http://localhost:8000

### 2. Open Frontend
Double-click `index.html` or:
```powershell
Start-Process "index.html"
```

---

## 🔐 Default Login

- **Username:** `admin`
- **Password:** `admin123`

---

## 📍 Important URLs

- **Frontend:** Open index.html in browser
- **Backend API:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/health

---

## 🔧 Common Commands

### Install Dependencies
```powershell
cd backend
pip install -r requirements.txt
```

### Reset Database
Delete `backend/secure_code_auditor.db` and restart server

### Change Port
```powershell
uvicorn app:app --reload --port 8001
```

### View Logs
Logs appear in the terminal where backend is running

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| Port 8000 in use | Use `--port 8001` |
| Can't connect | Check backend is running |
| Import errors | `pip install -r requirements.txt` |
| Module not found | Run from `backend/` directory |

---

## 📊 Test Examples

### Python - SQL Injection
```python
cursor.execute("SELECT * FROM users WHERE id=" + user_id)
```

### JavaScript - XSS
```javascript
element.innerHTML = userInput;
```

### Python - Dangerous Function
```python
eval(user_input)
```

---

## 🎯 API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/auth/login` | Login |
| POST | `/api/scan` | Scan code |
| GET | `/api/results` | List scans |
| GET | `/api/results/{id}` | Get scan details |
| GET | `/api/vulnerability/{id}` | Get vulnerability |
| GET | `/api/admin/vuln-definitions` | List definitions |

---

## 📁 Key Files

| File | Purpose |
|------|---------|
| `backend/app.py` | Main FastAPI app |
| `backend/config.py` | Configuration |
| `backend/core/scanner.py` | Main scanner logic |
| `backend/db/models.py` | Database models |
| `assets/js/scan.js` | Frontend scanning |
| `SETUP_GUIDE.md` | Full setup instructions |

---

## 🎓 For Viva

**Show:**
1. Working demo (scan → results)
2. API documentation (/docs)
3. Code walkthrough (scanner.py)
4. Database structure

**Explain:**
- Hybrid detection (rules + ML)
- RESTful API design
- Security vulnerability types
- Future enhancements

---

## 📞 Need Help?

1. Check `SETUP_GUIDE.md` for detailed instructions
2. Check `backend/README.md` for backend docs
3. Review `BACKEND_COMPLETION_SUMMARY.md` for project overview

---

**Quick Start:** Double-click `START_BACKEND.bat`, then open `index.html`
