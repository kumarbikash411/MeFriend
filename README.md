# MeFriend - Friend Calling App

A social friendship app where users can make profiles, chat, and make audio/video calls with friends using an in-app coin system.

## Table of Contents

- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Database Setup](#database-setup)
- [Architecture](#architecture)
- [API Documentation](#api-documentation)
- [Development](#development)

## Project Structure

```
MeFriend/
├── backend/                  # Spring Boot REST API
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/mefriend/
│   │   │   │   ├── config/        # Spring configurations
│   │   │   │   ├── controller/    # REST controllers
│   │   │   │   ├── dto/           # Data Transfer Objects
│   │   │   │   ├── entity/        # JPA entities
│   │   │   │   ├── exception/     # Custom exceptions
│   │   │   │   ├── repository/    # Data access layer
│   │   │   │   ├── service/       # Business logic
│   │   │   │   └── MefriendApplication.java
│   │   │   └── resources/
│   │   │       └── application.properties
│   │   └── test/
│   └── pom.xml
├── frontend/                 # React Native mobile app (TODO)
├── docs/                     # Documentation
├── schema.sql               # PostgreSQL database schema
├── .gitignore
└── README.md
```

## Quick Start

### Prerequisites

- **Java 21+**
- **Maven 3.8+**
- **PostgreSQL 13+**
- **Redis 6+** (for real-time features)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd MeFriend
   ```

2. **Set up database**
   ```bash
   # Connect to your Railway PostgreSQL instance
   psql "DATABASE_PUBLIC_URL" -f schema.sql
   ```

3. **Configure environment variables**
   
   Create a `.env` file in the root or set system environment variables:
   ```bash
   # Database
   export DATABASE_PUBLIC_URL="postgresql://user:password@host:5432/mefriend"
   
   # Redis
   export REDIS_HOST="localhost"
   export REDIS_PORT="6379"
   
   # JWT
   export JWT_SECRET="your-secret-key-change-in-production"
   export JWT_EXPIRATION="86400000"
   
   # Google Play Billing
   export GOOGLE_PLAY_PACKAGE_NAME="com.mefriend.app"
   export GOOGLE_PLAY_SERVICE_ACCOUNT_JSON="/path/to/service-account.json"
   
   # Firebase
   export FIREBASE_ADMIN_SDK_PATH="/path/to/firebase-admin-sdk.json"
   
   # AWS S3
   export AWS_S3_BUCKET="mefriend-photos"
   export AWS_S3_REGION="us-east-1"
   export AWS_ACCESS_KEY_ID="xxx"
   export AWS_SECRET_ACCESS_KEY="xxx"
   
   # Agora
   export AGORA_APP_ID="xxx"
   export AGORA_APP_CERTIFICATE="xxx"
   ```

4. **Build the backend**
   ```bash
   cd backend
   mvn clean package
   ```

5. **Run the backend**
   ```bash
   mvn spring-boot:run
   ```

The API will be available at `http://localhost:8080/api`

## Database Setup

The database schema is defined in `schema.sql` and includes:

### Core Tables
- **users**: User profiles with age, gender, verification
- **user_profiles**: Extended user info (languages, interests, city, online status)
- **wallets**: Coin balance and spending history
- **coin_transactions**: Ledger of all coin movements
- **coin_packs**: Available coin purchase options
- **purchases**: Google Play purchase records with verification

### Communication Tables
- **calls**: Audio/video call records with duration and costs
- **call_recordings**: Metadata for recorded calls
- **conversations**: Chat threads between users
- **messages**: Individual messages with read status
- **conversation_settings**: Per-user mute and archive flags

### Social Features
- **posts**: User-generated content (Facebook-style)
- **post_likes, post_comments**: Social engagement
- **follows**: User followers

### Group Rooms
- **rooms**: Voice chat rooms by topic
- **room_members**: Tracking room participation

### Safety
- **blocks**: Users blocking each other
- **reports**: Content/behavior reports with moderation status
- **notifications**: Push notifications queue

## Architecture

### Technology Stack

| Layer | Technology |
|-------|-----------|
| **API** | Spring Boot 3.2.1 (REST, WebSocket) |
| **Security** | Spring Security + JWT |
| **Database** | PostgreSQL 15 |
| **Cache** | Redis (online status, call state) |
| **Payments** | Google Play Billing |
| **Push Notifications** | Firebase Cloud Messaging |
| **Voice/Video** | Agora (or ZEGOCLOUD/LiveKit) |
| **Storage** | AWS S3 / Cloudflare R2 |

### Core Services

1. **UserService**
   - Registration, profile management, online status
   - 18+ age verification

2. **WalletService**
   - Coin balance management
   - Ledger tracking for all transactions
   - Prevents negative balances

3. **CallService**
   - Call initiation, acceptance, decline, end
   - Automatic coin deduction based on duration
   - Free 5-minute first call support

4. **ChatService** (TODO)
   - Message sending/receiving
   - Conversation management
   - Unread count tracking

5. **PaymentService** (TODO)
   - Google Play verification
   - Coin purchase processing
   - Revenue tracking

## API Documentation

### User Management

#### Register User
```bash
POST /api/v1/users/register
Content-Type: application/json

{
  "phoneNumber": "+919876543210",
  "name": "John Doe",
  "age": 25,
  "gender": "M",
  "email": "john@example.com",
  "bio": "Love cricket and movies"
}
```

#### Get User
```bash
GET /api/v1/users/{userId}
```

#### Mark Online
```bash
POST /api/v1/users/{userId}/online
```

### Wallet

#### Get Wallet Balance
```bash
GET /api/v1/wallet/{userId}
```

Response:
```json
{
  "id": "uuid",
  "userId": "uuid",
  "coinBalance": 100,
  "totalCoinsEarned": 500,
  "totalCoinsSpent": 400
}
```

### Calls

#### Initiate Call
```bash
POST /api/v1/calls/initiate?callerId=uuid&calleeId=uuid&callType=audio
```

#### Accept Call
```bash
POST /api/v1/calls/{callId}/accept
```

#### End Call
```bash
POST /api/v1/calls/{callId}/end?durationSeconds=300
```

#### Health Check
```bash
GET /api/v1/health
```

## Coin System

### Pricing (India)

| Pack | Price | Coins | Note |
|------|-------|-------|------|
| Starter | ₹10 | 60 | Try-out pack |
| Basic | ₹40 | 260 | - |
| Popular | ₹99 | 700 | Most Popular |
| Value | ₹199 | 1,500 | - |
| Super | ₹499 | 4,000 | Best Value |
| Mega | ₹999 | 9,000 | - |

### Call Rates

- **Audio Call**: 10 coins/minute
- **Video Call**: 20 coins/minute
- **First Call**: Free 5 minutes (once per phone number + device ID)

### Free Call Tracking

The `free_call_usage` table prevents abuse by tracking:
- User ID
- Phone number
- Device ID

Each combination can only use the free 5 minutes once.

## Development

### Key Design Principles

1. **Idempotency**: All coin transactions are logged in `coin_transactions` ledger
2. **Verification**: Purchase tokens from Google Play are verified server-side
3. **Atomicity**: Coin deductions happen in a single database transaction with the ledger entry
4. **Audit Trail**: Every coin movement is tracked with reason and reference ID

### Running Tests

```bash
cd backend
mvn test
```

### Code Structure

- **Entities**: JPA annotated classes in `entity/`
- **DTOs**: Request/Response objects in `dto/`
- **Repositories**: Spring Data JPA interfaces in `repository/`
- **Services**: Business logic in `service/`
- **Controllers**: REST endpoints in `controller/`
- **Config**: Spring configurations in `config/`
- **Exception**: Custom exceptions with global handler in `exception/`

## Deployment

### Docker (Recommended)

Create `Dockerfile`:
```dockerfile
FROM openjdk:21-slim
COPY backend/target/mefriend-backend-1.0.0.jar app.jar
ENTRYPOINT ["java","-jar","/app.jar"]
```

Build and deploy:
```bash
docker build -t mefriend-backend .
docker run -p 8080:8080 --env-file .env mefriend-backend
```

### Railway Deployment

1. Push code to GitHub
2. Connect repository to Railway
3. Set environment variables in Railway dashboard
4. Deploy

## Next Phase Features

- [ ] Authentication (OTP + JWT)
- [ ] Chat system with WebSocket
- [ ] Real-time notifications
- [ ] User search and discovery
- [ ] Google Play purchase integration
- [ ] Admin dashboard
- [ ] Room Friend (group voice rooms)
- [ ] User moderation and reporting
- [ ] React Native mobile app

## Contributing

1. Create feature branch: `git checkout -b feature/my-feature`
2. Commit changes: `git commit -am 'Add feature'`
3. Push to branch: `git push origin feature/my-feature`
4. Submit PR with description

## License

MIT License - See LICENSE file

## Support

For issues and questions, please create an issue on GitHub or contact the development team.
