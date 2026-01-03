# TDS-DASH Serverless Cleanup Directive

## Executive Summary

This document provides **mandatory cleanup instructions** for eliminating architectural ambiguity between server-based legacy code and production serverless implementation. Following this directive is **not optional**—it is required to prevent deployment failures, runtime errors, and operational confusion in the Vercel serverless environment.

---

## 1. Components That MUST BE DELETED

### 1.1 FastAPI Application Layer

**Delete these files immediately:**

```
backend/main.py
backend/app/api/v1/endpoints.py
backend/app/api/v1/alerts_minimal.py
backend/app/api/v1/settings.py
backend/app/api/v1/recipients.py
backend/app/core/auth_middleware.py
backend/app/core/config.py
backend/app/core/permissions.py
```

**Reason:** FastAPI application initialization, router inclusion, and middleware stacks are fundamentally incompatible with Vercel's stateless, per-request function execution model. These files assume:
- A persistent `app` instance
- Request context that survives across invocations
- Middleware layers that process all requests through a single pipeline
- Startup/shutdown lifecycle hooks

In Vercel serverless, **each function is isolated**. There is no shared application instance, no global middleware stack, and no persistent process.

---

### 1.2 Background Process Implementations

**Delete these files immediately:**

```
backend/periodic_alerts.py
backend/scripts/verify_bot.py
backend/setup_and_test.py
backend/test_simple_system.py
```

**Reason:** Any code containing `while True`, `asyncio.sleep()`, or infinite loops **cannot execute** in Vercel's 10-60 second timeout environment. These files assume:
- A long-running process that never terminates
- The ability to schedule work via sleep intervals
- Persistent memory between iterations

Vercel functions **must complete and exit**. Background work is handled by **Vercel Cron Jobs**, not infinite loops.

---

### 1.3 SQLite and SQLAlchemy Components

**Delete these files immediately:**

```
backend/app/models/database.py
backend/app/models/postgres_db.py
backend/app/models/alert.py
backend/app/models/device_db.py
backend/data/recipients.json
backend/data/settings.json
alerts.db (if exists)
```

**Reason:** SQLite requires a persistent local filesystem. Vercel's filesystem is:
- Ephemeral (wiped between invocations)
- Read-only in production
- Not shared across function instances

SQLAlchemy ORM patterns assume:
- Connection pooling with persistent connections
- Session management across request boundaries
- Database files that persist on disk

In serverless, **Firebase Firestore** provides external, stateless, always-available persistence.

---

### 1.4 Stateful Service Implementations

**Delete these files immediately:**

```
backend/app/services/alert_engine.py
backend/app/services/email_service.py
backend/app/services/telegram_service.py (old version)
backend/app/services/serverless_storage.py
```

**Reason:** These services store state in instance variables:
- `self.config` loaded once and cached
- `self.db` session held across requests
- `self.last_alert_time` tracked in memory

In serverless, **every invocation creates a new instance**. Instance variables do not persist. All state must be stored in Firestore.

---

### 1.5 Traditional Deployment Artifacts

**Delete these files if they exist:**

```
Dockerfile
docker-compose.yml
Procfile
.dockerignore
nginx.conf
systemd service files
requirements.txt (in backend/ directory - use api/requirements.txt only)
backend/requirement.txt (typo file)
```

**Reason:** Vercel does not use Docker, process managers, or traditional server deployment. These files create confusion about deployment targets and suggest the application is server-based.

---

### 1.6 Deprecated Entry Points

**Delete these files immediately:**

```
api/index.py (Mangum adapter)
backend/main.py (FastAPI entry)
```

**Reason:** `api/index.py` was an attempt to wrap FastAPI with Mangum for serverless execution. This approach is **fundamentally flawed** because:
- It maintains FastAPI's stateful design
- It cannot handle per-route function isolation
- It blocks Vercel's native routing and optimization

