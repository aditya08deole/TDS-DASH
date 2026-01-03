# TDS-DASH Serverless Deployment - Quick Start Guide

## Overview

Your TDS-DASH platform has been **completely rewritten** for serverless architecture with:
- **Firebase Authentication** for user management
- **Firebase Firestore** for data persistence  
- **Vercel Serverless Functions** for backend API
- **Vercel Cron Jobs** for 15-minute periodic alerts
- **Zero stateful components** - fully scalable and production-ready

---

## What Changed?

### Removed (No Longer Needed)
- ❌ FastAPI server (`backend/main.py`)
- ❌ SQLite database (`alerts.db`)
- ❌ Background loops (`periodic_alerts.py`)
- ❌ In-memory state
- ❌ Session-based authentication

### Added (New Serverless Components)
- ✅ Individual Flask serverless functions (`api/*.py`)
- ✅ Firebase Admin SDK integration (`api/firebase_admin.py`)
- ✅ Firestore data models (`api/firestore_models.py`)
- ✅ JWT token authentication (`api/auth_middleware.py`)
- ✅ Vercel Cron job (`api/cron/periodic-alerts.py`)
- ✅ Firebase Auth frontend hooks (`frontend/src/hooks/useAuth.ts`)

---

## Deployment Steps

### Step 1: Firebase Setup

1. **Your Firebase project is already created:**
   - Project: `tds-dash-prod`
   - Console: https://console.firebase.google.com/project/tds-dash-prod

2. **Enable Firebase Authentication:**
   ```
   Console → Authentication → Sign-in method → Enable Email/Password
   ```

3. **Create Firestore Database:**
   ```
   Console → Firestore Database → Create Database
   - Start in Production Mode
   - Select Region: us-central1 (or closest to you)
   ```

4. **Deploy Security Rules:**
   - Copy rules from `SERVERLESS_FIREBASE_ARCHITECTURE.md` (Section 3)
   - Paste in Console → Firestore → Rules → Publish

5. **Generate Service Account Key:**
   ```
   Console → Project Settings → Service Accounts → Generate New Private Key
   - Download JSON file
   - Keep it secret (needed for backend env vars)
   ```

6. **Get Firebase Config (for frontend):**
   ```
   Console → Project Settings → General → Your apps → Web app
   - Copy config object
   - Save for frontend env vars
   ```

---

### Step 2: Backend Deployment (Vercel)

1. **Create new Vercel project:**
   ```bash
   # Option A: Via Vercel CLI
   cd /path/to/evara-tds-platform
   vercel --prod
   
   # Option B: Via Vercel Dashboard
   # Go to vercel.com → New Project → Import from GitHub
   ```

2. **Configure Environment Variables:**
   ```
   Vercel Dashboard → Your Project → Settings → Environment Variables
   
   Add each variable from .env.serverless.example:
   
   ✅ FIREBASE_SERVICE_ACCOUNT_KEY (paste entire JSON as one line)
   ✅ TELEGRAM_BOT_TOKEN
   ✅ TELEGRAM_ALERT_CHAT_ID
   ✅ THINGSPEAK_CHANNEL_ID
   ✅ THINGSPEAK_READ_API_KEY
   ✅ TDS_ALERT_THRESHOLD (150)
   ✅ TEMP_ALERT_THRESHOLD (35)
   ✅ CRON_SECRET (generate with: openssl rand -base64 32)
   ```

3. **Configure Cron Jobs:**
   ```
   Vercel Dashboard → Your Project → Settings → Cron Jobs
   
   Cron jobs are already configured in vercel.json:
   - Path: /api/cron/periodic-alerts.py
   - Schedule: */15 * * * * (every 15 minutes)
   
   Verify they appear in the dashboard after deployment.
   ```

4. **Deploy:**
   ```bash
   git add .
   git commit -m "Serverless backend complete"
   git push origin main
   
   # Vercel will auto-deploy from GitHub
   ```

