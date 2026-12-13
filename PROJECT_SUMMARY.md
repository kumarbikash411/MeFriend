# MeFriend Project Summary

## 📱 Project Overview

**MeFriend** is a social friendship app where users can:
- Create profiles with photos, interests, and languages
- Chat with other users (text, images, emoji)
- Make audio and video calls (paid with coins)
- Join group voice rooms by topic
- Earn and spend coins through an in-app economy
- Get recommendations for new friends

**Target Market:** India, focus on 18+ users  
**Primary Platform:** Android (React Native)  
**Monetization:** Coin sales, premium subscriptions, ads

---

## 🎯 MVP Deliverables (Phase 1)

### ✅ Completed
1. **Database Schema** (`schema.sql`)
   - 20+ PostgreSQL tables with proper relations
   - Enum types for user status, call types, etc.
   - Indexes for performance optimization
   - Coin transaction ledger for audit trail
   - Free call tracking to prevent abuse

2. **Spring Boot Backend** (`backend/`)
   - RESTful API with 15+ endpoints
   - User management (registration, profiles, online status)
   - Wallet system with coin balance and ledger
   - Call management (initiate, accept, end, decline)
   - Transaction tracking
   - Error handling with global exception handler
   - CORS configuration for mobile apps
   - Environment-based configuration

3. **Core Entities** (JPA)
   - User (with age verification, verification badge)
   - UserProfile (languages, interests, city, online status)
   - Wallet (coin balance, lifetime stats)
   - CoinTransaction (audit ledger)
   - Call (with Agora integration ready)

4. **Repositories** (Spring Data JPA)
   - UserRepository
   - UserProfileRepository
   - WalletRepository
   - CoinTransactionRepository
   - CallRepository

5. **Services** (Business Logic)
   - UserService (registration, profile management)
   - WalletService (coin operations with ledger)
   - CallService (call lifecycle management)
   - Automatic coin deduction based on call duration

6. **Controllers** (REST API)
   - UserController (`/v1/users/*`)
   - WalletController (`/v1/wallet/*`)
   - CallController (`/v1/calls/*`)
   - HealthController (`/v1/health`)

7. **Configuration**
   - SecurityConfig (password encoding)
   - WebConfig (CORS, exception handling)
   - application.properties (externalized config)
   - Prepared for JWT, Redis, Firebase, Google Play

8. **Documentation**
   - README.md - Project overview
   - QUICKSTART.md - 5-minute setup guide
   - DEVELOPMENT.md - Detailed development setup
   - API.md - Complete API documentation
   - ROADMAP.md - 12-month development timeline
   - setup-verify.sh - Project verification script

---

## 🗄️ Database Features

### Core Tables
- **users** - User accounts with age, gender, verification
- **user_profiles** - Extended profile (languages, interests, location)
- **wallets** - Coin balance per user
- **coin_transactions** - Ledger of all coin movements
- **coin_packs** - Available coin purchase options (6 packs)
- **purchases** - Google Play purchase verification

### Communication
- **calls** - Audio/video call records with Agora integration
- **conversations** - Chat threads between users
- **messages** - Individual messages with read status
- **conversation_settings** - Per-user mute/archive flags

### Social Features
- **posts** - User-generated content
- **post_likes, post_comments** - Social engagement
- **follows** - User followers

### Groups & Rooms
- **rooms** - Voice chat rooms by topic
- **room_members** - Room participation tracking

### Safety
- **blocks** - User blocking
- **reports** - Abuse/harassment reports
- **notifications** - Push notification queue

### Indexes
- 30+ indexes for query optimization
- Foreign key constraints with cascading deletes
- Unique constraints for phone, email, tokens

---

## 🛠️ Technology Stack

### Backend
- **Framework:** Spring Boot 3.2.1 (Java 21)
- **Database:** PostgreSQL 15
- **Cache:** Redis (for real-time features)
- **Build:** Maven 3.8+
- **Security:** Spring Security + JWT (ready)

### Key Dependencies
- **Spring Web** - REST API
- **Spring Data JPA** - Database ORM
- **PostgreSQL Driver** - Database
- **Lombok** - Reduce boilerplate
- **JWT** - Token generation (io.jsonwebtoken)
- **Spring Security** - Authentication framework
- **Redis** - Real-time online status, call state
- **Firebase Admin SDK** - Push notifications
- **Google API Client** - Google Play verification
- **Agora SDK** - Voice/video calling

