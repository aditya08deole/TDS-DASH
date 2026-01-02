# Vercel Deployment Guide
## Evara TDS Platform - Complete Deployment Instructions

**Date**: January 2, 2026  
**Target**: Vercel Serverless Platform  
**Status**: Ready for Deployment ✅

---

## 📋 Pre-Deployment Checklist

### Local Testing
- [ ] `npm install` completed successfully
- [ ] `npm run build` completes without errors
- [ ] `.env` file configured with all required variables
- [ ] Production validation passes (check browser console)
- [ ] No TypeScript errors (`npm run type-check`)
- [ ] All routes accessible
- [ ] Authentication working
- [ ] Map rendering correctly
- [ ] Motion systems initialized (check console logs)

### Code Readiness
- [ ] All changes committed to git
- [ ] `main.tsx` updated with `initializePlatform()`
- [ ] `App.tsx` updated with `useSystemIntegration()`
- [ ] No sensitive data in code (API keys, passwords)
- [ ] `.env` is in `.gitignore`
- [ ] `vercel.json` configuration present

---

## 🔐 Required Environment Variables for Vercel

### Step 1: Access Vercel Dashboard

1. Go to [vercel.com](https://vercel.com)
2. Select your project (or import from GitHub)
3. Go to **Settings** → **Environment Variables**

### Step 2: Add Required Variables

#### Core Configuration (REQUIRED)

| Variable Name | Description | Example Value |
|--------------|-------------|---------------|
| `VITE_API_URL` | Backend API endpoint | `https://your-api.vercel.app` |
| `VITE_MAP_PROVIDER` | Map service provider | `mapbox` |
| `VITE_MAPBOX_TOKEN` | Mapbox access token | `pk.eyJ1...` (get from mapbox.com) |

**How to get Mapbox token**:
1. Go to [account.mapbox.com](https://account.mapbox.com/)
2. Sign in or create account
3. Navigate to **Access Tokens**
4. Create new token or copy default public token
5. Paste into `VITE_MAPBOX_TOKEN` in Vercel

#### Optional Configuration (RECOMMENDED)

| Variable Name | Description | Default | Production Value |
|--------------|-------------|---------|-----------------|
| `VITE_API_TIMEOUT` | API request timeout (ms) | `10000` | `10000` |
| `VITE_AUTH_PROVIDER` | Auth method | `internal` | `internal` or `oauth` |
| `VITE_SESSION_TIMEOUT` | Session duration (ms) | `3600000` | `3600000` (1 hour) |
| `VITE_ENABLE_WALL_MODE` | Enable wall display mode | `true` | `true` |
| `VITE_ENABLE_LOW_BANDWIDTH` | Enable bandwidth adaptation | `true` | `true` |
| `VITE_ENABLE_INCIDENT_MODE` | Enable incident focus mode | `true` | `true` |

#### Monitoring (OPTIONAL)

| Variable Name | Description | Get From |
|--------------|-------------|----------|
| `VITE_SENTRY_DSN` | Error tracking | [sentry.io](https://sentry.io) |
| `VITE_ANALYTICS_ID` | Google Analytics | [analytics.google.com](https://analytics.google.com) |

### Step 3: Configure Variable Scope

For each variable:
- **Environments**: Select `Production`, `Preview`, `Development` (or just Production for secrets)
- **Targets**: Leave default (all branches)
- Click **Save**

---

## 🚀 Deployment Methods

### Method 1: GitHub Integration (RECOMMENDED)

1. **Connect Repository**:
   ```bash
   # Push your code to GitHub
   git add .
   git commit -m "Add production integration"
   git push origin main
   ```

2. **Import to Vercel**:
   - Go to [vercel.com/new](https://vercel.com/new)
   - Click "Import Git Repository"
   - Select your GitHub repo
   - Vercel auto-detects framework (Vite + Python)

3. **Configure Build**:
   - Framework Preset: **Vite**
   - Root Directory: `./` (leave blank)
   - Build Command: `cd frontend && npm install && npm run build`
   - Output Directory: `frontend/dist`
   - Install Command: `npm install`

4. **Deploy**:
   - Click "Deploy"
   - Vercel builds and deploys automatically
   - Get URL: `https://your-project.vercel.app`

### Method 2: Vercel CLI

1. **Install Vercel CLI**:
   ```bash
   npm install -g vercel
   ```

2. **Login**:
   ```bash
   vercel login
   ```

3. **Deploy**:
   ```bash
   # Development preview
   vercel
   
   # Production deployment
   vercel --prod
   ```

4. **Set Environment Variables via CLI**:
   ```bash
   vercel env add VITE_API_URL production
   vercel env add VITE_MAPBOX_TOKEN production
   # Enter values when prompted
   ```

---

## 📁 Project Structure for Vercel

Your `vercel.json` should be configured:

```json
{
  "version": 2,
  "builds": [
    {
      "src": "api/index.py",
      "use": "@vercel/python"
    },
    {
      "src": "frontend/package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "frontend/dist"
      }
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "/api/index.py"
    },
    {
      "src": "/assets/(.*)",
      "dest": "/frontend/assets/$1"
    },
    {
      "src": "/(.*\\.(js|css|ico|png|jpg|jpeg|svg|woff|woff2))",
      "dest": "/frontend/$1"
    },
    {
      "src": "/(.*)",
      "dest": "/frontend/index.html"
    }
  ],
  "env": {
    "NODE_VERSION": "18"
  }
}
```

---

## 🔍 Post-Deployment Verification

### 1. Check Deployment Logs

In Vercel Dashboard → **Deployments** → Select latest:
- ✅ Build completed successfully
- ✅ No error messages
- ✅ All environment variables loaded

### 2. Test Frontend

Visit: `https://your-project.vercel.app`

**Check Console** (F12):
```
[Platform] Starting initialization...
[Platform] Running production validation...
[ProductionValidation] Starting system validation...
✅ Environment: All required environment variables present
✅ RBAC: Role configuration valid
✅ Motion System: Motion coordinator initialized
✅ Design Tokens: Design tokens loaded
✅ Accessibility: Accessibility features supported
✅ Browser Compatibility: All required features supported
✅ API Connectivity: API health check successful
[ProductionValidation] System validation PASSED
[Platform] ✅ Initialization complete
```

**If you see errors**:
- Check environment variables are set correctly
- Verify Mapbox token is valid
- Check API URL is accessible
- Review build logs in Vercel dashboard

### 3. Test Core Flows

- [ ] **Login**: Navigate to `/login`, authenticate
- [ ] **Dashboard**: See devices, incidents
- [ ] **Map**: Map loads with markers
- [ ] **Incident Mode**: Click incident → enters focused mode
- [ ] **Role Switching**: Change role if admin
- [ ] **Wall Mode**: Switch to wall display
- [ ] **Motion System**: Verify animations (check for pulses on critical alerts)

### 4. Test API Endpoints

```bash
# Health check
curl https://your-project.vercel.app/api/health

# Should return:
# {"status": "healthy", "timestamp": "..."}
```

### 5. Monitor Performance

In Vercel Dashboard → **Analytics**:
- ✅ First Contentful Paint (FCP) < 3s
- ✅ Time to Interactive (TTI) < 5s
- ✅ No 500 errors
- ✅ API response times < 1s

---

## 🐛 Troubleshooting

### Issue: "Production validation failed"

**Symptoms**: Red error screen, app won't load

**Causes**:
1. Missing environment variables
2. Invalid Mapbox token
3. API URL unreachable

**Solutions**:
```bash
# Check environment variables
vercel env ls

# Add missing variable
vercel env add VITE_API_URL production

# Redeploy
vercel --prod
```

### Issue: Map not loading

**Symptoms**: Blank map area

**Causes**:
1. `VITE_MAPBOX_TOKEN` not set or invalid
2. `VITE_MAP_PROVIDER` not set

**Solutions**:
1. Verify token in Vercel dashboard
2. Test token locally:
   ```bash
   curl "https://api.mapbox.com/v4/mapbox.mapbox-streets-v8/0/0/0.mvt?access_token=YOUR_TOKEN"
   # Should return binary data, not 401 error
   ```
3. Regenerate token if invalid
4. Redeploy after updating token

### Issue: "RBAC validation failed"

**Symptoms**: Console error about role configuration

**Causes**:
- Code mismatch between backend and frontend roles

**Solutions**:
1. Check `backend/app/core/permissions.py` roles match `frontend/src/utils/rbacAdapter.ts` mappings
2. Redeploy both frontend and backend
3. Clear browser cache

### Issue: Animations not working

**Symptoms**: No motion, static UI

**Causes**:
1. Anime.js not loaded
2. Motion coordinator not initialized
3. Reduced motion enabled

**Solutions**:
1. Check console for motion coordinator logs
2. Verify `initializePlatform()` called in `main.tsx`
3. Check `prefers-reduced-motion` setting:
   ```javascript
   window.matchMedia('(prefers-reduced-motion: reduce)').matches
   // Should be false for animations
   ```

### Issue: Build fails

**Symptoms**: Vercel build error

**Common Causes**:
1. TypeScript errors
2. Missing dependencies
3. Import path errors

**Solutions**:
```bash
# Test build locally
cd frontend
npm run build

# Check for errors
npm run type-check

# Install missing dependencies
npm install

# Commit and redeploy
git add .
git commit -m "Fix build errors"
git push
```

---

## 🔒 Security Best Practices

### 1. Environment Variables
- ✅ Never commit `.env` to git
- ✅ Use Vercel's encrypted environment variables
- ✅ Rotate tokens regularly
- ✅ Use different tokens for dev/prod

### 2. API Security
- ✅ Enable CORS restrictions
- ✅ Implement rate limiting
- ✅ Use HTTPS only
- ✅ Validate all inputs

### 3. Authentication
- ✅ Use secure session tokens
- ✅ Implement session timeout
- ✅ Hash passwords (bcrypt)
- ✅ Enable CSRF protection

---

## 📊 Monitoring Setup

### Vercel Analytics (Included)
- Enable in Vercel Dashboard → **Analytics**
- Tracks page views, performance, errors

### Sentry (Recommended)

1. **Create Sentry Project**:
   - Go to [sentry.io](https://sentry.io)
   - Create new project
   - Select "React" framework
   - Copy DSN

2. **Add to Vercel**:
   ```bash
   vercel env add VITE_SENTRY_DSN production
   # Paste DSN when prompted
   ```

3. **Install Sentry SDK**:
   ```bash
   cd frontend
   npm install @sentry/react @sentry/tracing
   ```

4. **Initialize in App** (already done if using template):
   ```typescript
   import * as Sentry from '@sentry/react';
   
   if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
     Sentry.init({
       dsn: import.meta.env.VITE_SENTRY_DSN,
       environment: 'production',
       tracesSampleRate: 1.0,
     });
   }
   ```

---

## 🎯 Production Checklist

Before announcing to users:

### Functionality
- [ ] All pages accessible
- [ ] Authentication working
- [ ] Map rendering
- [ ] Incidents detected and displayed
- [ ] Alerts triggering correctly
- [ ] Notifications sending (email/Telegram)
- [ ] Data refreshing automatically
- [ ] Filters working
- [ ] Export functionality

### Performance
- [ ] Page load < 3s
- [ ] API responses < 1s
- [ ] Map interactions smooth
- [ ] Animations not janky
- [ ] No memory leaks

### Accessibility
- [ ] Keyboard navigation works
- [ ] Screen reader tested (basic)
- [ ] Color contrast verified
- [ ] Reduced motion respected
- [ ] Focus indicators visible

### Security
- [ ] All API keys in environment variables
- [ ] HTTPS enforced
- [ ] CORS configured
- [ ] Rate limiting enabled
- [ ] Authentication required for sensitive routes

### Documentation
- [ ] README updated with deployment URL
- [ ] Operator training materials available
- [ ] API documentation current
- [ ] Incident response procedures documented

---

## 📞 Support

### Vercel Issues
- Documentation: [vercel.com/docs](https://vercel.com/docs)
- Support: [vercel.com/support](https://vercel.com/support)
- Community: [github.com/vercel/vercel/discussions](https://github.com/vercel/vercel/discussions)

### Platform Issues
- Check browser console for validation errors
- Review `PRODUCTION_READINESS_AUDIT.md`
- Review `INTEGRATION_GUIDE.md`
- Check Vercel deployment logs

---

## 🎉 Success Criteria

Your deployment is successful when:

✅ **Frontend loads** without errors  
✅ **Production validation passes** (check console)  
✅ **Authentication works** (login/logout)  
✅ **Map displays** with device markers  
✅ **Incidents trigger** focused mode  
✅ **Motion system** coordinates animations  
✅ **Role switching** works for admins  
✅ **API connectivity** verified (health check)  
✅ **Performance acceptable** (< 3s load)  
✅ **No console errors** in production  

---

**Once deployed, your platform is ready for 24×7 government-grade operations!** 🚀
