# MeFriend API Documentation

## Base URL

```
http://localhost:8080/api/v1
```

## Authentication

Currently, authentication endpoints are under development. JWT tokens will be required for most endpoints.

**Header format:**
```
Authorization: Bearer <jwt-token>
```

## Response Format

All responses follow this format:

### Success Response (2xx)
```json
{
  "id": "uuid",
  "name": "...",
  "...": "..."
}
```

### Error Response
```json
{
  "timestamp": "2024-01-13T12:34:56",
  "status": 400,
  "message": "Error description"
}
```

---

## User Management Endpoints

### 1. Register User
**Endpoint:** `POST /users/register`

**Description:** Create a new user account

**Request Body:**
```json
{
  "phoneNumber": "+919876543210",
  "name": "John Doe",
  "age": 25,
  "gender": "M",
  "email": "john@example.com",
  "bio": "Love cricket and movies"
}
```

**Validation:**
- `phoneNumber`: Required, must be unique
- `name`: Required, max 100 characters
- `age`: Required, must be ≥ 18
- `gender`: Required, one of: M, F, OTHER
- `email`: Optional, must be unique if provided
- `bio`: Optional, max 500 characters

**Success Response (201):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "phoneNumber": "+919876543210",
  "name": "John Doe",
  "age": 25,
  "gender": "M",
  "email": "john@example.com",
  "bio": "Love cricket and movies",
  "profilePhotoUrl": null,
  "isVerified": false,
  "isVerifiedBadge": false,
  "lastOnlineAt": null,
  "createdAt": "2024-01-13T12:34:56"
}
```

**Error Responses:**
- `400 Bad Request` - Validation error
- `409 Conflict` - Phone number already exists

---

### 2. Get User by ID
**Endpoint:** `GET /users/{userId}`

**Parameters:**
- `userId` (path, required): UUID of the user

**Success Response (200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "phoneNumber": "+919876543210",
  "name": "John Doe",
  "age": 25,
  "gender": "M",
  "email": "john@example.com",
  "bio": "Love cricket and movies",
  "profilePhotoUrl": "https://s3.amazonaws.com/...",
  "isVerified": true,
  "isVerifiedBadge": false,
  "lastOnlineAt": "2024-01-13T12:30:00",
  "createdAt": "2024-01-10T08:00:00"
}
```

**Error Responses:**
- `404 Not Found` - User doesn't exist

---

### 3. Get User by Phone Number
**Endpoint:** `GET /users/phone/{phoneNumber}`

**Parameters:**
- `phoneNumber` (path, required): Phone number with country code

**Success Response (200):** Same as Get User by ID

---

### 4. Mark User Online
**Endpoint:** `POST /users/{userId}/online`

**Parameters:**
- `userId` (path, required): UUID of the user

**Success Response (200):** Empty response

---

### 5. Mark User Offline
**Endpoint:** `POST /users/{userId}/offline`

**Parameters:**
- `userId` (path, required): UUID of the user

**Success Response (200):** Empty response

---

## Wallet & Coins Endpoints

### 1. Get Wallet Balance
**Endpoint:** `GET /wallet/{userId}`

**Parameters:**
- `userId` (path, required): UUID of the user

**Success Response (200):**
```json
{
  "id": "660e8400-e29b-41d4-a716-446655440001",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "coinBalance": 850,
  "totalCoinsEarned": 1500,
  "totalCoinsSpent": 650
}
```

**Fields:**
- `coinBalance`: Current available coins
- `totalCoinsEarned`: All coins purchased or earned (lifetime)
- `totalCoinsSpent`: All coins used for calls (lifetime)

**Error Responses:**
- `404 Not Found` - User or wallet doesn't exist

---

## Call Management Endpoints

### 1. Initiate Call
**Endpoint:** `POST /calls/initiate`

**Parameters (Query):**
- `callerId` (required): UUID of calling user
- `calleeId` (required): UUID of receiving user
- `callType` (required): One of: audio, video

**Success Response (201):**
```json
{
  "id": "770e8400-e29b-41d4-a716-446655440002",
  "callerId": "550e8400-e29b-41d4-a716-446655440000",
  "calleeId": "880e8400-e29b-41d4-a716-446655440003",
  "callType": "video",
  "status": "INITIATED",
  "isFreCall": false,
  "durationSeconds": 0,
  "coinsCharged": 0,
  "callStartTime": null,
  "callEndTime": null,
  "createdAt": "2024-01-13T12:34:56"
}
```

**Rules:**
- Caller must have sufficient coins (checked when call ends)
- Callee must exist
- Call starts with status INITIATED

---

### 2. Accept Call
**Endpoint:** `POST /calls/{callId}/accept`

**Parameters:**
- `callId` (path, required): UUID of the call