### Recommended Services
- **Agora** - Real-time audio/video (Twilio alternative: expensive)
- **Firebase** - Push notifications, analytics
- **Google Play Billing** - In-app purchases (required)
- **AWS S3 / Cloudflare R2** - Photo storage
- **Railway** - PostgreSQL hosting

---

## 📊 Coin System

### Pricing (India)
| Pack | Price | Coins | Coins/₹ |
|------|-------|-------|---------|
| Starter | ₹10 | 60 | 6.0 |
| Basic | ₹40 | 260 | 6.5 |
| Popular | ₹99 | 700 | 7.1 |
| Value | ₹199 | 1,500 | 7.5 |
| Super | ₹499 | 4,000 | 8.0 |
| Mega | ₹999 | 9,000 | 9.0 |

### Call Rates
- Audio: 10 coins/minute
- Video: 20 coins/minute
- First call: Free 5 minutes (once per phone + device)

### Revenue Model
- **Primary:** Coin sales (60-70% revenue)
- **Secondary:** Premium subscriptions, ads
- **Tertiary:** Paid room access, gifts

---

## 🚀 API Endpoints (MVP)

### Users
- `POST /v1/users/register` - Register new user
- `GET /v1/users/{userId}` - Get user profile
- `GET /v1/users/phone/{phoneNumber}` - Search by phone
- `POST /v1/users/{userId}/online` - Mark online
- `POST /v1/users/{userId}/offline` - Mark offline

### Wallet
- `GET /v1/wallet/{userId}` - Get wallet balance

### Calls
- `POST /v1/calls/initiate` - Start call
- `POST /v1/calls/{callId}/accept` - Accept call
- `POST /v1/calls/{callId}/end` - End call (charges coins)
- `POST /v1/calls/{callId}/decline` - Decline call

### Health
- `GET /v1/health` - API status

---

## 📂 Project Structure

```
MeFriend/
├── backend/                          # Spring Boot application
│   ├── src/main/java/com/mefriend/
│   │   ├── MefriendApplication.java  # Main app class
│   │   ├── config/                   # Spring configurations
│   │   ├── controller/               # REST endpoints (4 controllers)
│   │   ├── dto/                      # Request/Response objects (8 DTOs)
│   │   ├── entity/                   # JPA entities (6 entities)
│   │   ├── exception/                # Custom exceptions + handler
│   │   ├── repository/               # Data access layer (5 repos)
│   │   └── service/                  # Business logic (3 services)
│   ├── src/main/resources/
│   │   └── application.properties    # Configuration
│   ├── pom.xml                       # Maven dependencies
│   └── target/                       # Compiled JAR (after mvn build)
├── frontend/                         # React Native app (TODO Phase 9)
├── docs/
│   └── API.md                        # API documentation
├── schema.sql                        # PostgreSQL schema
├── README.md                         # Project overview
├── QUICKSTART.md                     # 5-minute setup
├── DEVELOPMENT.md                    # Detailed setup
├── ROADMAP.md                        # 12-month timeline
├── .env.example                      # Configuration template
├── .gitignore                        # Git ignore rules
└── setup-verify.sh                   # Verification script
```

---

## 🔐 Security Features

### Authentication (Planned Phase 1 Completion)
- OTP verification via phone
- JWT token with refresh mechanism
- Session management

### Payment Security
- Server-side Google Play purchase verification
- Purchase token validation
- Atomic coin transactions

### Data Protection
- Password hashing with BCrypt
- 18+ age verification at registration
- Phone number verification requirement
- Encrypted sensitive fields (planned)

### Abuse Prevention
- Free call tracked per phone + device ID
- Block/report functionality
- Rate limiting on API endpoints

---

## 🏗️ Development Phases

### Phase 1: MVP (6-8 weeks) ✅ IN PROGRESS
- ✅ Database schema
- ✅ Backend API
- 🔄 Authentication (OTP)
- 🔄 Testing suite
- 📋 Deploy to Railway

### Phase 2: Chat System (Weeks 9-12)
- WebSocket for real-time messages
- Message history with pagination
- Read receipts
- Typing indicators

### Phase 3: Payment (Weeks 13-16)
- Google Play Billing integration
- Coin purchase flow
- Invoice generation
- Tax handling

