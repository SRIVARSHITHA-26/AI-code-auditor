# 🚀 Quick Start - Single Command

## ⚠️ IMPORTANT: MongoDB Required

**Before starting, ensure MongoDB is running:**

- **Option A:** Local MongoDB → See [MONGODB_SETUP.md](MONGODB_SETUP.md)
- **Option B:** MongoDB Atlas (Cloud/Free) → See [MONGODB_SETUP.md](MONGODB_SETUP.md)

---

## Run the Entire Application

```bash
npm start
```

That's it! This automatically starts:
- ✅ Backend Server
- ✅ MongoDB Connection
- ✅ Frontend Hosting
- ✅ All APIs
- ✅ Authentication
- ✅ Admin Dashboard

## First Time Setup

```bash
# 1. Install dependencies
npm install

# 2. Setup MongoDB (REQUIRED - see MONGODB_SETUP.md)
#    Windows: net start MongoDB
#    Or use MongoDB Atlas (cloud)

# 3. Start the application
npm start
```

## Access Points

- **Frontend:** http://localhost:5000
- **Admin Dashboard:** http://localhost:5000/admin.html
- **Scanner:** http://localhost:5000/scan.html
- **API Health:** http://localhost:5000/api/health

## Default Admin Login

- **Username:** admin
- **Password:** admin123

## Verify Before Starting

```bash
npm run verify
```

## Development Mode (Auto-Restart)

```bash
npm run dev
```

---

📖 **Full Documentation:** See [SINGLE_COMMAND_STARTUP_GUIDE.md](SINGLE_COMMAND_STARTUP_GUIDE.md)