In true serverless, **each API route is an independent function file** (e.g., `api/health.py`, `api/check-alerts.py`).

---

## 2. Components That MUST BE CONVERTED (Not Deleted)

### 2.1 API Route Logic → Serverless Functions

**Pattern:**
```
OLD: backend/app/api/v1/endpoints.py with @router.get("/sensor-data")
NEW: api/sensor-data.py with Flask handler function
```

**Conversion Rules:**
- Each route becomes an isolated file in `/api` directory
- Each file exports a `handler(request)` function
- No shared application state
- All dependencies initialized per-request
- All authentication via Firebase token validation per-request

---

### 2.2 Alert Engine → Stateless Function

**Pattern:**
```
OLD: backend/app/services/alert_engine.py (class with instance state)
NEW: api/services/alert_engine_serverless.py (stateless with Firestore)
```

**Conversion Rules:**
- No instance variables for config or state
- Load config from Firestore on every invocation
- Check cooldown via Firestore timestamps, not memory
- Log alerts to Firestore, not SQLite
- Return result and terminate—do not cache anything

---

### 2.3 ThingSpeak Polling → Cron-Triggered Function

**Pattern:**
```
OLD: while True: fetch(); sleep(900)
NEW: api/cron/periodic-alerts.py (triggered by Vercel Cron every 15 min)
```

**Conversion Rules:**
- Function invoked by Vercel Cron on schedule
- Function runs once, completes, and exits
- No sleep, no loop, no persistent process
- Cron authorization via Bearer token in headers
- Execution logged in Vercel Cron dashboard

---

### 2.4 Configuration → Environment Variables Only

**Pattern:**
```
OLD: backend/app/core/config.py with Settings class
NEW: Direct os.getenv() in each function + Firestore for runtime config
```

**Conversion Rules:**
- No configuration classes or singleton patterns
- Environment variables set in Vercel dashboard
- Runtime configuration (thresholds, etc.) stored in Firestore
- No `.env` files in repository
- Only `.env.example` for documentation

---

## 3. Required Repository Restructuring

### 3.1 Delete Entire Directories

**Remove immediately:**

```
backend/
backend/app/
backend/scripts/
backend/data/
backend/__pycache__/
```

**Reason:** The `backend/` directory structure reflects a server-based FastAPI application. Its existence creates confusion about which code is active. In a Vercel serverless project, **only `/api` and `/frontend` directories are relevant**.

---

### 3.2 Enforce Clean Separation

**Required structure:**

```
evara-tds-platform/
├── api/                          # Backend serverless functions ONLY
│   ├── *.py                      # Individual function files
│   ├── services/                 # Shared utility modules
│   ├── cron/                     # Cron-triggered functions
│   ├── firebase_admin.py         # Firebase SDK init
│   ├── auth_middleware.py        # JWT middleware
│   ├── firestore_models.py       # Database helpers
│   └── requirements.txt          # Python dependencies
│
├── frontend/                     # React app ONLY
│   ├── src/
│   ├── package.json
│   └── .env.example
│
├── vercel.json                   # Vercel config (routes, crons)
├── .env.example                  # Backend env template (no secrets)
├── README.md                     # Single authoritative doc
└── [cleanup docs removed]
```

**No other top-level directories.**

---

### 3.3 File Naming Conventions

**Serverless function files must:**
- Be named after their endpoint (e.g., `api/health.py` → `/api/health`)
- Export a `handler(request)` function
- Be independent (no imports from `backend/`)
- Complete execution and return within timeout

**Invalid file names:**
- `server.py`
- `app.py`
- `run.py`
- `worker.py`

These names imply persistent processes.

---

## 4. Documentation Cleanup

### 4.1 Delete Obsolete Documentation

**Remove these files immediately:**

