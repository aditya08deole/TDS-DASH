# TDS-DASH - Serverless IoT Water Quality Monitoring Platform

> **Complete serverless rewrite with Firebase Authentication and Firestore database**

## 🚀 Quick Links

- **Deployment Guide:** [SERVERLESS_QUICK_START.md](SERVERLESS_QUICK_START.md)
- **Architecture Documentation:** [SERVERLESS_FIREBASE_ARCHITECTURE.md](SERVERLESS_FIREBASE_ARCHITECTURE.md)
- **Migration Summary:** [SERVERLESS_MIGRATION_COMPLETE.md](SERVERLESS_MIGRATION_COMPLETE.md)
- **Firebase Console:** https://console.firebase.google.com/project/tds-dash-prod

---

## 📊 What Is This?

TDS-DASH is a **real-time IoT monitoring platform** that:

- 📡 Monitors water quality sensors (TDS, temperature, voltage) via ThingSpeak
- ⚠️ Sends instant Telegram alerts when thresholds are exceeded
- 📅 Delivers periodic status reports every 15 minutes
- 🔐 Manages users with Firebase Authentication and role-based access control
- 📊 Visualizes data with interactive charts and maps
- ☁️ Runs entirely serverless on Vercel with Firebase backend

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                   USER (Browser)                    │
└───────────────────┬─────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────┐
│          FRONTEND (Vercel - Separate Project)       │
│  • React 18 + Vite 6 + TypeScript                  │
│  • Firebase Auth Client SDK                        │
│  • Recharts for data visualization                 │
│  • Zustand for state management                    │
└───────────────────┬─────────────────────────────────┘
                    │ (Bearer Token Auth)
┌───────────────────▼─────────────────────────────────┐
│          BACKEND (Vercel - Separate Project)        │
│  • Flask Serverless Functions                      │
│  • Firebase Admin SDK                              │
│  • JWT Token Validation                            │
│  • API Endpoints (health, alerts, config, etc.)    │
└───────────────────┬─────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────┐
│               FIREBASE SERVICES                     │
│  • Authentication (Email/Password, Google OAuth)   │
│  • Firestore Database (all persistent data)       │
│  • Security Rules (access control)                 │
└─────────────────────────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────┐
│              EXTERNAL SERVICES                      │
│  • ThingSpeak (sensor data)                        │
│  • Telegram Bot API (alerts)                       │
│  • Vercel Cron Jobs (periodic execution)          │
└─────────────────────────────────────────────────────┘
```

---

## ✨ Key Features

### 🔐 Authentication & Authorization
- **Firebase Authentication** with email/password
- **Role-based access control** (admin/viewer)
- **JWT token validation** on every request
- **Secure API access** with Bearer tokens

### 📊 Real-Time Monitoring
- **Live sensor data** from ThingSpeak
- **Threshold monitoring** for TDS, temperature, voltage
- **Instant Telegram alerts** when limits exceeded
- **15-minute periodic reports** via Vercel Cron

### 💾 Data Persistence
- **Firestore database** with 7 collections:
  - `users` - User profiles and roles
  - `devices` - IoT device registry
  - `readings` - Historical sensor data
  - `alerts` - Alert event logs
  - `alert_state` - Cooldown timestamps
  - `alert_config` - System configuration
  - `recipients` - Notification targets

### 🎯 Serverless Benefits
- **Zero infrastructure management**
- **Automatic scaling** with traffic
- **Pay-per-invocation** pricing (free tier: $0/month)
- **Cold start times** < 500ms
- **Separate frontend/backend** deployments

---

## 📁 Project Structure

```
evara-tds-platform/
├── api/                          # Backend serverless functions
│   ├── firebase_admin.py         # Firebase Admin SDK
│   ├── auth_middleware.py        # JWT authentication
│   ├── firestore_models.py       # Database models
│   ├── health.py                 # Health check endpoint
│   ├── check-alerts.py           # Manual alert check
│   ├── sensor-data.py            # Sensor data endpoint
│   ├── alert-config.py           # Config management
│   ├── alert-history.py          # Alert logs
│   ├── recipients.py             # Recipient management
│   ├── users.py                  # User management
│   ├── requirements.txt          # Python dependencies
│   ├── services/
│   │   ├── alert_engine_serverless.py  # Stateless alert engine
│   │   ├── telegram.py           # Telegram messaging
│   │   └── thingspeak.py         # ThingSpeak client
│   └── cron/
│       └── periodic-alerts.py    # 15-min cron job
│
├── frontend/                     # React frontend
│   ├── src/
│   │   ├── lib/
│   │   │   └── firebase.ts       # Firebase client init
│   │   ├── hooks/
│   │   │   └── useAuth.ts        # Auth hook
│   │   ├── services/
│   │   │   └── apiClient.ts      # API client
│   │   ├── components/           # React components
│   │   ├── pages/                # Page components
│   │   └── main.tsx              # Entry point
│   ├── package.json
│   └── .env.serverless.example   # Frontend env template
│
├── vercel.json                   # Vercel config (rewrites, crons)
├── .env.serverless.example       # Backend env template
│
└── Documentation/
    ├── SERVERLESS_QUICK_START.md        # Deployment guide
    ├── SERVERLESS_FIREBASE_ARCHITECTURE.md  # Architecture docs
    └── SERVERLESS_MIGRATION_COMPLETE.md     # Migration summary
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.9+
- Git
- Vercel account (free)
- Firebase project (already created: `tds-dash-prod`)

