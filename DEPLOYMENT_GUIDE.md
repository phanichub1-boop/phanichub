# Deployment Guide - Phanic Computer Hub

## Overview
- **Frontend**: Hosted on GitHub Pages (via `docs/` folder) + Namecheap custom domain
- **Backend**: Hosted on Render.com
- **Database**: MySQL on Render.com

---

## Step 1: Deploy Backend to Render

### Prerequisites
1. GitHub account with your code pushed
2. Render.com account (free tier available)

### Steps:
1. **Push your code to GitHub** (if not already)
   ```bash
   git add .
   git commit -m "Prepare for deployment"
   git push origin main
   ```

2. **Create Render account**
   - Visit https://render.com
   - Sign up with GitHub

3. **Create new Web Service**
   - Click "New +" → "Web Service"
   - Connect GitHub repository
   - Select your `phanichub` repo
   - Choose `backend` directory as root
   - Settings:
     - **Name**: `phanichub-backend`
     - **Environment**: Node
     - **Region**: Ohio (or closest to you)
     - **Plan**: Free
     - **Build Command**: `npm install`
     - **Start Command**: `npm start`

4. **Add Environment Variables**
   In Render dashboard, go to "Environment" and add:
   ```
   PORT=3000
   NODE_ENV=production
   DB_TYPE=mysql
   ```

5. **Add Database** (MySQL)
   - In Render dashboard: "New +" → "MySQL"
   - **Name**: `phanichub-db`
   - **Database**: `phanichub`
   - **User**: `phanichub_user`
   - **Plan**: Free
   - Copy connection details to your backend environment variables

6. **Get your backend URL**
   - After deployment, Render shows: `https://phanichub-backend.onrender.com`
   - Update the frontend API URL with this (already done in `docs/script.js`)

---

## Step 2: Enable GitHub Pages

### Steps:
1. Go to **GitHub Repository Settings**
2. Scroll to **Pages** section
3. Under "Build and deployment":
   - **Source**: Deploy from a branch
   - **Branch**: main (or your branch)
   - **Folder**: `/docs`
   - Click **Save**

4. GitHub will show your site URL: `https://username.github.io/phanichub`

---

## Step 3: Connect Namecheap Domain

### Prerequisites
- Active domain on Namecheap (e.g., `phanicglobal.com`)

### Steps:
1. **In GitHub**
   - Go to repo **Settings** → **Pages**
   - Under "Custom domain", enter: `phanicglobal.com`
   - Click **Save**
   - GitHub creates a `CNAME` file automatically

2. **In Namecheap Dashboard**
   - Go to **Domain List** → Select your domain
   - Click **Manage**
   - Go to **Advanced DNS**

3. **Update DNS Records**
   - Add/Update these A records:
     ```
     A Record: 185.199.108.153
     A Record: 185.199.109.153
     A Record: 185.199.110.153
     A Record: 185.199.111.153
     ```
   - **CNAME Record**: 
     - Host: `www`
     - Value: `username.github.io`
     - TTL: 3600 (or Automatic)

4. **Wait for DNS Propagation** (5-24 hours)
   - Check status: `nslookup phanicglobal.com`

---

## Step 4: Configure Backend API URL

The frontend is already set to:
```javascript
const API_BASE_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:3000/api'
    : 'https://phanichub-backend.onrender.com/api';
```

**After deploying to Render**, replace `phanichub-backend.onrender.com` with your actual Render URL.

---

## Step 5: Enable HTTPS

1. **GitHub Pages**: Automatically handles HTTPS when custom domain is set
2. **Render**: Automatically provides HTTPS
3. Go back to GitHub **Settings** → **Pages** → Check "Enforce HTTPS"

---

## User Login Flow

```
User on phanicglobal.com (GitHub Pages - Frontend)
    ↓
Enters credentials in login form
    ↓
Frontend sends POST to: https://phanichub-backend.onrender.com/api/login
    ↓
Backend validates against MySQL database
    ↓
Returns JWT token
    ↓
Frontend stores token in localStorage
    ↓
Subsequent API calls include token in Authorization header
    ↓
Backend validates token and processes request
```

---

## Troubleshooting

### Frontend shows 404
- Check if GitHub Pages is enabled in Settings
- Verify CNAME file exists in `docs/` folder
- Wait for DNS propagation

### Login fails
- Check Render backend is running: Visit `https://phanichub-backend.onrender.com`
- Check database connection in Render logs
- Verify API URL in `docs/script.js` is correct

### Database connection errors
- Verify MySQL credentials in Render environment variables
- Check database is deployed successfully
- View logs in Render dashboard: **Web Service** → **Logs**

### "Mixed content" error
- Ensure backend uses HTTPS: `https://phanichub-backend.onrender.com`
- Enable HTTPS enforcement in GitHub Pages settings

---

## Local Development

1. **Start Backend**
   ```bash
   cd backend
   npm install
   npm run dev  # Uses nodemon for auto-reload
   ```
   Runs on `http://localhost:3000`

2. **Start Frontend**
   - Open `frontend/index.html` in browser
   - Or use a local server:
     ```bash
     # Using Python
     python -m http.server 8000 -d frontend
     
     # Or Node.js
     npx http-server frontend -p 8000
     ```
   - Visit `http://localhost:8000`

---

## Database Setup

### First Time Setup
1. Create database in MySQL:
   ```sql
   CREATE DATABASE phanichub;
   USE phanichub;
   ```

2. Backend automatically creates tables on first run (check `server.js`)

### Backup Database
```bash
# Export
mysqldump -h [host] -u [user] -p [password] phanichub > backup.sql

# Import
mysql -h [host] -u [user] -p [password] phanichub < backup.sql
```

---

## Environment Variables Cheatsheet

### Backend (.env file)
```
DB_HOST=           # MySQL host
DB_USER=           # MySQL username
DB_PASSWORD=       # MySQL password
DB_NAME=phanichub  # Database name
JWT_SECRET=        # Secret key for JWT tokens (change in production!)
PORT=3000
NODE_ENV=production
DB_TYPE=mysql
```

### Frontend (docs/script.js)
- Already configured with dynamic API URL
- Uses `https://phanichub-backend.onrender.com/api` in production

---

## Security Checklist

- ✅ .env file in .gitignore (never commit secrets)
- ✅ JWT_SECRET changed to strong random string
- ✅ HTTPS enabled on both frontend and backend
- ✅ CORS configured in backend (currently allows all - consider restricting)
- ✅ Password hashing with bcryptjs enabled
- ✅ MySQL credentials securely stored in Render environment

---

## Next Steps

1. Deploy backend to Render
2. Enable GitHub Pages
3. Configure Namecheap DNS
4. Test login functionality
5. Monitor logs for errors
6. Set up error tracking (optional)

For questions: Check Render docs at https://render.com/docs