```
CHANGES.md
DONE.md
EMAIL_ALERTS_SETUP.md
FINAL_GUIDE.md
GIT_COMMIT_SUMMARY.md
INCIDENT_MODE_SUMMARY.ts
INTEGRATION_GUIDE.md
LOW_BANDWIDTH_MODE_GUIDE.md
MOTION_SYSTEM_INTEGRATION.md
MULTI_STAKEHOLDER_ARCHITECTURE.md
PRODUCTION_READINESS_AUDIT.md
PROFESSIONAL_ALERT_SETUP.md
QUICK_SETUP.md
QUICK_START.md
DEPLOYMENT_SUMMARY.md
SIMPLE_SETUP.md
TELEGRAM_GROUP_SETUP.md
VERCEL_DEPLOYMENT_GUIDE.md
VERCEL_DEPLOYMENT.md
WHY_NOT_100_PERCENT.md
README.md (old version)
```

**Reason:** These documents were created during iterative development and contain:
- Contradictory deployment instructions
- References to server-based architecture
- Outdated configuration steps
- Redundant setup guides

Multiple README-style documents create confusion about which instructions are current.

---

### 4.2 Consolidate Into Single README

**Keep and update ONLY:**

```
README.md (serverless version)
SERVERLESS_FIREBASE_ARCHITECTURE.md
SERVERLESS_QUICK_START.md
SERVERLESS_MIGRATION_COMPLETE.md
SERVERLESS_CLEANUP_DIRECTIVE.md (this file)
```

**Rename for clarity:**
```
README.md → archive/README_OLD.md
README_SERVERLESS.md → README.md
```

**The new `README.md` must:**
- State explicitly: "This is a serverless application on Vercel"
- Show the current architecture diagram (no FastAPI)
- Reference Firebase as the only database
- Link to deployment guide
- Contain zero references to Docker, Uvicorn, or server processes

---

### 4.3 Archive vs Delete Decision

**Archive (move to `/archive` directory):**
- Old documentation if needed for reference
- Deprecated code if needed for migration context

**Delete permanently:**
- Code that contradicts serverless architecture
- Documentation that would confuse new developers
- Build artifacts (`.db` files, `__pycache__`, `.pyc`)

---

## 5. Naming, Terminology, and Mental Model Alignment

### 5.1 Forbidden Terms in Documentation

**Do not use these words when describing the serverless backend:**

- "server"
- "backend server"
- "running server"
- "start the backend"
- "background process"
- "worker"
- "service running continuously"
- "keep alive"
- "restart the server"

**Reason:** These terms imply persistent, long-running processes. They create mental models incompatible with serverless execution.

---

### 5.2 Required Terminology

**Use these terms consistently:**

- "function" (not "endpoint" or "route")
- "invocation" (not "request handling")
- "event-driven execution" (not "background processing")
- "cron-triggered function" (not "scheduled task")
- "stateless function" (not "API handler")
- "per-request initialization" (not "application startup")
- "Firestore-backed state" (not "in-memory cache")

---

### 5.3 Mental Model Enforcement

**Every developer must internalize:**

1. **Functions are ephemeral.** They start, execute, return, and die.
2. **No memory persists.** Everything stored must go to Firestore.
3. **No global state.** Each invocation is isolated.
4. **Timeout is absolute.** Functions must complete in seconds, not minutes.
5. **Cron jobs are just timed invocations.** They are not "always-on services."

---

### 5.4 Code Comment Standards

**In serverless function files, include these comments:**

```python
"""
Serverless function: /api/check-alerts
Execution: Per HTTP request
Timeout: 10 seconds (Vercel Free) / 60 seconds (Vercel Pro)
State: Stateless - all state in Firestore
Auth: Requires Firebase ID token
"""
```

**This reminds developers of execution constraints.**

---

## 6. Environment and Deployment Hygiene

### 6.1 Environment Variable Management

**Rules:**

1. **No `.env` files in repository**
   - Risk: Accidental secret exposure in Git history
   - Alternative: Vercel Environment Variables dashboard

