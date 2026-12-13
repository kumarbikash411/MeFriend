# 📋 Railway Setup Checklist

**Complete this in order to get your app working with Railway PostgreSQL**

---

## ✅ Phase 1: Create Railway Account (5 min)

- [ ] Go to https://railway.app
- [ ] Sign up with GitHub
- [ ] Authorize Railway
- [ ] Dashboard opens ✓

---

## ✅ Phase 2: Create PostgreSQL Database (5 min)

- [ ] Click "Create Project"
- [ ] Click "Provision PostgreSQL"
- [ ] Wait for initialization (1-2 min)
- [ ] PostgreSQL service shows in project

---

## ✅ Phase 3: Get Connection URL (2 min)

- [ ] Click PostgreSQL service
- [ ] Go to "Variables" tab
- [ ] Copy DATABASE_PUBLIC_URL value
- [ ] Save to Notepad temporarily (you'll need it next)

```
Example format:
postgresql://postgres:abc123xyz@rail.railway.internal:5432/railway
```

---

## ✅ Phase 4: Configure Local .env (2 min)

```bash
# 1. Open .env file
cd /Users/bikashkumar/MeFriend
code .env
# or
nano .env

# 2. Find this line:
# DATABASE_PUBLIC_URL="postgresql://postgres:your_password_here@your_railway_host:5432/railway"

# 3. Replace with your Railway URL from Phase 3

# 4. Save and close
```

- [ ] .env file updated with Railway URL
- [ ] No quotes around the URL value

---

## ✅ Phase 5: Install PostgreSQL Client (3 min)

```bash
# macOS
brew install postgresql

# Ubuntu/Debian
sudo apt-get install postgresql-client

# Or download from: https://www.postgresql.org/download/
```

- [ ] `psql` command installed
- [ ] Test: `psql --version` returns version number

---

## ✅ Phase 6: Create Database Schema (3 min)

```bash
cd /Users/bikashkumar/MeFriend

# This command creates all tables in Railway
psql "$(cat .env | grep DATABASE_PUBLIC_URL | cut -d'=' -f2 | tr -d '"')" -f schema.sql
```

You should see output like:
```
CREATE TABLE users;
CREATE TABLE user_profiles;
CREATE TABLE wallets;
...
CREATE TABLE rooms;
```

- [ ] Schema commands completed without errors
- [ ] No "CREATE EXTENSION" errors
- [ ] No "already exists" errors

**Verify:**
```bash
# Should list ~20 tables
psql "$(cat .env | grep DATABASE_PUBLIC_URL | cut -d'=' -f2 | tr -d '"')" -c "\dt"
```

- [ ] 20+ tables listed
- [ ] Tables include: users, wallets, calls, messages, rooms

---

## ✅ Phase 7: Test Database Connection (2 min)

```bash
cd /Users/bikashkumar/MeFriend

# This tests if backend can connect to Railway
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

Expected output:
```
✅ Connected to Railway PostgreSQL!
Time: 2026-12-13T22:52:37.000Z
Version: PostgreSQL 15.4
```

- [ ] Connection successful
- [ ] Can see database version
- [ ] No SSL or authentication errors

---

## ✅ Phase 8: Start Backend with PostgreSQL (3 min)

**Terminal 1:**
```bash
cd /Users/bikashkumar/MeFriend
node MockAPIServer-PostgreSQL.js
```

Expected output:
```
✅ MeFriend Backend Server Started!
🔗 URL: http://localhost:8080
💾 Database: PostgreSQL (Railway)
```

- [ ] Server started successfully
- [ ] Shows "Database: PostgreSQL (Railway)"
- [ ] Listening on port 8080

**Test endpoint:**
```bash
# In another terminal
curl http://localhost:8080/api/v1/health
# Should return: {"status":"UP", ...}
```

- [ ] Health check returns 200 OK
- [ ] Can see "PostgreSQL (Railway)" in response

---

## ✅ Phase 9: Start Frontend & Simulator (3 min)

**Terminal 2:**
```bash
cd /Users/bikashkumar/MeFriend/frontend/MeFriendApp
npm start -- --clear
```

Expected output:
```
Metro bundler running on port 8081
```

- [ ] Metro bundler starts
- [ ] Shows "Press i for iOS Simulator"

**Terminal 3:**
```bash
# Boot simulator if not already running
xcrun simctl boot "iPhone-17-Pro"

# Open simulator
open -a Simulator

# Send app URL
xcrun simctl openurl booted "exp://localhost:8081"
```

- [ ] Simulator boots
- [ ] App bundle loads
- [ ] Splash screen appears

---

## ✅ Phase 10: Test Registration (3 min)

### In iOS Simulator:

1. **Wait for Splash** (2 seconds)
   - [ ] Logo appears
   - [ ] Fades out automatically

2. **See Login Screen**
   - [ ] "Register" button visible
   - [ ] Input fields empty

3. **Register Account**
   - [ ] Phone: `9876543210`
   - [ ] Name: `Test User`
   - [ ] DOB: `1998-05-15` (Age 26, valid)
   - [ ] Gender: `Male`
   - [ ] Bio: `Test bio` (optional)
   - [ ] Click **Register**

4. **See Success Message**
   - [ ] "Registration successful!"
   - [ ] "300 coins awarded" ✅
   - [ ] Dashboard opens

5. **Check Coins Display**
   - [ ] Dashboard shows 300 coins
   - [ ] User name displayed
   - [ ] Welcome message shown

6. **Go to Shop**
   - [ ] Click bottom nav "Shop" tab
   - [ ] See 6 coin packs
   - [ ] All prices displayed correctly

7. **Verify Data in Railway**
   - In another terminal:
   ```bash
   cd /Users/bikashkumar/MeFriend
   psql "$(cat .env | grep DATABASE_PUBLIC_URL | cut -d'=' -f2 | tr -d '"')" -c "SELECT name, age, gender FROM users LIMIT 5;"
   ```
   - [ ] Your test user is listed in Railway!
   - [ ] Shows name, age, gender correctly

- [ ] Registration successful
- [ ] 300 coins awarded
- [ ] User data appears in Railway PostgreSQL

---

## ✅ Phase 11: Test All Features (5 min)

In simulator, test each tab:

**Dashboard Tab:**
- [ ] Welcome message shown
- [ ] Coins balance displayed (300)
- [ ] User info displayed

**Friends Tab:**
- [ ] Friends list appears
- [ ] Can search for friends
- [ ] Call buttons work (📞 and 📹)

**Rooms Tab:**
- [ ] 6 rooms listed
- [ ] Category filters work
- [ ] Can join rooms

**Messages Tab:**
- [ ] Recent messages listed
- [ ] Can see chat bubbles
- [ ] Unread counts shown

**Profile Tab:**
- [ ] User info displayed
- [ ] Age and gender shown
- [ ] Edit button visible

**Shop Tab:**
- [ ] 6 coin packs displayed
- [ ] Prices shown in INR
- [ ] Can click "Buy" buttons

- [ ] All tabs accessible
- [ ] Data displays correctly
- [ ] No crashes or errors

---

## ✅ Phase 12: Verify Data Persistence (3 min)

**In Simulator:**
1. Go to Profile → Scroll down → Logout
2. See login screen again
3. Register with DIFFERENT phone number: `8765432109`
4. Register successfully

**In Terminal (verify 2 users in Railway):**
```bash
psql "$(cat .env | grep DATABASE_PUBLIC_URL | cut -d'=' -f2 | tr -d '"')" -c "SELECT phone_number, name, created_at FROM users ORDER BY created_at DESC LIMIT 5;"
```

Should show:
```
  phone_number  |   name    |         created_at
  8765432109    | Test User | 2026-12-13 22:52:37
  9876543210    | Test User | 2026-12-13 22:51:12
```

- [ ] Multiple users stored in Railway
- [ ] Data persists across sessions
- [ ] Timestamps are correct

---

## ✅ Phase 13: Prepare for PlayStore (Later)

When ready to submit to PlayStore:

- [ ] Update App.js with production Railway URL
- [ ] Deploy backend to Railway (via GitHub push)
- [ ] Get production database URL
- [ ] Add Google Play Billing config
- [ ] Add Firebase notifications config
- [ ] Update privacy policy
- [ ] Create PlayStore screenshots
- [ ] Submit for review

For now: ✅ LOCAL TESTING COMPLETE

---

## 🎉 You're Done!

Your MeFriend app is now:
- ✅ Connected to Railway PostgreSQL
- ✅ Running with real database (not in-memory)
- ✅ Ready for user testing
- ✅ Ready for production deployment

---

## 📞 Support

If anything fails:

1. **Connection errors:**
   ```bash
   # Check .env
   cat .env | grep DATABASE_PUBLIC_URL
   
   # Test connection
   psql "your_url_here" -c "SELECT 1"
   ```

2. **Schema errors:**
   ```bash
   # Check tables exist
   psql "your_url_here" -c "\dt"
   ```

3. **Port conflicts:**
   ```bash
   # Find what's using port 8080
   lsof -i :8080
   
   # Kill it
   kill -9 <PID>
   ```

4. **Metro not loading:**
   - Close simulator
   - Kill Metro (Ctrl+C)
   - Run: `npm start -- --clear`
   - Wait 10 seconds
   - Open simulator

---

**Next Step:** Read `RAILWAY_QUICK_SETUP.md` for detailed setup guide!