5. **Verify Backend Deployment:**
   ```bash
   # Test health endpoint
   curl https://your-backend.vercel.app/api/health
   
   # Expected response:
   # {"status":"healthy","service":"TDS-DASH API","version":"5.0.0-serverless"}
   ```

---

### Step 3: Frontend Deployment (Separate Vercel Project)

1. **Create second Vercel project:**
   ```
   Vercel Dashboard → New Project → Import same GitHub repo
   Project Name: tds-dash-frontend (different from backend)
   ```

2. **Configure Build Settings:**
   ```
   Framework: Vite
   Build Command: cd frontend && npm run build
   Output Directory: frontend/dist
   Install Command: cd frontend && npm install
   ```

3. **Configure Environment Variables:**
   ```
   Add variables from frontend/.env.serverless.example:
   
   ✅ VITE_FIREBASE_API_KEY (from Firebase Console)
   ✅ VITE_FIREBASE_AUTH_DOMAIN (tds-dash-prod.firebaseapp.com)
   ✅ VITE_FIREBASE_PROJECT_ID (tds-dash-prod)
   ✅ VITE_FIREBASE_STORAGE_BUCKET
   ✅ VITE_FIREBASE_MESSAGING_SENDER_ID
   ✅ VITE_FIREBASE_APP_ID
   ✅ VITE_API_URL (https://your-backend-project.vercel.app)
   ✅ VITE_MAP_PROVIDER (mapbox)
   ✅ VITE_MAPBOX_TOKEN (from mapbox.com)
   ```

4. **Deploy:**
   ```bash
   # Vercel will auto-deploy from GitHub
   # Or manually: vercel --prod
   ```

5. **Verify Frontend Deployment:**
   ```
   Open: https://your-frontend.vercel.app
   - Should load React app
   - Check browser console for errors
   ```

---

### Step 4: Create Admin User

1. **Sign up via frontend:**
   ```
   Open your deployed frontend → Sign Up
   - Enter email and password
   - User created in Firebase Auth
   ```

2. **Set admin role in Firestore:**
   ```
   Firebase Console → Firestore → users collection
   - Find your user document (by UID)
   - Edit: role = "admin"
   - Save
   ```

3. **Test admin access:**
   ```
   Sign in again → Navigate to Settings
   - Should be able to update alert thresholds
   ```

---

### Step 5: Testing

#### Test 1: Health Check
```bash
curl https://your-backend.vercel.app/api/health
```
✅ Should return JSON with status "healthy"

#### Test 2: Authentication
```bash
# Sign in via frontend
# Open browser DevTools → Network tab
# Look for Authorization: Bearer <token> in request headers
```
✅ All API calls should include Firebase token

#### Test 3: Sensor Data
```bash
curl https://your-backend.vercel.app/api/sensor-data
```
✅ Should return latest ThingSpeak data

#### Test 4: Manual Alert Check
```bash
# In browser (logged in as admin):
# Call: /api/check-alerts
```
✅ Should evaluate thresholds and send Telegram alert if exceeded

#### Test 5: Periodic Alerts (Wait 15 Minutes)
```
Vercel Dashboard → Your Backend Project → Deployments → Cron Logs
```
✅ Should see successful execution every 15 minutes
✅ Telegram should receive periodic water quality reports

---

## Architecture Diagram

```
┌──────────────────────────────────────────────────────────────┐
│  USER (Browser)                                              │
│  ↓                                                            │
│  Frontend (Vercel)                                           │
│  • React + Vite                                              │
│  • Firebase Auth (client)                                    │
│  • Fetches data with Bearer tokens                           │
│  ↓                                                            │
│  Backend (Vercel Serverless)                                 │
│  • Flask functions (api/*.py)                                │
│  • Validates Firebase tokens                                 │
│  • Reads/writes Firestore                                    │
│  ↓                                                            │
│  Firebase Services                                           │
│  • Authentication (JWT tokens)                               │
│  • Firestore (all persistent data)                           │
│  • Security Rules (access control)                           │
│  ↓                                                            │
│  External APIs                                               │
│  • ThingSpeak (sensor data)                                  │
│  • Telegram Bot API (alerts)                                 │
│                                                              │
│  Vercel Cron Jobs (every 15 min)                            │
│  ↓                                                            │
│  /api/cron/periodic-alerts.py                               │
│  • Fetches ThingSpeak data                                   │
│  • Sends periodic report to Telegram                         │
│  • Saves reading to Firestore                                │
└──────────────────────────────────────────────────────────────┘
```