2. **`.env.example` for documentation only**
   - Contains no actual secrets
   - Shows required variable names with placeholder values
   - Comments explain where to obtain each value

3. **All secrets in Vercel dashboard**
   - Backend project: `FIREBASE_SERVICE_ACCOUNT_KEY`, `TELEGRAM_BOT_TOKEN`, etc.
   - Frontend project: `VITE_FIREBASE_API_KEY`, `VITE_API_URL`, etc.
   - Never committed to Git

4. **No hardcoded secrets in code**
   - Always use `os.getenv("VAR_NAME")`
   - Fail fast if required variables missing

---

### 6.2 Separate Frontend and Backend Deployments

**Critical requirement:** Frontend and backend **must be separate Vercel projects**.

**Reason:**

- **Security isolation:** Backend environment variables (service account keys) never exposed to frontend build
- **Independent scaling:** Frontend served from CDN edge, backend from serverless regions
- **Deployment independence:** Update backend API without rebuilding frontend assets
- **CORS enforcement:** Explicit origin allowlist prevents unauthorized access

**Configuration:**

```
Vercel Project 1: tds-dash-frontend
- Build command: cd frontend && npm run build
- Output: frontend/dist
- Env vars: VITE_* (public, safe to expose)

Vercel Project 2: tds-dash-backend
- No build command (functions only)
- Root: api/ directory
- Env vars: FIREBASE_*, TELEGRAM_* (private, never exposed)
```

---

### 6.3 Git Hygiene

**Before committing:**

1. **Delete build artifacts:**
   ```bash
   find . -name "__pycache__" -exec rm -rf {} +
   find . -name "*.pyc" -delete
   find . -name "*.db" -delete
   rm -rf node_modules/
   rm -rf frontend/dist/
   ```

2. **Verify `.gitignore` contains:**
   ```
   __pycache__/
   *.pyc
   *.db
   .env
   node_modules/
   dist/
   .vercel/
   ```

3. **Remove sensitive files from history if accidentally committed:**
   ```bash
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch .env" \
     --prune-empty --tag-name-filter cat -- --all
   ```

---

## 7. Final Validation Rules

### 7.1 Serverless Compatibility Test

**For every file in `/api`, ask:**

1. **Can this function terminate after execution?**
   - If NO → not serverless
   - If it requires `while True` → not serverless

2. **Does this function assume memory persists between invocations?**
   - If YES → not serverless
   - If it caches data in instance variables → not serverless

3. **Can this function execute within 10-60 seconds?**
   - If NO → not serverless
   - If it polls continuously → not serverless

4. **Does this function store state in Firestore or environment variables only?**
   - If NO → not serverless
   - If it uses SQLite or local files → not serverless

5. **Is this function independent of other functions?**
   - If NO → not serverless
   - If it requires shared application state → not serverless

---

### 7.2 Deployment Readiness Checklist

**Before deploying to production:**

- [ ] All files in `backend/` directory deleted
- [ ] No FastAPI imports in codebase
- [ ] No SQLAlchemy or SQLite references
- [ ] No `while True` loops
- [ ] All API routes are individual files in `/api`
- [ ] All functions use Firebase Admin SDK for auth
- [ ] All state stored in Firestore, never in memory
- [ ] Cron jobs configured in `vercel.json`
- [ ] Environment variables set in Vercel dashboard
- [ ] `.env` not in repository
- [ ] Documentation references serverless only
- [ ] No references to "server" or "background process"

---

### 7.3 Post-Deployment Validation

**After deploying, verify:**

1. **Health check succeeds:**
   ```bash
   curl https://your-backend.vercel.app/api/health
   # Expected: {"status":"healthy","version":"5.0.0-serverless"}
   ```

2. **Functions complete within timeout:**
   - Check Vercel → Deployments → Function Logs
   - No timeout errors (status 504)

3. **Cron jobs execute on schedule:**
   - Check Vercel → Cron Jobs → Execution logs
   - Verify 15-minute intervals

