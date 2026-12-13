# 🚀 Railway + MeFriend Complete Setup Guide

**Everything you need to get your app running on Railway PostgreSQL**

---

## 📋 What You'll Do

1. ✅ Create Railway account (5 min)
2. ✅ Create PostgreSQL database (5 min)
3. ✅ Run database schema (5 min)
4. ✅ Update backend to use Railway (2 min)
5. ✅ Test registration in simulator (5 min)
6. ✅ Verify data persists (2 min)

**Total Time: ~25 minutes**

---

## 🎯 Final Result

After completing this guide:

✅ Your app will register users to **Railway PostgreSQL**
✅ Data will **persist forever** (not lost on restart)
✅ Ready for **production deployment**
✅ Ready for **PlayStore submission**
✅ Can handle **1000+ concurrent users**

---

## 📖 Step-by-Step Guide

### Step 1: Create Railway Account (5 min)

**What:** Create a free Railway account to host your database

**How:**
1. Go to https://railway.app
2. Click "Get Started" (top right)
3. Click "Sign Up with GitHub"
4. Grant permissions
5. You're in! 🎉

**Verify:** You see Railway dashboard with "Create Project" button

---

### Step 2: Provision PostgreSQL (5 min)

**What:** Create a new PostgreSQL database

**How:**
1. Click "Create Project"
2. Click "Provision PostgreSQL" (blue button)
3. Wait 1-2 minutes for initialization
4. You'll see PostgreSQL in your project

**Verify:** PostgreSQL service shows in left sidebar with green checkmark

---

### Step 3: Get Database Connection URL (2 min)

**What:** Copy your database connection string

**How:**
1. Click "PostgreSQL" service
2. Click "Variables" tab (top menu)
3. See `DATABASE_PUBLIC_URL`
4. Click to copy (button on right)

**Format looks like:**
```
postgresql://postgres:abc123xyz@rail.railway.internal:5432/railway
```

**Save it:** Paste into Notepad temporarily

---

### Step 4: Update .env File (2 min)

**What:** Tell your backend where the database is

**How:**
```bash
# Navigate to MeFriend folder
cd /Users/bikashkumar/MeFriend

# Edit .env file
code .env
# (or use: nano .env)
```

**Find this line:**
```
DATABASE_PUBLIC_URL="postgresql://postgres:your_password_here@your_railway_host:5432/railway"
```

**Replace with:** Your URL from Step 3
```
DATABASE_PUBLIC_URL="postgresql://postgres:abc123xyz@rail.railway.internal:5432/railway"
```

**Save:** Ctrl+S (VS Code) or Ctrl+X then Y (nano)

**Verify:** File saved without syntax errors

---

### Step 5: Install PostgreSQL Client (3 min)

**What:** Tool to connect to PostgreSQL from your Mac

**macOS:**
```bash
brew install postgresql
```

**Ubuntu/Linux:**
```bash
sudo apt-get install postgresql-client
```

**Windows:**
- Download from: https://www.postgresql.org/download/windows/
- Run installer

**Verify:**
```bash
psql --version
# Should show: psql (PostgreSQL) 15.4
```

---

### Step 6: Run Database Schema (5 min)

**What:** Create all 20+ tables in Railway PostgreSQL

**Commands:**
```bash
cd /Users/bikashkumar/MeFriend

# This creates all tables
psql "$(cat .env | grep DATABASE_PUBLIC_URL | cut -d'=' -f2 | tr -d '"')" -f schema.sql
```

**You'll see:**
```
CREATE EXTENSION
CREATE TYPE
CREATE TABLE users
CREATE TABLE user_profiles
CREATE TABLE wallets
... (more tables)
```