### 1. Firebase Setup

```bash
# 1. Go to Firebase Console
https://console.firebase.google.com/project/tds-dash-prod

# 2. Enable Authentication → Email/Password
# 3. Create Firestore Database → Production Mode → us-central1
# 4. Deploy Security Rules (from SERVERLESS_FIREBASE_ARCHITECTURE.md)
# 5. Generate Service Account Key → Download JSON
# 6. Copy Firebase Config (Project Settings → General → Web app)
```

### 2. Backend Deployment

```bash
# 1. Install Vercel CLI
npm install -g vercel

# 2. Deploy backend
cd evara-tds-platform
vercel --prod

# 3. Add environment variables in Vercel Dashboard
# (See .env.serverless.example)

# 4. Configure cron jobs (already in vercel.json)
# Verify in Vercel Dashboard → Settings → Cron Jobs
```

### 3. Frontend Deployment

```bash
# 1. Create separate Vercel project
vercel --prod

# 2. Configure build settings:
# Framework: Vite
# Build Command: cd frontend && npm run build
# Output Directory: frontend/dist

# 3. Add frontend environment variables
# (See frontend/.env.serverless.example)
```

### 4. Create Admin User

```bash
# 1. Open frontend URL
# 2. Sign up with email/password
# 3. Go to Firebase Console → Firestore → users collection
# 4. Find your user document → Edit role to "admin"
# 5. Sign in again to use admin features
```

### 5. Test

```bash
# Health check
curl https://your-backend.vercel.app/api/health

# Expected: {"status":"healthy","version":"5.0.0-serverless"}

# Wait 15 minutes for first periodic report to arrive via Telegram
```

---

## 📋 API Endpoints

### Public
- `GET /api/health` - Service status

### Authenticated (Require Firebase Token)
- `GET /api/check-alerts` - Manual threshold check
- `GET /api/sensor-data?range=latest` - Latest sensor data
- `GET /api/alert-config` - Get alert configuration
- `GET /api/alert-history?limit=50` - Alert logs
- `GET /api/recipients` - List notification recipients
- `GET /api/users` - Current user profile

### Admin Only
- `POST /api/alert-config` - Update thresholds
- `POST /api/recipients` - Add recipient
- `DELETE /api/recipients` - Remove recipient
- `PUT /api/users` - Update user role

### Cron (Internal)
- `GET /api/cron/periodic-alerts.py` - 15-min reports

---

## 🔧 Environment Variables

### Backend (Vercel Project Settings)

```bash
# Firebase
FIREBASE_SERVICE_ACCOUNT_KEY={"type":"service_account",...}

# Telegram
TELEGRAM_BOT_TOKEN=7877770066:AAF...
TELEGRAM_ALERT_CHAT_ID=1362954575

# ThingSpeak
THINGSPEAK_CHANNEL_ID=2782844
THINGSPEAK_READ_API_KEY=YOUR_KEY

# Thresholds
TDS_ALERT_THRESHOLD=150
TEMP_ALERT_THRESHOLD=35

# Security
CRON_SECRET=your_random_secret
```

### Frontend (Vercel Project Settings)

```bash
# Firebase Client Config
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=tds-dash-prod.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tds-dash-prod
VITE_FIREBASE_STORAGE_BUCKET=tds-dash-prod.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abc...

# API Configuration
VITE_API_URL=https://your-backend.vercel.app

# Maps
VITE_MAP_PROVIDER=mapbox
VITE_MAPBOX_TOKEN=pk.eyJ1...
```

---

## 📊 Firestore Collections

### `users`
```javascript
{
  email: string,
  role: "admin" | "viewer",
  created_at: timestamp,
  last_login: timestamp
}
```

### `devices`
```javascript
{
  name: string,
  location: { lat, lng, address },
  status: "active" | "inactive",
  last_reading_at: timestamp,
  thingspeak_channel_id: string
}
```

### `readings`
```javascript
{
  device_id: string,
  tds: number,
  temperature: number,
  voltage: number,
  timestamp: timestamp
}
```

### `alerts`
```javascript
{
  device_id: string,
  alert_type: "high_tds" | "high_temp" | "low_voltage",
  severity: "critical" | "warning",
  tds_value: number,
  temp_value: number,
  voltage_value: number,
  threshold: number,
  recipients_notified: string[],
  timestamp: timestamp
}
```