### Phase 4: Calling (Weeks 17-20)
- Agora integration
- Real-time audio/video
- Call recordings
- Network quality monitoring

### Phase 5-10: Social, Rooms, Mobile Apps, etc.

See [ROADMAP.md](./ROADMAP.md) for complete timeline.

---

## 🧪 Testing

### Manual Testing (Ready)
```bash
# Health check
curl http://localhost:8080/api/v1/health

# Register user
curl -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"+919876543210","name":"Test","age":25,"gender":"M"}'

# Check wallet
curl http://localhost:8080/api/v1/wallet/{userId}
```

### Automated Testing (TODO)
- Unit tests for services
- Integration tests for repositories
- API endpoint tests
- Call billing calculation tests

---

## 📈 Performance Considerations

### Database
- Optimized indexes (30+)
- Connection pooling (HikariCP, 10 max connections)
- Partitioning ready for large tables

### Caching
- Redis for online status
- Call state caching
- User session cache

### Scalability
- Stateless API design
- Load balancing ready
- Database replication ready
- S3/CDN ready for assets

---

## 🔄 Deployment Pipeline

### Local Development
```bash
mvn spring-boot:run
```

### Docker
```bash
docker build -t mefriend-backend .
docker run -p 8080:8080 --env-file .env mefriend-backend
```

### Railway (Recommended)
1. Push to GitHub
2. Connect repository to Railway
3. Set environment variables
4. Deploy

---

## 📋 Checklist for Next Sprint

### Must Do (Next 2 Weeks)
- [ ] Add OTP verification service
- [ ] Implement JWT token generation/refresh
- [ ] Add authentication middleware
- [ ] Write unit tests for services
- [ ] Deploy to Railway and test live
- [ ] Load test endpoints

### Should Do (Weeks 3-4)
- [ ] Add chat message endpoints
- [ ] Implement WebSocket for real-time chat
- [ ] Add message read receipts
- [ ] User search/discovery endpoints
- [ ] Integration tests

### Nice to Have
- [ ] Admin dashboard skeleton
- [ ] Analytics tracking
- [ ] Performance monitoring setup
- [ ] CI/CD with GitHub Actions

---

## 🎓 Code Quality

### Design Patterns Used
- Repository pattern (data access)
- Service layer pattern (business logic)
- Singleton pattern (Spring beans)
- Factory pattern (DTO conversion)

### SOLID Principles
- Single Responsibility: Each class has one job
- Open/Closed: Easy to extend (add new call types, etc.)
- Liskov Substitution: Can swap repositories
- Interface Segregation: Focused interfaces
- Dependency Inversion: Depend on abstractions

### Code Style
- CamelCase for variables/methods
- PascalCase for classes
- UPPER_SNAKE_CASE for constants
- Comments only where needed

---

## 🔗 Important Links

- **Railway:** https://railway.app
- **Spring Boot Docs:** https://spring.io/projects/spring-boot
- **PostgreSQL Docs:** https://www.postgresql.org/docs/
- **Agora Docs:** https://docs.agora.io
- **Google Play Billing:** https://developer.android.com/google/play/billing
- **Firebase:** https://firebase.google.com

---

## 💬 Communication

**Team Standup:** Daily 10 AM IST
**Demo:** Every Friday 4 PM IST
**Planning:** Every Monday 2 PM IST

---

## 📞 Support & Questions

- Create GitHub issue for bugs
- Create GitHub discussion for questions
- Email team lead for urgent matters
- Slack: #mefriend-dev channel

---

## 🎉 What's Next?

1. **Immediate (This week):**
   - Review this setup with the team
   - Create .env file with your credentials
   - Run the backend locally

2. **This week:**
   - Test all API endpoints
   - Create PostgreSQL database
   - Deploy to Railway

3. **Next week:**
   - Start Phase 1 Completion (Authentication)
   - Set up CI/CD pipeline
   - Begin Phase 2 (Chat)

---

## 📝 Notes

- Database schema is production-ready with proper constraints
- Coin system is atomic (no partial transactions)
- Free call tracking prevents abuse
- All timestamps are in UTC (best practice)
- UUIDs used for all entity IDs (scalable)
- Audit trail via transaction ledger

---

**Version:** 1.0.0  
**Last Updated:** January 13, 2024  
**Status:** MVP Phase Active  
**Team:** Backend + Mobile + DevOps

