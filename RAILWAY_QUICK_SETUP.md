# 🚀 Railway Setup - Quick Guide (5 Minutes)

## Step 1: Create Railway Account (1 min)

1. Go to **[railway.app](https://railway.app)**
2. Click **"Get Started"** (top right)
3. Sign up with **GitHub**
4. Click **Authorize**
5. You're done! Dashboard opens

---

## Step 2: Create PostgreSQL Database (2 min)

1. Click **"Create Project"**
2. Click **"Provision PostgreSQL"**
3. Wait for database to initialize (1-2 min)
4. You'll see PostgreSQL in your project

---

## Step 3: Get Connection URL (1 min)

1. Click **PostgreSQL** service
2. Go to **Variables** tab (top menu)
3. Copy **`DATABASE_PUBLIC_URL`** value
4. It looks like: `postgresql://postgres:xyz@abc.railway.internal:5432/railway`

---

## Step 4: Setup Locally (1 min)

```bash
# 1. Go to MeFriend folder
cd /Users/bikashkumar/MeFriend

# 2. Edit .env file
nano .env

# 3. Find this line:
# DATABASE_PUBLIC_URL="postgresql://postgres:your_password_here@your_railway_host:5432/railway"

# 4. REPLACE with your Railway URL from Step 3
# Example:
# DATABASE_PUBLIC_URL="postgresql://postgres:a1b2c3d4@rail.railway.internal:5432/railway"

# 5. Save file (Ctrl+O, Enter, Ctrl+X in nano)
```

---

## Step 5: Create Database Schema (2 min)

Install PostgreSQL client:
```bash
# macOS
brew install postgresql

# Ubuntu
sudo apt-get install postgresql-client

# Windows
# Download from: https://www.postgresql.org/download/windows/
```

Run schema:
```bash
cd /Users/bikashkumar/MeFriend

# This creates all 20+ tables in Railway
psql "$(cat .env | grep DATABASE_PUBLIC_URL | cut -d'=' -f2 | tr -d '"')" -f schema.sql

# Wait for it to complete (should see: CREATE TABLE messages, etc.)
```

Verify it worked:
```bash
# This should show ~20 tables
psql "$(cat .env | grep DATABASE_PUBLIC_URL | cut -d'=' -f2 | tr -d '"')" -c "\dt"
```

---

## Step 6: Run Backend with PostgreSQL (1 min)

```bash
cd /Users/bikashkumar/MeFriend

# Stop old server (Ctrl+C if running)

# Start new PostgreSQL-connected server
node MockAPIServer-PostgreSQL.js

# You should see:
# ✅ MeFriend Backend Server Started!
# 🔗 URL: http://localhost:8080
# 💾 Database: PostgreSQL (Railway)
```

---

## Step 7: Update App to Use Production Backend (1 min)

In **App.js**, find this line (around line 50):
```javascript
const API_BASE_URL = 'http://localhost:8080/api/v1';
```

For LOCAL testing, keep it as is.

For PRODUCTION (later), change to:
```javascript
const API_BASE_URL = 'https://your-railway-url.up.railway.app/api/v1';
```

---

## Step 8: Test Registration in Simulator (2 min)

```bash
# Terminal 1 - Backend
cd /Users/bikashkumar/MeFriend
node MockAPIServer-PostgreSQL.js

# Terminal 2 - Frontend
cd /Users/bikashkumar/MeFriend/frontend/MeFriendApp
npm start -- --clear

# Terminal 3 - Simulator
xcrun simctl openurl booted "exp://localhost:8081"
```

### In Simulator:
1. **Register** with:
   - Phone: `9876543210`
   - DOB: `1998-05-15`
   - Gender: `Male`
   - Name: `Test User`
2. Click **Register**
3. See **300 coins awarded** ✅
4. Click bottom nav → **Shop** → See coins saved to Railway! 💰

---

## ✅ You're Done!

Your data is now **LIVE** in Railway PostgreSQL! 🎉

- Register users → Data in Railway
- Buy coins → Wallet updated in Railway
- Make calls → Records in Railway
- Log out/in → Data persists forever

---

## Troubleshooting

### "Cannot connect to database"
- Check `.env` has correct DATABASE_PUBLIC_URL
- Make sure password doesn't have special chars (URL encode if needed)
- Wait 2-3 seconds for Railway to initialize

### "psql command not found"
- Install: `brew install postgresql`
- Then try again

### "Port 8080 already in use"
- Kill old process: `lsof -i :8080` → `kill -9 <PID>`

### "Schema errors"
- Drop tables: `psql "url" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"`
- Then run schema again

---

## Next: Deploy to Railway

After local testing works:

```bash
# 1. Push to GitHub
git add .
git commit -m "Connect to Railway PostgreSQL"
git push

# 2. In Railway dashboard, create "New Service" → Select your GitHub repo
# 3. Add DATABASE_PUBLIC_URL variable
# 4. Deploy! 🚀
```

Your backend will get a public URL like:
```
https://mefriend-backend-production.up.railway.app
```

---

## Important: Keep Secrets Safe!

⚠️ **Never commit .env to GitHub**

Add to .gitignore (already done):
```
.env
.env.local
*.pem
```

✅ Check:
```bash
grep "^\.env$" .gitignore
# Should show: .env
```

---

**Happy coding! Your MeFriend app now runs on Railway PostgreSQL.** 🚀