---

## Key Differences from Old Architecture

| Old (Stateful) | New (Serverless) |
|----------------|------------------|
| FastAPI + Uvicorn | Flask serverless functions |
| SQLite database | Firebase Firestore |
| `while True` loops | Vercel Cron Jobs |
| In-memory state | Firestore persistence |
| Session auth | JWT token auth |
| Single deployment | Separate frontend/backend |
| Manual scaling | Automatic scaling |
| Persistent server | Pay-per-invocation |

---

## Environment Variables Quick Reference

### Backend (Vercel Project Settings)
```bash
FIREBASE_SERVICE_ACCOUNT_KEY  # From Firebase Console
TELEGRAM_BOT_TOKEN           # From @BotFather
TELEGRAM_ALERT_CHAT_ID       # Your chat ID
THINGSPEAK_CHANNEL_ID        # Your channel
THINGSPEAK_READ_API_KEY      # From ThingSpeak
TDS_ALERT_THRESHOLD          # 150
TEMP_ALERT_THRESHOLD         # 35
CRON_SECRET                  # Random secret
```

### Frontend (Vercel Project Settings)
```bash
VITE_FIREBASE_API_KEY        # From Firebase config
VITE_FIREBASE_AUTH_DOMAIN    # tds-dash-prod.firebaseapp.com
VITE_FIREBASE_PROJECT_ID     # tds-dash-prod
VITE_API_URL                 # Backend Vercel URL
VITE_MAPBOX_TOKEN            # From mapbox.com
```

---

## Troubleshooting

### Issue: "Authentication failed"
**Solution:** Check `FIREBASE_SERVICE_ACCOUNT_KEY` is valid JSON (no extra quotes, complete key)

### Issue: "No data from ThingSpeak"
**Solution:** Verify `THINGSPEAK_CHANNEL_ID` and `THINGSPEAK_READ_API_KEY` are correct

### Issue: "Cron job not running"
**Solution:** 
1. Check Vercel → Cron Logs for errors
2. Verify `CRON_SECRET` matches in env vars and function
3. Ensure cron schedule is correct in `vercel.json`

### Issue: "CORS errors in frontend"
**Solution:** Update `VITE_API_URL` to exact backend URL (no trailing slash)

### Issue: "Duplicate alerts"
**Solution:** Check Firestore `alert_state` collection has correct timestamps

---

## Cost Estimate (Free Tier)

✅ **Firebase:**
- Firestore: 50k reads + 20k writes/day FREE
- Authentication: Unlimited FREE

✅ **Vercel:**
- Serverless Functions: 100k invocations/month FREE
- Bandwidth: 100 GB/month FREE
- Cron Jobs: Included in function invocations

**Expected usage:**
- Cron jobs: ~2,880 invocations/month (15-min intervals)
- API calls: ~5,000/month (dashboard refreshes, manual checks)
- Firestore reads: ~10k/month
- Firestore writes: ~3k/month

🎉 **Should stay within free tier with room to spare**

---

## Next Steps

1. ✅ Complete Firebase setup
2. ✅ Deploy backend to Vercel
3. ✅ Deploy frontend to Vercel
4. ✅ Create admin user
5. ✅ Test all endpoints
6. ✅ Monitor for 24 hours
7. ✅ Adjust thresholds if needed

---

## Support

Refer to `SERVERLESS_FIREBASE_ARCHITECTURE.md` for:
- Complete architecture explanation
- Detailed Firebase integration guide
- Security rules documentation
- Migration checklist
- Troubleshooting guide

---

**🚀 Your TDS monitoring platform is now fully serverless and production-ready!**
