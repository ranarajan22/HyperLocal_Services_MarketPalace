# 🚀 Deployment Guide

## Prerequisites
- GitHub account
- Vercel account (sign up at vercel.com)
- Render account (sign up at render.com)
- MongoDB Atlas account (for database)
- Stripe account (if using payments)

---

## 📦 Part 1: Deploy Backend on Render

### Step 1: Prepare MongoDB Database
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster or use existing one
3. Click "Connect" → "Connect your application"
4. Copy the connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/database`)

### Step 2: Create Render Web Service
1. Go to [Render Dashboard](https://dashboard.render.com/)
2. Click "New +" → "Web Service"
3. Connect your GitHub repository: `ranarajan22/HyperLocal_Services_MarketPalace`
4. Configure the service:
   - **Name**: `hyperlocal-services-backend` (or your choice)
   - **Region**: Choose closest to you
   - **Branch**: `main`
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free (or paid if needed)

### Step 3: Add Environment Variables on Render
In the "Environment Variables" section, add:

```
MONGODB_URI = your_mongodb_connection_string
JWT_SECRET = your_secure_random_string_here
FRONTEND_URL = https://your-app.vercel.app (you'll update this after Vercel deployment)
STRIPE_SECRET_KEY = your_stripe_secret_key
STRIPE_WEBHOOK_SECRET = your_stripe_webhook_secret
PORT = 5000
NODE_ENV = production
```

**Generate JWT_SECRET**: Run this in terminal:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Step 4: Deploy
1. Click "Create Web Service"
2. Wait for deployment (usually 3-5 minutes)
3. Copy your backend URL: `https://hyperlocal-services-backend.onrender.com`

---

## 🌐 Part 2: Deploy Frontend on Vercel

### Step 1: Create Vercel Project
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "Add New" → "Project"
3. Import your GitHub repository: `ranarajan22/HyperLocal_Services_MarketPalace`

### Step 2: Configure Build Settings
- **Framework Preset**: Create React App
- **Root Directory**: `frontend`
- **Build Command**: `npm run build` (default)
- **Output Directory**: `build` (default)

### Step 3: Add Environment Variables
In "Environment Variables" section, add:

```
REACT_APP_API_URL = https://your-backend.onrender.com (use your Render URL)
REACT_APP_STRIPE_PUBLISHABLE_KEY = your_stripe_publishable_key
```

### Step 4: Deploy
1. Click "Deploy"
2. Wait for deployment (usually 1-2 minutes)
3. Copy your frontend URL: `https://your-app.vercel.app`

### Step 5: Update Backend FRONTEND_URL
1. Go back to Render Dashboard
2. Navigate to your backend service
3. Go to "Environment" tab
4. Update `FRONTEND_URL` with your Vercel URL
5. Save changes (this will trigger a redeploy)

---

## 🔄 Part 3: Update API Configuration in Frontend

You need to ensure your frontend API calls use the environment variable.

Check `frontend/src/api/api.js` or `frontend/src/api/auth.js` - they should use:
```javascript
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
```

---

## ✅ Part 4: Verify Deployment

### Test Backend:
Visit: `https://your-backend.onrender.com/api/health`
Should return: `{"ok": true, "time": "..."}`

### Test Frontend:
Visit: `https://your-app.vercel.app`
Should load your application

---

## 🔧 Common Issues & Solutions

### Issue 1: CORS Errors
**Solution**: Make sure `FRONTEND_URL` on Render matches your Vercel URL exactly (no trailing slash)

### Issue 2: API Not Connecting
**Solution**: Check that `REACT_APP_API_URL` in Vercel has your Render URL

### Issue 3: Database Connection Failed
**Solution**: 
- Check MongoDB Atlas IP whitelist (allow all: `0.0.0.0/0`)
- Verify connection string is correct

### Issue 4: Render Service Sleeping (Free Tier)
**Solution**: Free tier services sleep after 15 min of inactivity. First request may be slow (30-60s).

---

## 🔒 Security Checklist

- ✅ Never commit `.env` files to GitHub
- ✅ Use strong JWT_SECRET (64+ characters)
- ✅ Keep Stripe keys secure
- ✅ Enable MongoDB Atlas IP whitelist (or use 0.0.0.0/0 for cloud hosting)
- ✅ Use HTTPS for both frontend and backend

---

## 📱 Continuous Deployment

Both Vercel and Render support automatic deployments:

- **Push to GitHub** → Automatically redeploys
- **Vercel**: Deploys on every push to `main`
- **Render**: Deploys on every push to `main`

To disable auto-deploy, configure in respective dashboards.

---

## 🎉 You're Done!

Your app is now live:
- **Frontend**: `https://your-app.vercel.app`
- **Backend**: `https://your-backend.onrender.com`

## Next Steps:
1. Test all features (auth, bookings, payments)
2. Set up custom domain (optional)
3. Monitor logs in Render and Vercel dashboards
4. Set up Stripe webhooks (use Render URL + `/api/payments/webhook`)