**Success Response (200):** Empty response

**State Changes:**
- Status: `INITIATED` → `ACCEPTED`
- Sets `callStartTime` to current time

---

### 3. End Call
**Endpoint:** `POST /calls/{callId}/end`

**Parameters (Query):**
- `callId` (path, required): UUID of the call
- `durationSeconds` (required): Duration in seconds

**Success Response (200):** Empty response

**Coin Deduction Logic:**
```
coins_charged = ceil(durationSeconds / 60) × coinsPerMinute

Where:
- Audio: 10 coins/minute
- Video: 20 coins/minute
- Example: 125 seconds video call = 3 minutes × 20 = 60 coins
```

**State Changes:**
- Status: `ACCEPTED` → `ENDED`
- Sets `callEndTime`
- Calculates and deducts coins from caller
- Creates ledger entry in `coin_transactions`

**Error Responses:**
- `400 Bad Request` - Insufficient coins
- `404 Not Found` - Call doesn't exist

---

### 4. Decline Call
**Endpoint:** `POST /calls/{callId}/decline`

**Parameters:**
- `callId` (path, required): UUID of the call

**Success Response (200):** Empty response

**State Changes:**
- Status: `INITIATED` → `DECLINED`
- No coins charged

---

## Health & Status Endpoints

### 1. Health Check
**Endpoint:** `GET /health`

**Success Response (200):**
```json
{
  "status": "UP",
  "service": "MeFriend Backend API"
}
```

---

## Error Codes

| Code | Error | Cause |
|------|-------|-------|
| 400 | Bad Request | Invalid request data or validation failure |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Resource already exists (duplicate) |
| 500 | Internal Server Error | Unexpected server error |

### Common Error Messages

```json
{
  "timestamp": "2024-01-13T12:34:56",
  "status": 404,
  "message": "User not found with id: 550e8400-e29b-41d4-a716-446655440000"
}
```

---

## Coin System

### Coin Packs (Available for purchase)

| Pack | Price | Coins | Coins/₹ |
|------|-------|-------|---------|
| Starter | ₹10 | 60 | 6.0 |
| Basic | ₹40 | 260 | 6.5 |
| Popular | ₹99 | 700 | 7.1 |
| Value | ₹199 | 1,500 | 7.5 |
| Super | ₹499 | 4,000 | 8.0 |
| Mega | ₹999 | 9,000 | 9.0 |

### Free Call Policy

- **Duration**: 5 minutes (300 seconds)
- **Frequency**: Once per verified phone number + device ID
- **Tracking**: Via `free_call_usage` table
- **Activation**: On first call after registration

### Call Rates

| Call Type | Rate | Example |
|-----------|------|---------|
| Audio | 10 coins/min | 10 min call = 100 coins |
| Video | 20 coins/min | 10 min call = 200 coins |

---

## Rate Limiting

(To be implemented)

Expected limits:
- 100 requests per minute per user
- 10 calls per hour per user

---

## Webhooks

(To be implemented)

Planned webhook events:
- `call.ended` - Call duration and charges calculated
- `coins.purchased` - User bought coins
- `coins.low_balance` - User has < 1 minute of call time

---

## Code Examples

### cURL - Register User
```bash
curl -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+919876543210",
    "name": "Rahul Singh",
    "age": 24,
    "gender": "M",
    "email": "rahul@example.com",
    "bio": "Cricket enthusiast"
  }'
```

### cURL - Get Wallet
```bash
curl http://localhost:8080/api/v1/wallet/550e8400-e29b-41d4-a716-446655440000
```

### cURL - Initiate Video Call
```bash
curl -X POST http://localhost:8080/api/v1/calls/initiate \
  -d "callerId=550e8400-e29b-41d4-a716-446655440000" \
  -d "calleeId=880e8400-e29b-41d4-a716-446655440003" \
  -d "callType=video"
```

### cURL - End Call (5 minutes duration)
```bash
curl -X POST http://localhost:8080/api/v1/calls/770e8400-e29b-41d4-a716-446655440002/end \
  -d "durationSeconds=300"
```

### JavaScript/Fetch
```javascript
// Register user
fetch('http://localhost:8080/api/v1/users/register', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    phoneNumber: '+919876543210',
    name: 'Rahul Singh',
    age: 24,
    gender: 'M',
    email: 'rahul@example.com',
    bio: 'Cricket enthusiast'
  })
})
.then(res => res.json())
.then(data => console.log(data));
```

---

## Changelog

### v1.0.0 (Current)
- User registration with 18+ age verification
- Wallet management with coin ledger
- Call initiation, acceptance, and billing
- Health check endpoint

### Planned (v1.1.0)
- Authentication with OTP
- JWT token refresh
- Chat/messaging API
- Google Play purchase verification
- Push notifications

