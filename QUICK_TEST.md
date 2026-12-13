# ⚡ 60-Second Quick Test

Your MeFriend simulator is **running right now** at **http://localhost:8080**

## Copy & Paste These Commands

### 1️⃣ Health Check (5 seconds)
```bash
curl http://localhost:8080/api/v1/health
```
Expected: `"status": "UP"`

### 2️⃣ Register Alice (10 seconds)
```bash
curl -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","phoneNumber":"9999999991","dob":"2000-01-15","gender":"FEMALE","language":"English","interests":["Music"],"bio":"Hi!"}'
```
Save the user ID: `user_1004` (or whatever number you get)

### 3️⃣ Register Bob (10 seconds)
```bash
curl -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Bob","phoneNumber":"9999999992","dob":"2000-05-20","gender":"MALE","language":"Hindi","interests":["Sports"],"bio":"Hey!"}'
```
Save this user ID too: `user_1005`

### 4️⃣ View Coin Packs (5 seconds)
```bash
curl http://localhost:8080/api/v1/coin-packs | jq '.packs | .[] | "\(.name): ₹\(.price) = \(.coins) coins"'
```

### 5️⃣ Check Wallets (5 seconds)
```bash
# Replace user_1004 and user_1005 with your actual IDs
curl http://localhost:8080/api/v1/wallet/user_1004 | jq '.balance'
curl http://localhost:8080/api/v1/wallet/user_1005 | jq '.balance'
```
Both should show: `300` (free demo coins)

### 6️⃣ Alice Calls Bob (10 seconds)
```bash
curl -X POST http://localhost:8080/api/v1/calls/initiate \
  -H "Content-Type: application/json" \
  -d '{"callerId":"user_1004","receiverId":"user_1005","callType":"AUDIO"}'
```
Get the Call ID from response: `1797175900532_axjkv71nm`

### 7️⃣ End Call (10 seconds)
```bash
# 3-minute call = 180 seconds = 30 coins (10 coins/min)
curl -X POST http://localhost:8080/api/v1/calls/1797175900532_axjkv71nm/end \
  -H "Content-Type: application/json" \
  -d '{"durationSeconds":180}'
```

That's it! You've now:
✅ Registered 2 users
✅ Checked wallets
✅ Made a call
✅ Verified billing works

**Total time: 60 seconds**

---

## 🌐 Browser Experience

Open **http://localhost:8080/** for a nice web interface!

---

## 📚 For More Examples

See **TESTING_GUIDE.md** for 20+ complete examples.

---

## 🎯 Next Steps

1. Try the commands above
2. Read SIMULATOR_README.md
3. Follow TESTING_GUIDE.md examples
4. Build your mobile app!

**Happy testing! 🚀**
