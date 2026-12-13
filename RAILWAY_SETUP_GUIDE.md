# Railway Database Setup - Complete Guide

## Step 1: Create Railway Account & Project

### 1.1 Sign Up / Log In
1. Go to **[railway.app](https://railway.app)**
2. Click **"Sign up"** or **"Log in"** with GitHub
3. Authorize Railway to access your GitHub account
4. You'll be redirected to your Railway dashboard

### 1.2 Create a New Project
1. Click **"Create Project"** (or **"New Project"**)
2. Choose **"Provision PostgreSQL"**
   - This will create a new PostgreSQL database instance
3. Wait for it to initialize (1-2 minutes)
4. You'll see the database connection details

---

## Step 2: Get Database Connection URL

### 2.1 Find Your Database URL
1. In Railway dashboard, click on your **PostgreSQL** service
2. Go to **"Variables"** tab (top menu)
3. You'll see **`DATABASE_PUBLIC_URL`** (copy this)
4. Format: `postgresql://user:password@host:port/database`

**Keep this URL safe!** Don't share it or commit it to GitHub.

---

## Step 3: Connect to Database & Create Schema

### Option A: Using psql (Recommended)
```bash
# Install psql if you don't have it
# macOS: brew install postgresql
# Ubuntu: sudo apt-get install postgresql-client
# Windows: Download PostgreSQL installer

# Connect to your Railway database
psql "PASTE_YOUR_DATABASE_PUBLIC_URL_HERE"

# Inside psql, run:
\i schema.sql

# Verify tables created:
\dt

# Exit:
\q
```

### Option B: Using Railway CLI
```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Connect to your project
railway link <project-id>

# Connect to Postgres shell
railway connect postgres

# Paste the contents of schema.sql and run
```

### Option C: Using pgAdmin (Web Interface)
1. Go to [pgadmin.io](https://pgadmin.io)
2. Register or log in
3. Add server with your Railway database URL
4. Right-click database → Query Tool
5. Copy-paste contents of `schema.sql` and execute

---

## Step 4: Update Backend to Use Railway Database

### 4.1 Create `.env` file
```bash
cd /Users/bikashkumar/MeFriend
cp .env.example .env
```

### 4.2 Edit `.env`
```bash
# Edit the file and add your Railway database URL
nano .env
# or
code .env
```

Add this line:
```
DATABASE_PUBLIC_URL="postgresql://user:password@host:port/database"
```

**Replace** `postgresql://user:password@host:port/database` with your actual Railway URL.

### 4.3 Verify .env is ignored by Git
Check `.gitignore` contains `.env`:
```bash
grep "^\.env$" .gitignore
# Should show: .env
```

---

## Step 5: Update MockAPIServer.js to Use Railway Database

Replace the in-memory data with real PostgreSQL connections.

### 5.1 Install PostgreSQL client
```bash
cd /Users/bikashkumar/MeFriend
npm install pg
```

### 5.2 Create new database connection file: `db.js`

Create file: `/Users/bikashkumar/MeFriend/db.js`

```javascript
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_PUBLIC_URL,
  ssl: {
    rejectUnauthorized: false, // Required for Railway
  },
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

module.exports = pool;
```

---

## Step 6: Test Database Connection

```bash
cd /Users/bikashkumar/MeFriend
node -e "
const pool = require('./db.js');
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ Database connection failed:', err.message);
  } else {
    console.log('✅ Database connected successfully!');
    console.log('Current time:', res.rows[0].now);
  }
  process.exit();
});
"
```

Expected output:
```
✅ Database connected successfully!
Current time: 2026-12-13T22:52:37.000Z
```

---

## Step 7: Verify Database Schema

```bash
cd /Users/bikashkumar/MeFriend
node -e "
const pool = require('./db.js');
pool.query('SELECT table_name FROM information_schema.tables WHERE table_schema = \\'public\\'', (err, res) => {
  if (err) {
    console.error('❌ Error:', err.message);
  } else {
    console.log('✅ Database Tables:');
    res.rows.forEach(row => console.log('  -', row.table_name));
  }
  process.exit();
});
"
```

Expected output:
```
✅ Database Tables:
  - users
  - user_profiles
  - wallets
  - coin_packs
  - coin_transactions
  - calls
  - chats
  - messages
  - conversation_settings
  - conversations
  - ... (more tables)
```

---

## Step 8: Deploy Backend to Railway

### 8.1 Update package.json (add start script)
```json
{
  "scripts": {
    "start": "node MockAPIServer.js",
    "dev": "nodemon MockAPIServer.js"
  }
}
```

### 8.2 Connect to Railway
```bash
cd /Users/bikashkumar/MeFriend
railway link

# Select your project (use arrow keys)
# Press Enter to confirm
```

### 8.3 Add Environment Variables to Railway
```bash
# In Railway dashboard:
# 1. Click on your project
# 2. Create a "New Service"
# 3. Select "GitHub repo" and select your MeFriend repo
# 4. Go to Variables tab
# 5. Add: DATABASE_PUBLIC_URL (from your PostgreSQL service)
# 6. Any other env vars needed
```

### 8.4 Deploy
```bash
# Deploy the service
railway up

# Or through Railway dashboard - it auto-deploys on git push
git add .
git commit -m "Connect backend to Railway PostgreSQL"
git push origin main
```

---

## Step 9: Get Your Production Backend URL

After deployment, Railway will give you a public URL.

Example: `https://mefriend-backend-production.up.railway.app`

Add this to your app:
1. Update `App.js` API_BASE_URL
2. Change from `http://localhost:8080` to your Railway URL

---

## Step 10: Test with App

### 10.1 Update App.js
```javascript
// In App.js, change:
// const API_BASE_URL = 'http://localhost:8080/api/v1';
// To:
const API_BASE_URL = 'https://your-railway-url.up.railway.app/api/v1';
```

### 10.2 Restart Metro bundler
```bash
cd /Users/bikashkumar/MeFriend/frontend/MeFriendApp
npm start -- --clear
```

### 10.3 Test in Simulator
1. Open iOS simulator
2. Register new account
3. Data should be saved in Railway PostgreSQL
4. Log out, log back in
5. Your data persists!

---

## Troubleshooting

### "Cannot find module 'pg'"
```bash
npm install pg
```

### "Invalid connection string"
- Check DATABASE_PUBLIC_URL format
- Must start with `postgresql://`
- Ensure password doesn't have special chars (URL encode if needed)

### "SSL error"
Add to db.js:
```javascript
ssl: {
  rejectUnauthorized: false,
}
```

### "Authentication failed"
- Verify DATABASE_PUBLIC_URL is correct
- Check it has not expired
- Regenerate credentials in Railway dashboard

### "Port already in use"
```bash
# Kill process using port 8080
lsof -i :8080
kill -9 <PID>
```

### "Cannot connect to Railway URL"
- Check internet connection
- Ensure Railway service is running (dashboard shows green status)
- Wait 2-3 minutes after deployment

---

## Security Checklist

✅ **Before Production:**
1. Never commit `.env` to GitHub
2. Use strong DATABASE_PUBLIC_URL password
3. Enable Railway firewall/security rules
4. Set up backups in Railway dashboard
5. Enable SSL/TLS encryption
6. Rotate credentials monthly
7. Use different DB for dev/prod
8. Enable audit logging

✅ **Environment Variables:**
- Keep DATABASE_PUBLIC_URL secret
- Never hardcode credentials in code
- Use Railway's environment variable system
- Rotate keys periodically

---

## Next Steps

After Railway is set up:

1. ✅ Create PostgreSQL database
2. ✅ Run schema.sql against it
3. ✅ Update MockAPIServer.js to use Railway
4. ✅ Deploy backend to Railway
5. ✅ Update App.js with production URL
6. ✅ Test registration in simulator
7. ✅ Verify data persists
8. ✅ Prepare for Google Play submission

---

## Support

- Railway docs: https://docs.railway.app
- PostgreSQL docs: https://www.postgresql.org/docs/
- MeFriend schema: `/schema.sql`
- Backend: `/MockAPIServer.js`