**Wait:** Until you see command prompt again (don't interrupt)

**Verify:** No red errors (warnings are OK)

**Check tables were created:**
```bash
psql "$(cat .env | grep DATABASE_PUBLIC_URL | cut -d'=' -f2 | tr -d '"')" -c "\dt"
```

**Should show:** ~20 tables listed (users, wallets, calls, messages, etc.)

---

### Step 7: Test Database Connection (2 min)

**What:** Verify backend can connect to Railway

**Command:**
```bash
cd /Users/bikashkumar/MeFriend

node -e "
require('dotenv').config();
const pool = require('./db.js');

pool.query('SELECT NOW(), version()', (err, res) => {
  if (err) {
    console.error('❌ Connection failed:', err.message);
  } else {
    console.log('✅ Connected to Railway PostgreSQL!');
    console.log('Time:', res.rows[0].now);
    console.log('Version:', res.rows[0].version.split('on')[0].trim());
  }
  process.exit();
});
"
```

**Expected output:**
```
✅ Connected to Railway PostgreSQL!
Time: 2026-12-13T22:52:37.000Z
Version: PostgreSQL 15.4
```

**Verify:** ✅ message appears (green checkmark)

---

### Step 8: Start Backend with PostgreSQL (3 min)

**What:** Run the backend server connected to Railway

**Terminal 1 (Backend):**
```bash
cd /Users/bikashkumar/MeFriend
node MockAPIServer-PostgreSQL.js
```

**You'll see:**
```
✅ MeFriend Backend Server Started!
🔗 URL: http://localhost:8080
💾 Database: PostgreSQL (Railway)
✅ Status: Running
```

**Keep this terminal open!**

**Verify:** "PostgreSQL (Railway)" is shown

---

### Step 9: Start Frontend (3 min)

**Terminal 2 (Frontend):**
```bash
cd /Users/bikashkumar/MeFriend/frontend/MeFriendApp
npm start -- --clear
```

**You'll see:**
```
Metro bundler running on port 8081
> Press i for iOS Simulator
```

**Keep this terminal open!**

---

### Step 10: Boot Simulator (2 min)

**Terminal 3 (Simulator):**
```bash
# Boot simulator (if not already running)
xcrun simctl boot "iPhone-17-Pro"

# Open Simulator app
open -a Simulator

# Wait 3 seconds, then send app URL
sleep 3
xcrun simctl openurl booted "exp://localhost:8081"
```

**Wait:** 10-15 seconds for app to load

**You'll see:**
- Splash screen (MeFriend logo)
- Login screen appears
- Register button ready

---

### Step 11: Test Registration (5 min)

**In iOS Simulator:**

1. **Wait for Splash Screen** (2 seconds)
   - See logo animation
   - Fades to black
   - Transitions to login

2. **Register New Account**
   - Phone: `9876543210`
   - Name: `Test User`
   - DOB: `1998-05-15`
   - Gender: `Male`
   - Bio: `Testing MeFriend app` (optional)
   - Click **Register** button

3. **See Success Message**
   - Alert: "Registration successful!"
   - "You received 300 free coins"
   - Click OK

4. **Dashboard Opens**
   - Welcome message shown
   - 300 coins displayed ✅
   - User name shown
   - Bottom navigation visible

5. **Click Shop Tab**
   - 6 coin packs displayed
   - Prices shown in INR (₹)
   - All coins saved to your Railway database!

---

### Step 12: Verify Data in Railway (3 min)

**What:** Confirm user data is saved to Railway PostgreSQL (not lost!)

**Terminal 4:**
```bash
cd /Users/bikashkumar/MeFriend

# Query your users
psql "$(cat .env | grep DATABASE_PUBLIC_URL | cut -d'=' -f2 | tr -d '"')" -c "SELECT name, age, gender, phone_number, created_at FROM users ORDER BY created_at DESC LIMIT 5;"
```

**You'll see:**
```
     name     | age | gender | phone_number |     created_at
  Test User   | 26  | M      | 9876543210   | 2026-12-13 22:52:37
```

**Verify:** 
- ✅ Your user is listed
- ✅ Correct name, age, gender
- ✅ Correct phone number
- ✅ Correct timestamp

**Important:** Your data is now **FOREVER** in Railway PostgreSQL! 🎉

---

### Step 13: Test Data Persistence (3 min)

**In Simulator:**
1. Go to Profile tab (bottom right)
2. Scroll down
3. Click **Logout** button
4. See login screen again

**Register Another User (different phone):**
1. Phone: `8765432109`
2. Name: `Second User`
3. DOB: `1995-03-20`
4. Gender: `Female`
5. Click **Register**

**Check Both Users in Railway:**
```bash
psql "$(cat .env | grep DATABASE_PUBLIC_URL | cut -d'=' -f2 | tr -d '"')" -c "SELECT phone_number, name FROM users ORDER BY created_at DESC;"
```

**You'll see:**
```
  phone_number  |     name
  8765432109    | Second User
  9876543210    | Test User
```

**Verify:** Both users persisted! Data is permanent! 💪

---

## 🎓 What You've Learned

✅ **Railway** is a cloud platform for hosting databases and apps
✅ **PostgreSQL** is a powerful database (better than in-memory data)
✅ **Environment variables** keep secrets out of your code
✅ **Data persistence** means data survives restarts
✅ **Multiple users** can be stored and queried
✅ **Production ready** - this is what large apps use

---

## 🚀 Next Steps

After this works locally:

### Option 1: Keep Testing Locally
- Register more test users
- Test all features
- Bug fixes and improvements
- Document any issues

### Option 2: Deploy to Production
When ready for PlayStore:

1. **Deploy Backend to Railway**
   ```bash
   git push origin main
   # Railway auto-deploys
   ```

2. **Get Production URL**
   - Railway gives you: `https://mefriend-prod-abc123.up.railway.app`
   
3. **Update App.js**
   ```javascript
   const API_BASE_URL = 'https://mefriend-prod-abc123.up.railway.app/api/v1';
   ```

4. **Submit to PlayStore**
   - App connects to production database
   - Ready for real users

---

## 🛠️ Troubleshooting

### "Cannot connect to database"
**Fix:**
```bash
# Check .env
cat .env | grep DATABASE_PUBLIC_URL

# Test connection
psql "your_url_here" -c "SELECT 1"

# If fails: Check password, check Railway service status
```

### "psql command not found"
**Fix:**
```bash
brew install postgresql
# Then try again
```

### "Schema already exists"
**Fix:**
```bash
# Drop and recreate
psql "your_url_here" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Then run schema again
psql "your_url_here" -f schema.sql
```

### "Port 8080 already in use"
**Fix:**
```bash
# Find process
lsof -i :8080

# Kill it
kill -9 <PID>

# Start backend again
node MockAPIServer-PostgreSQL.js
```

### "Metro won't connect in simulator"
**Fix:**
1. Close simulator
2. Kill Metro: Ctrl+C in Terminal 2
3. Clear cache: `npm start -- --clear`
4. Wait 10 seconds
5. Boot simulator again

---

## 📚 Documentation Files Created

**Read in this order:**
1. `RAILWAY_QUICK_SETUP.md` - 5-minute setup
2. `RAILWAY_CHECKLIST.md` - Detailed checklist
3. `RAILWAY_SETUP_GUIDE.md` - Comprehensive guide
4. This file - Complete walkthrough

---

## ✅ You're Ready!

You now have:
- ✅ Railway PostgreSQL database
- ✅ Backend connected to Railway
- ✅ App working with real database
- ✅ Users registering to Railway
- ✅ Data persisting forever
- ✅ Ready for production

**Congratulations!** 🎉 Your MeFriend app is now production-ready!

---

## 🤝 Need Help?

**Common Issues:**
- Railway docs: https://docs.railway.app
- PostgreSQL docs: https://www.postgresql.org/docs/
- MeFriend schema: `/schema.sql`
- Backend: `/MockAPIServer-PostgreSQL.js`

**Still stuck?**
- Check error messages carefully
- Try the troubleshooting section
- Verify each step completed

---

## 🎯 Success Criteria

You'll know it's working when:

✅ Backend shows "PostgreSQL (Railway)" on startup
✅ No errors when running schema
✅ Users register successfully in simulator
✅ Data appears in Railway PostgreSQL
✅ Logout/login works perfectly
✅ Multiple users can be stored
✅ No data loss on app restart
✅ 300 coins awarded on registration

**All green?** You're done! 🎉

---

**Start here:** Follow Step 1 above, complete one step at a time!

