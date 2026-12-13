# 🧪 MeFriend API Testing Guide

## ✅ Server Status

Your MeFriend Mock API Simulator is now running on **http://localhost:8080**

The mock server includes:
- ✅ All 9 core API endpoints
- ✅ In-memory database (simulates PostgreSQL)
- ✅ Realistic responses with proper error handling
- ✅ Coin system with pricing
- ✅ Call billing logic
- ✅ User management
- ✅ Web UI dashboard

---

## 🚀 Quick Test (2 Minutes)

### 1. Health Check
```bash
curl http://localhost:8080/api/v1/health
```

**Expected Response:**
```json
{
  "status": "UP",
  "timestamp": "2026-12-13T15:28:24.551Z",
  "version": "1.0.0",
  "environment": "mock-simulator"
}
```

### 2. Register Your First User
```bash
curl -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alice",
    "phoneNumber": "9876543210",
    "dob": "2000-01-15",
    "gender": "FEMALE",
    "language": "English",
    "interests": ["Music", "Movies"],
    "bio": "Loves talking to friends!"
  }'
```

**Expected Response:**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "user_1000",
    "name": "Alice",
    "phoneNumber": "9876543210",
    "createdAt": "2026-12-13T15:28:30.123Z",
    "profile": {
      "userId": "user_1000",
      "bio": "Loves talking to friends!",
      "interests": ["Music", "Movies"],
      "languages": ["English"],
      "profilePhoto": "https://api.example.com/photos/user_1000",
      "postsCount": 0,
      "followersCount": 0,
      "followingCount": 0
    }
  },
  "wallet": {
    "balance": 300,
    "userId": "user_1000"
  }
}
```

**Save the user ID:** `user_1000`

### 3. Check Your Wallet
```bash
curl http://localhost:8080/api/v1/wallet/user_1000
```

**Expected Response:**
```json
{
  "userId": "user_1000",
  "balance": 300,
  "currency": "coins",
  "totalSpent": 0,
  "totalEarned": 0,
  "transactions": []
}
```

### 4. Register Another User
```bash
curl -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Bob",
    "phoneNumber": "9876543211",
    "dob": "1998-05-20",
    "gender": "MALE",
    "language": "Hindi",
    "interests": ["Cricket", "Gaming"],
    "bio": "Cricket enthusiast!"
  }'
```

**Save this user ID:** `user_1001`

### 5. View Coin Packs
```bash
curl http://localhost:8080/api/v1/coin-packs
```

**Expected Response:**
```json
{
  "packs": [
    {
      "id": 1,
      "coins": 60,
      "price": 10,
      "currency": "INR",
      "name": "Starter",
      "pricePerCoin": "0.17"
    },
    {
      "id": 2,
      "coins": 260,
      "price": 40,
      "currency": "INR",
      "name": "Basic",
      "pricePerCoin": "0.15"
    },
    {
      "id": 3,
      "coins": 700,
      "price": 99,
      "currency": "INR",
      "name": "Popular",
      "pricePerCoin": "0.14"
    },
    {
      "id": 4,
      "coins": 1500,
      "price": 199,
      "currency": "INR",
      "name": "Value",
      "pricePerCoin": "0.13"
    },
    {
      "id": 5,
      "coins": 4000,
      "price": 499,
      "currency": "INR",
      "name": "Super",
      "pricePerCoin": "0.12"
    },
    {
      "id": 6,
      "coins": 9000,
      "price": 999,
      "currency": "INR",
      "name": "Mega",
      "pricePerCoin": "0.11"
    }
  ]
}
```

### 6. Add Coins to Wallet
```bash
curl -X POST http://localhost:8080/api/v1/wallet/user_1000/add-coins \
  -H "Content-Type: application/json" \
  -d '{"packId": 2}'
```

**Expected Response:**
```json
{
  "message": "Coins added successfully",
  "wallet": {
    "balance": 560,
    "userId": "user_1000"
  },
  "pack": {
    "id": 2,
    "coins": 260,
    "price": 40
  },
  "transaction": {
    "id": "1702478910123_a1b2c3d4e",
    "userId": "user_1000",
    "type": "PURCHASE",
    "amount": 260,
    "packId": 2,
    "timestamp": "2026-12-13T15:28:40.123Z",
    "status": "SUCCESS"
  }
}
```

### 7. Initiate an Audio Call
```bash
curl -X POST http://localhost:8080/api/v1/calls/initiate \
  -H "Content-Type: application/json" \
  -d '{
    "callerId": "user_1000",
    "receiverId": "user_1001",
    "callType": "AUDIO"
  }'