4. **No cold start failures:**
   - First invocation after idle period succeeds
   - Firebase Admin SDK initializes correctly

5. **Firestore writes persist:**
   - Check Firebase Console → Firestore → collections
   - Verify alert logs, readings, state updates

---

## 8. Common Mistakes and How to Avoid Them

### 8.1 Mistake: Leaving Old Code "Just in Case"

**Symptom:** `backend/` directory still exists alongside `api/`

**Problem:** Developers accidentally import from deprecated code, causing runtime errors in production.

**Solution:** Delete `backend/` entirely. If reference needed, create a Git tag before deletion.

---

### 8.2 Mistake: Using `app.py` or `server.py` Naming

**Symptom:** Files named `server.py`, `app.py`, `main.py` in `/api` directory

**Problem:** Names suggest persistent processes, causing confusion about execution model.

**Solution:** Rename to endpoint-specific names (`health.py`, `sensor-data.py`). File name = URL path.

---

### 8.3 Mistake: Caching Config in Module Globals

**Symptom:**
```python
# Module-level variable
CONFIG = load_config()  # Executed once on cold start

def handler(request):
    return CONFIG  # Uses cached config
```

**Problem:** Config loaded on cold start never refreshes. Changes in Firestore ignored.

**Solution:**
```python
def handler(request):
    config = get_firestore_client().collection('config').document('system').get()
    return config  # Fresh every invocation
```

---

### 8.4 Mistake: Expecting Files to Persist

**Symptom:**
```python
with open('cache.json', 'w') as f:
    f.write(data)  # Written on one invocation

# Later invocation:
with open('cache.json', 'r') as f:
    data = f.read()  # File not found!
```

**Problem:** Vercel filesystem is ephemeral. Files do not persist between invocations.

**Solution:** Store data in Firestore, not filesystem.

---

### 8.5 Mistake: Multiple Documentation Sources

**Symptom:** `README.md`, `SETUP.md`, `DEPLOYMENT.md`, `QUICK_START.md` all exist

**Problem:** Developers follow outdated instructions from wrong document.

**Solution:** One `README.md` with current architecture. Archive old docs.

---

## 9. Enforcement Strategy

### 9.1 Code Review Requirements

**Before approving pull requests, verify:**

- No files added to `backend/` directory
- No imports from `backend` package
- No `while True` loops
- No SQLite or SQLAlchemy imports
- No instance variables storing state
- All new functions follow serverless patterns

---

### 9.2 Automated Checks

**Add to CI/CD pipeline:**

```yaml
# .github/workflows/serverless-validation.yml
name: Serverless Validation

on: [pull_request]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Check for forbidden code
        run: |
          # Fail if backend/ directory exists
          if [ -d "backend/" ]; then
            echo "ERROR: backend/ directory must be deleted"
            exit 1
          fi
          
          # Fail if FastAPI imports found
          if grep -r "from fastapi import" api/; then
            echo "ERROR: FastAPI imports not allowed"
            exit 1
          fi
          
          # Fail if SQLAlchemy found
          if grep -r "from sqlalchemy import" api/; then
            echo "ERROR: SQLAlchemy not allowed"
            exit 1
          fi
          
          # Fail if while True found
          if grep -r "while True:" api/; then
            echo "ERROR: Infinite loops not allowed"
            exit 1
          fi
```

---

### 9.3 Onboarding New Developers

**Required reading for all developers:**

1. This cleanup directive (mandatory)
2. Serverless execution model explanation
3. Firebase integration patterns
4. Vercel deployment workflow

**Test understanding with questions:**

- "Where does state persist between function invocations?"
  - Correct: "Firestore"
  - Incorrect: "In memory"

- "How do we run periodic tasks?"
  - Correct: "Vercel Cron Jobs"
  - Incorrect: "Background loops"

