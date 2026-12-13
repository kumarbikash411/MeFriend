# MeFriend - Quick Start Guide

## 🚀 Start Everything in 3 Steps

### Step 1: Start the Backend API
```bash
cd /Users/bikashkumar/MeFriend
node MockAPIServer.js
```
✅ API running on `http://localhost:8080/api/v1`

### Step 2: Start the Mobile App
```bash
cd /Users/bikashkumar/MeFriend/frontend/MeFriendApp
npm start -- --localhost --clear
```
✅ Metro bundler running on `http://localhost:8081`

### Step 3: Open in Simulator
```bash
# In another terminal:
xcrun simctl boot "57F1458A-8973-447E-B5AD-D40E368CC474"
open -a Simulator
xcrun simctl openurl booted "exp://localhost:8081"
```

## 📱 Test the App

### Register & Create Account
- **Phone Number**: Any number (e.g., 9876543210)
- **Date of Birth**: YYYY-MM-DD format (must be 18+)
- **Example**: 1998-05-15
- **Gender**: Select Male/Female/Other
- **Bio**: Optional
- **Result**: 300 coins added automatically

### Browse All Screens
1. **Home** (🏠) - Dashboard with friends and quick actions
2. **Friends** (👥) - Discover and call friends
3. **Rooms** (🎤) - Join group voice chat rooms
4. **Messages** (💬) - View chats and messages
5. **Shop** (🏪) - Buy coin packs

### Try Features
- **Call a Friend**: Tap 📞 or 📹 button
  - Uses 10 coins for 30-second demo call
  - Coins auto-deducted after call ends
  
- **Buy Coins**: Go to Shop screen
  - Choose any coin pack
  - Tap "Buy" button
  - See success message
  
- **Search Friends**: Use search bar on Friends screen
- **Join Rooms**: Go to Rooms, tap "Join" on any room

## 🎨 App Design Highlights

**Color Scheme**:
- Navy Blue (#1a1a3e) - Primary
- Golden Yellow (#ffc107) - Buttons & Accents
- Cyan (#00d4ff) - Text highlights

**Key UI Elements**:
- Beautiful card-based layouts
- Rounded buttons (12-20px radius)
- Emoji avatars for quick testing
- Bottom navigation bar (always visible)
- Back buttons on all secondary screens

## 📊 App Structure

```
MeFriend/
├── frontend/MeFriendApp/
│   ├── App.js (1,732 lines - main app)
│   ├── index.js (entry point)
│   ├── app.json (Expo config)
│   ├── package.json (dependencies)
│   └── node_modules/
├── MockAPIServer.js (backend)
├── schema.sql (database)
└── docs/ (documentation)
```

## 🔧 Troubleshooting

**Metro bundler not responding**:
```bash
# Kill existing process and restart
ps aux | grep -i "npm start" | grep -v grep | awk '{print $2}' | xargs kill -9
npm start -- --localhost --clear
```

**Simulator doesn't load app**:
```bash
# Try a different simulator
xcrun simctl list devices | grep iPhone
xcrun simctl boot <device-uuid>
xcrun simctl openurl booted "exp://localhost:8081"
```

**Backend not running**:
```bash
# Check if port 8080 is in use
lsof -i :8080
# Start API server
node MockAPIServer.js
```

## 📚 Documentation Files

- **REDESIGN_COMPLETE.md** - Detailed redesign info
- **TESTING_COMPLETE_APP.md** - Complete testing guide
- **QUICK_REFERENCE.md** - API endpoints reference
- **RUNNING_NOW.md** - Current running status

## ✅ What's Implemented

✅ **8 Complete Screens**:
- Splash screen (2s animation)
- Login/Registration
- Dashboard/Home
- Friends Discovery
- Room Friend
- Messages/Chat
- User Profile
- Shop (Coin Store)

✅ **Features**:
- User registration with phone OTP simulation
- Wallet and coin balance display
- Audio/video call initiation
- Coin pack purchases
- Friend search and discovery
- Room browsing with categories
- Chat list with unread badges
- Profile with stats

✅ **API Integration**:
- Health check
- User registration
- Wallet queries
- Call initiation/termination
- Coin purchase

✅ **Beautiful UI**:
- Modern color scheme
- Card-based layouts
- Smooth navigation
- Responsive design

## 🎯 Next Steps

1. **Test all screens** in the simulator
2. **Verify navigation** works smoothly
3. **Test API calls** (register, buy coins, make calls)
4. **Add animations** between screens
5. **Connect to real database** (PostgreSQL)
6. **Integrate real payment** (Google Play Billing)
7. **Add WebSocket** for real-time chat
8. **Implement Agora/ZEGOCLOUD** for real calls

## 📞 Support

For issues with:
- **App development**: Check App.js (1,732 lines)
- **Backend API**: Check MockAPIServer.js
- **Database**: Check schema.sql
- **Expo config**: Check app.json and index.js

---

**Status**: ✅ Complete and Ready to Test
**Last Updated**: 2026-12-13
**Version**: 1.0.0 (MVP)