```

**Expected Response:**
```json
{
  "message": "Call initiated",
  "call": {
    "id": "1702478915456_xyz789",
    "status": "INITIATED",
    "callType": "AUDIO",
    "coinsPerMinute": 10,
    "receiver": {
      "id": "user_1001",
      "name": "Bob"
    }
  }
}
```

**Save this call ID:** `1702478915456_xyz789`

### 8. End the Call (Simulate 3 Minutes)
```bash
curl -X POST http://localhost:8080/api/v1/calls/1702478915456_xyz789/end \
  -H "Content-Type: application/json" \
  -d '{"durationSeconds": 180}'
```

**Expected Response:**
```json
{
  "message": "Call ended",
  "call": {
    "id": "1702478915456_xyz789",
    "duration": 180,
    "durationMinutes": 3,
    "coinsDeducted": 30,
    "callerBalance": 530,
    "receiverEarned": 21
  }
}
```

### 9. Verify Updated Balances
```bash
curl http://localhost:8080/api/v1/wallet/user_1000
```

**Expected:** Balance should be 530 (560 - 30 coins deducted)

---

## 📊 Complete Testing Scenario

### Scenario: Alice calls Bob for a Video Call

#### Step 1: Register Alice
```bash
ALICE=$(curl -s -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alice Chen",
    "phoneNumber": "9999999991",
    "dob": "1999-03-15",
    "gender": "FEMALE",
    "language": "English",
    "interests": ["Music", "Fitness"],
    "bio": "Love chatting!"
  }' | jq -r '.user.id')

echo "Alice registered as: $ALICE"
```

#### Step 2: Register Bob
```bash
BOB=$(curl -s -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Bob Singh",
    "phoneNumber": "9999999992",
    "dob": "2000-07-20",
    "gender": "MALE",
    "language": "Hindi",
    "interests": ["Sports", "Gaming"],
    "bio": "Always up for a chat"
  }' | jq -r '.user.id')

echo "Bob registered as: $BOB"
```

#### Step 3: Check Initial Balances
```bash
echo "Alice's initial balance:"
curl -s http://localhost:8080/api/v1/wallet/$ALICE | jq '.balance'

echo "Bob's initial balance:"
curl -s http://localhost:8080/api/v1/wallet/$BOB | jq '.balance'
```

**Expected:** Both should have 300 coins (free demo)

#### Step 4: Alice Buys More Coins
```bash
curl -s -X POST http://localhost:8080/api/v1/wallet/$ALICE/add-coins \
  -H "Content-Type: application/json" \
  -d '{"packId": 3}' | jq '.wallet.balance'
```

**Expected:** 1000 coins (300 + 700 from Popular pack)

#### Step 5: Alice Initiates Video Call to Bob
```bash
CALL_ID=$(curl -s -X POST http://localhost:8080/api/v1/calls/initiate \
  -H "Content-Type: application/json" \
  -d "{
    \"callerId\": \"$ALICE\",
    \"receiverId\": \"$BOB\",
    \"callType\": \"VIDEO\"
  }" | jq -r '.call.id')

echo "Call initiated: $CALL_ID"
echo "Coins per minute: 20 (VIDEO)"
```

#### Step 6: Simulate 5-Minute Video Call
```bash
echo "Call duration: 5 minutes = 300 seconds"
echo "Coins deducted: 5 × 20 = 100 coins"

curl -s -X POST http://localhost:8080/api/v1/calls/$CALL_ID/end \
  -H "Content-Type: application/json" \
  -d '{"durationSeconds": 300}' | jq '.call'
```

**Expected:**
- Duration: 300 seconds (5 minutes)
- Coins deducted: 100
- Alice's balance: 900 (1000 - 100)
- Bob earns: 70 (100 × 0.7)

#### Step 7: Check Final Balances
```bash
echo "Alice's final balance:"
curl -s http://localhost:8080/api/v1/wallet/$ALICE | jq '.balance'