- "What happens to local files after a function executes?"
  - Correct: "They are deleted"
  - Incorrect: "They persist"

---

## 10. Migration Execution Plan

### 10.1 Phase 1: Backup and Tag

```bash
# Create safety tag before destructive changes
git tag -a pre-cleanup -m "Before serverless cleanup"
git push origin pre-cleanup

# Create backup branch
git checkout -b backup/pre-cleanup
git push origin backup/pre-cleanup
git checkout main
```

---

### 10.2 Phase 2: Delete Server-Based Code

```bash
# Delete backend directory
rm -rf backend/

# Delete old API adapter
rm api/index.py

# Delete deprecated files
rm backend/periodic_alerts.py backend/setup_and_test.py

# Delete SQLite database
rm *.db

# Commit deletion
git add -A
git commit -m "refactor: remove server-based backend (FastAPI, SQLite, loops)"
git push origin main
```

---

### 10.3 Phase 3: Clean Documentation

```bash
# Delete obsolete docs
rm CHANGES.md DONE.md EMAIL_ALERTS_SETUP.md FINAL_GUIDE.md
rm INTEGRATION_GUIDE.md PRODUCTION_READINESS_AUDIT.md
rm QUICK_SETUP.md DEPLOYMENT_SUMMARY.md VERCEL_DEPLOYMENT.md

# Rename serverless README to main
mv README.md archive/README_OLD.md
mv README_SERVERLESS.md README.md

# Commit cleanup
git add -A
git commit -m "docs: consolidate to single serverless README"
git push origin main
```

---

### 10.4 Phase 4: Verify Deployment

```bash
# Deploy backend
cd api/
vercel --prod

# Test health endpoint
curl https://your-backend.vercel.app/api/health

# Deploy frontend
cd ../frontend/
vercel --prod

# Verify auth flow
# Sign in via frontend, check token validation
```

---

### 10.5 Phase 5: Monitor Production

**For 24 hours after cleanup:**

- Check Vercel → Function Logs for errors
- Check Firebase Console → Firestore for writes
- Check Telegram for periodic reports
- Check Vercel → Cron Logs for execution

**If issues found:**
```bash
# Rollback to pre-cleanup tag
git reset --hard pre-cleanup
git push origin main --force
```

---

## 11. Success Criteria

### 11.1 Repository State

✅ **Zero files in `backend/` directory**
✅ **Zero FastAPI imports in codebase**
✅ **Zero SQLite or SQLAlchemy references**
✅ **Zero infinite loops or background processes**
✅ **All functions in `/api` directory**
✅ **Single `README.md` referencing serverless only**
✅ **No `.env` files in Git**

---

### 11.2 Deployment State

✅ **Backend deployed as Vercel serverless functions**
✅ **Frontend deployed as separate Vercel project**
✅ **All environment variables in Vercel dashboard**
✅ **Cron jobs executing on schedule**
✅ **Firebase authentication working**
✅ **Firestore writes persisting correctly**

---

### 11.3 Developer Experience

✅ **No confusion about which code is active**
✅ **No accidental imports from deprecated code**
✅ **Clear mental model of serverless execution**
✅ **Fast onboarding for new developers**
✅ **Predictable deployment outcomes**

---

## 12. Conclusion

This cleanup directive is **mandatory** for production deployment. The existence of server-based code alongside serverless code creates:

- **Deployment failures** (wrong entry points)
- **Runtime errors** (missing dependencies)
- **Silent bugs** (state not persisting)
- **Developer confusion** (which code is active?)
- **Maintenance burden** (duplicated logic)

Eliminating ambiguity is not about aesthetics—it is about **operational correctness**. A clean, serverless-only codebase ensures:

- **Predictable deployments** (no hidden stateful dependencies)
- **Faster debugging** (clear execution model)
- **Lower costs** (efficient resource utilization)
- **Better scalability** (automatic horizontal scaling)

**This cleanup must be completed before production launch.**