### `alert_state`
```javascript
{
  last_alert_type: string,
  last_alert_time: timestamp
}
```

### `alert_config`
```javascript
{
  tds_threshold: 150,
  temp_threshold: 35,
  voltage_threshold: 3.0,
  cooldown_minutes: 15,
  telegram_enabled: true,
  email_enabled: false
}
```

### `recipients`
```javascript
{
  name: string,
  telegram_chat_id: string,
  role: "admin" | "viewer",
  is_active: boolean,
  created_at: timestamp
}
```

---

## 🧪 Testing

### Local Development

```bash
# Frontend
cd frontend
npm install
cp .env.serverless.example .env.local
# Edit .env.local with your values
npm run dev
# Open http://localhost:5173
```

### Testing API Endpoints

```bash
# Get Firebase token
# (Sign in via frontend, check DevTools → Application → Local Storage → firebase:authUser)

# Test authenticated endpoint
curl -H "Authorization: Bearer YOUR_TOKEN" \
  https://your-backend.vercel.app/api/users

# Test sensor data
curl https://your-backend.vercel.app/api/sensor-data

# Test alert check (requires auth)
curl -H "Authorization: Bearer YOUR_TOKEN" \
  https://your-backend.vercel.app/api/check-alerts
```

---

## 💰 Cost Estimate

### Vercel Free Tier
- ✅ 100k serverless invocations/month
- ✅ 100 GB bandwidth/month
- ✅ Unlimited cron jobs (within invocation limits)

### Firebase Free Tier
- ✅ Unlimited authentication
- ✅ 50k Firestore reads/day
- ✅ 20k Firestore writes/day
- ✅ 1 GB storage

### Expected Monthly Usage
- ~8,000 API invocations (cron + manual)
- ~10k Firestore reads
- ~3k Firestore writes

**Estimated Cost: $0/month** 🎉

---

## 🔐 Security Features

- ✅ **Firebase Authentication** - Industry-standard auth
- ✅ **JWT token validation** - Every request verified
- ✅ **Role-based access control** - Admin/viewer permissions
- ✅ **Firestore Security Rules** - Database-level protection
- ✅ **Cron authorization** - Bearer token required
- ✅ **CORS configuration** - Specific origins only
- ✅ **Service account isolation** - Backend credentials never exposed

---

## 📚 Documentation

- **[SERVERLESS_QUICK_START.md](SERVERLESS_QUICK_START.md)** - Step-by-step deployment (3,500 words)
- **[SERVERLESS_FIREBASE_ARCHITECTURE.md](SERVERLESS_FIREBASE_ARCHITECTURE.md)** - Complete architecture guide (12,000 words)
- **[SERVERLESS_MIGRATION_COMPLETE.md](SERVERLESS_MIGRATION_COMPLETE.md)** - Migration summary (4,000 words)

---

## 🛠️ Tech Stack

### Frontend
- React 18.3.1
- Vite 6.0.5
- TypeScript 5.7.2
- Tailwind CSS 3.4.17
- Firebase SDK 11.1.0
- Zustand 5.0.2 (state management)
- Recharts 2.15.0 (charts)

### Backend
- Python 3.9+
- Flask 3.0.3 (serverless functions)
- Firebase Admin SDK 6.5.0
- aiohttp 3.9.5 (async HTTP)
- Google Cloud Firestore 2.16.0

### Infrastructure
- Vercel (hosting + serverless)
- Firebase (auth + database)
- ThingSpeak (sensor data)
- Telegram (notifications)

---

## 🐛 Troubleshooting

### "Authentication failed"
**Solution:** Check `FIREBASE_SERVICE_ACCOUNT_KEY` is valid JSON (complete private key)

### "No data from ThingSpeak"
**Solution:** Verify `THINGSPEAK_CHANNEL_ID` and `THINGSPEAK_READ_API_KEY`

### "Cron job not running"
**Solution:** Check Vercel → Deployments → Cron Logs for errors

### "CORS errors"
**Solution:** Update `VITE_API_URL` to exact backend URL (no trailing slash)

### "Duplicate alerts"
**Solution:** Verify Firestore `alert_state` collection has correct timestamps

---

## 📞 Support

- **Issues:** See troubleshooting section in `SERVERLESS_FIREBASE_ARCHITECTURE.md`
- **Firebase Console:** https://console.firebase.google.com/project/tds-dash-prod
- **Vercel Dashboard:** https://vercel.com/dashboard
- **Documentation:** Read the comprehensive guides in this repository

---

## 📄 License

MIT License - See LICENSE file for details

---

## 🎉 Status

✅ **Serverless migration complete**
✅ **Firebase integration functional**
✅ **Production-ready architecture**
✅ **Free tier compatible**
✅ **All features preserved**

**Ready for deployment!**