echo "Bob's final balance:"
curl -s http://localhost:8080/api/v1/wallet/$BOB | jq '.balance'
```

---

## 🌐 Web UI

Open your browser and go to: **http://localhost:8080/**

The web UI shows:
- ✅ All available endpoints
- ✅ Request body examples
- ✅ Quick start guide
- ✅ Testing tips

---

## 📝 API Reference

### Base URL
```
http://localhost:8080
```

### Headers
```
Content-Type: application/json
Access-Control-Allow-Origin: *
```

### Endpoints

#### Health Check
```
GET /api/v1/health
```

#### User Registration
```
POST /api/v1/users/register
Content-Type: application/json

{
  "name": "string",
  "phoneNumber": "string",
  "dob": "2000-01-15",          // Must be 18+ years old
  "gender": "MALE|FEMALE|OTHER",
  "language": "string",
  "interests": ["array"],
  "bio": "string"
}
```

#### Get User Profile
```
GET /api/v1/users/:userId
```

#### Get Wallet
```
GET /api/v1/wallet/:userId
```

#### List Coin Packs
```
GET /api/v1/coin-packs
```

#### Add Coins
```
POST /api/v1/wallet/:userId/add-coins
Content-Type: application/json

{
  "packId": 1  // 1-6
}
```

#### Initiate Call
```
POST /api/v1/calls/initiate
Content-Type: application/json

{
  "callerId": "string",
  "receiverId": "string",
  "callType": "AUDIO|VIDEO"  // AUDIO: 10 coins/min, VIDEO: 20 coins/min
}
```

#### End Call
```
POST /api/v1/calls/:callId/end
Content-Type: application/json

{
  "durationSeconds": 180
}
```

---

## ✨ Testing Tips

### 1. Use jq for Pretty JSON
```bash
curl -s http://localhost:8080/api/v1/health | jq
```

### 2. Save User IDs in Variables
```bash
USER1="user_1000"
USER2="user_1001"
```

### 3. Chain Commands
```bash
USER=$(curl -s -X POST ... | jq -r '.user.id')
curl -s http://localhost:8080/api/v1/wallet/$USER | jq '.balance'
```

### 4. Test Error Cases
```bash
# Underage user (should fail)
curl -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Kid",
    "phoneNumber": "1111111111",
    "dob": "2010-01-01",
    "gender": "MALE"
  }'
```

### 5. Test Insufficient Coins
```bash
# Try to make a call without enough coins
# (Requires some setup to deplete coins first)
```

---

## 🐛 Troubleshooting

### Server Not Running?
```bash
ps aux | grep MockAPIServer
```

### Port 8080 Already in Use?
```bash
# Kill existing process
kill $(cat /tmp/mock_server.pid)

# Start again
cd /Users/bikashkumar/MeFriend && node MockAPIServer.js
```

### JSON Parse Errors?
Check your JSON is valid:
```bash
echo '{"name":"Alice"}' | jq
```

### CORS Issues?
The mock server allows all origins. If you get CORS errors, make sure you're:
1. Using localhost (not 127.0.0.1)
2. Using port 8080
3. Setting Content-Type header

---

## 🎓 Learning Path

### Beginner (5 minutes)
- [ ] Run health check
- [ ] Register 2 users
- [ ] Check wallets
- [ ] View coin packs

### Intermediate (15 minutes)
- [ ] Add coins to wallet
- [ ] Initiate an audio call
- [ ] End call and verify billing
- [ ] Check updated balances

### Advanced (30+ minutes)
- [ ] Script the full scenario with bash
- [ ] Test error cases
- [ ] Try different call types (AUDIO vs VIDEO)
- [ ] Verify receiver earnings (70% split)
- [ ] Check transaction history

---

## 📚 Next Steps

1. ✅ **Now:** Test the mock API (you're here!)
2. **Next:** Read [docs/API.md](./docs/API.md) for complete documentation
3. **Then:** Set up real database and Spring Boot backend
4. **Finally:** Deploy to Railway

---

## 🆘 Still Have Questions?

See:
- [docs/API.md](./docs/API.md) - Complete API documentation
- [QUICKSTART.md](./QUICKSTART.md) - Setup guide
- [README.md](./README.md) - Project overview
- [DEVELOPMENT.md](./DEVELOPMENT.md) - Troubleshooting

---

**Enjoy testing MeFriend! 🎉**

For next steps, read the README or QUICKSTART guide.
