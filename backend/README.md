# SecureCode AI Backend

Backend API for the AI-Powered Secure Code Auditor - Final Year B.Tech Project

## Features

- **Code Vulnerability Scanning**: Analyzes Python and JavaScript code for security issues
- **Dual Detection Engine**: Combines rule-based pattern matching + ML-based detection
- **RESTful API**: FastAPI-based REST API with automatic OpenAPI documentation
- **Database**: SQLite with SQLAlchemy ORM for data persistence
- **Vulnerability Database**: Extensible vulnerability definitions with CRUD operations

## Technology Stack

- **Framework**: FastAPI 0.104+
- **Server**: Uvicorn (ASGI server)
- **Database**: SQLite + SQLAlchemy ORM
- **ML**: scikit-learn (TF-IDF + Random Forest)
- **Security**: Passlib (bcrypt password hashing)

## Installation

### Prerequisites

- Python 3.8 or higher
- pip (Python package manager)

### Step 1: Install Dependencies

```powershell
cd backend
pip install -r requirements.txt
```

### Step 2: Initialize Database

The database will be automatically initialized on first run, but you can also run:

```powershell
python -c "from db.database import init_db; init_db()"
```

This creates:
- Database tables (users, scan_results, vulnerabilities, vulnerability_definitions)
- Default admin user: **username = `admin`**, **password = `admin123`**
- Default vulnerability definitions (SQL Injection, XSS, etc.)

## Running the Backend

### Start the Server

```powershell
cd backend
uvicorn app:app --reload
```

Or alternatively:

```powershell
python app.py
```

The server will start at: **http://localhost:8000**

### API Documentation

Once the server is running, visit:

- **Interactive API Docs**: http://localhost:8000/docs
- **Alternative API Docs**: http://localhost:8000/redoc

## API Endpoints

### Authentication

- `POST /api/auth/login` - User login

### Scanning

- `POST /api/scan` - Scan code for vulnerabilities

### Results

- `GET /api/results` - List all scan results
- `GET /api/results/{scan_id}` - Get specific scan details

### Vulnerabilities

- `GET /api/vulnerability/{id}` - Get vulnerability details

### Admin

- `GET /api/admin/vuln-definitions` - List vulnerability definitions
- `POST /api/admin/vuln-definitions` - Create new definition
- `PUT /api/admin/vuln-definitions/{id}` - Update definition
- `DELETE /api/admin/vuln-definitions/{id}` - Delete definition

## Project Structure

```
backend/
├── app.py                    # FastAPI application entry point
├── config.py                 # Configuration settings
├── requirements.txt          # Python dependencies
├── secure_code_auditor.db    # SQLite database (created automatically)
│
├── db/                       # Database layer
│   ├── __init__.py
│   ├── database.py          # DB connection & initialization
│   └── models.py            # SQLAlchemy ORM models
│
├── routes/                   # API endpoints
│   ├── __init__.py
│   ├── auth_routes.py       # Authentication endpoints
│   ├── scan_routes.py       # Code scanning endpoints
│   ├── results_routes.py    # Results retrieval endpoints
│   ├── vulnerability_routes.py  # Vulnerability details
│   └── admin_routes.py      # Admin CRUD operations
│
├── core/                     # Core business logic
│   ├── __init__.py
│   ├── scanner.py           # Main scanning orchestrator
│   ├── rules_engine.py      # Rule-based vulnerability detection
│   ├── ml_model.py          # ML-based vulnerability detection
│   ├── severity_classifier.py  # Severity mapping
│   ├── preprocess.py        # Code preprocessing utilities
│   └── utils.py             # General utilities
│
└── ai/                       # Machine learning resources
    ├── dataset.csv          # Training dataset (sample)
    ├── train_model.ipynb    # Model training notebook
    ├── vectorizer.pkl       # TF-IDF vectorizer (auto-created)
    └── model.pkl            # Trained model (auto-created)
```

## Default Admin Credentials

- **Username**: `admin`
- **Password**: `admin123`

⚠️ **Change these in production!**

## Machine Learning Model

The system uses a hybrid approach:

1. **Rule-Based Detection**: Pattern matching using regex for common vulnerabilities
2. **ML-Based Detection**: TF-IDF + Random Forest classifier

### Current Implementation

- Uses a **dummy model** by default (keyword-based)
- Model files (`vectorizer.pkl`, `model.pkl`) are auto-created on first run

### Training a Real Model

To train a real ML model:

1. Open `ai/train_model.ipynb` in Jupyter Notebook
2. Run all cells to train on the sample dataset
3. The trained model will be saved as `model.pkl` and `vectorizer.pkl`
4. Restart the backend to load the new model

## Testing the API

### Using curl (PowerShell)

```powershell
# Health check
curl http://localhost:8000/health

# Login
curl -X POST http://localhost:8000/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{"username": "admin", "password": "admin123"}'

# Scan code
curl -X POST http://localhost:8000/api/scan `
  -H "Content-Type: application/json" `
  -d '{
    "language": "python",
    "code": "cursor.execute(\"SELECT * FROM users WHERE id=\" + user_id)"
  }'

# Get results
curl http://localhost:8000/api/results
```

### Using the Interactive Docs

Visit http://localhost:8000/docs and use the "Try it out" buttons to test endpoints directly in your browser.

## CORS Configuration

The backend is configured to allow requests from:

- `http://localhost:3000`
- `http://localhost:5000`
- `http://localhost:8080`
- `file://` (for local HTML files)

Update `config.py` to add more allowed origins if needed.

## Troubleshooting

### Port Already in Use

If port 8000 is already in use:

```powershell
uvicorn app:app --reload --port 8001
```

Then update `API_BASE_URL` in frontend JS files to use port 8001.

### Import Errors

Make sure you're in the `backend` directory when running:

```powershell
cd backend
python -m uvicorn app:app --reload
```

### Database Locked

If you get "database is locked" errors, ensure only one backend instance is running.

## Development

### Adding New Vulnerability Types

1. Add the vulnerability definition in `db/database.py` → `init_db()` function
2. Add detection patterns in `core/rules_engine.py`
3. Update severity mapping in `core/severity_classifier.py`
4. Restart the server

### Debugging

Enable debug logging by setting in `config.py`:

```python
DEBUG = True
```

## Production Deployment

For production:

1. Change `SECRET_KEY` in `config.py`
2. Use PostgreSQL instead of SQLite
3. Change default admin password
4. Enable HTTPS
5. Use a production ASGI server like Gunicorn
6. Implement proper authentication (JWT tokens)

## Credits

**AI-Powered Secure Code Auditor**  
Final Year B.Tech Project  
Developed by: [Your Name]  
Institution: [Your College/University]  
Year: 2024-2025

## License

This project is for educational purposes (final year project).
