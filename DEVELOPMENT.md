# MeFriend - Development Setup Guide

## Prerequisites

- Java 21 or higher
- Maven 3.8+
- PostgreSQL 13+
- Redis 6+
- Git

## Local Development Setup

### 1. Database Setup (PostgreSQL)

If you're using Railway PostgreSQL:

```bash
# Get your DATABASE_PUBLIC_URL from Railway console
# Then run:

psql "postgresql://user:password@host:5432/mefriend" -f schema.sql

# Verify tables were created:
psql "postgresql://user:password@host:5432/mefriend" -c "\dt"
```

If running PostgreSQL locally:

```bash
# Start PostgreSQL (macOS with Homebrew)
brew services start postgresql

# Create database
createdb mefriend

# Load schema
psql -d mefriend -f schema.sql

# Verify
psql -d mefriend -c "\dt"
```

### 2. Redis Setup (Optional for local dev, required for production)

```bash
# macOS with Homebrew
brew install redis
brew services start redis

# Or Docker
docker run -d -p 6379:6379 redis:latest
```

### 3. Environment Configuration

```bash
# Copy the template and fill in your values
cp .env.example .env

# Edit .env with your actual credentials
nano .env
```

### 4. Build Backend

```bash
cd backend
mvn clean install
```

This will:
- Download dependencies
- Compile Java code
- Run tests
- Create JAR file at `target/mefriend-backend-1.0.0.jar`

### 5. Run Backend

```bash
cd backend
mvn spring-boot:run
```

The API will be available at: `http://localhost:8080/api`

**Test health endpoint:**
```bash
curl http://localhost:8080/api/v1/health
```

## Common Development Tasks

### Test a User Registration

```bash
curl -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+919876543210",
    "name": "Test User",
    "age": 25,
    "gender": "M",
    "email": "test@example.com",
    "bio": "Test bio"
  }'
```

### Check Wallet

```bash
# Replace with actual UUID from above response
curl http://localhost:8080/api/v1/wallet/{userId}
```

### View Database (psql)

```bash
# Connect to database
psql "your-database-url"

# List all tables
\dt

# View users
SELECT * FROM users;

# View wallets
SELECT * FROM wallets;

# View coin transactions
SELECT * FROM coin_transactions;
```

### Run Tests

```bash
cd backend
mvn test
```

### Code Formatting & Quality

```bash
# Check with Maven (using Spring Boot defaults)
mvn clean verify
```

## Project Structure - Backend

```
backend/
├── src/
│   ├── main/
│   │   ├── java/com/mefriend/
│   │   │   ├── MefriendApplication.java       # Main Spring Boot app
│   │   │   ├── config/                        # @Configuration classes
│   │   │   │   ├── SecurityConfig.java
│   │   │   │   └── WebConfig.java
│   │   │   ├── controller/                    # @RestController endpoints
│   │   │   │   ├── UserController.java
│   │   │   │   ├── WalletController.java
│   │   │   │   ├── CallController.java
│   │   │   │   └── HealthController.java
│   │   │   ├── dto/                           # Data Transfer Objects
│   │   │   │   ├── UserRegistrationRequest.java
│   │   │   │   ├── UserResponse.java
│   │   │   │   ├── WalletResponse.java
│   │   │   │   ├── CallResponse.java
│   │   │   │   ├── LoginRequest.java
│   │   │   │   └── LoginResponse.java
│   │   │   ├── entity/                        # JPA @Entity classes
│   │   │   │   ├── User.java
│   │   │   │   ├── UserProfile.java
│   │   │   │   ├── Wallet.java
│   │   │   │   ├── CoinTransaction.java
│   │   │   │   └── Call.java
│   │   │   ├── exception/                     # Custom exceptions
│   │   │   │   ├── ResourceNotFoundException.java
│   │   │   │   ├── InsufficientCoinsException.java
│   │   │   │   ├── InvalidAgeException.java
│   │   │   │   └── GlobalExceptionHandler.java
│   │   │   ├── repository/                    # Spring Data JPA repos
│   │   │   │   ├── UserRepository.java
│   │   │   │   ├── UserProfileRepository.java
│   │   │   │   ├── WalletRepository.java
│   │   │   │   ├── CoinTransactionRepository.java
│   │   │   │   └── CallRepository.java
│   │   │   └── service/                       # Business logic (@Service)
│   │   │       ├── UserService.java
│   │   │       ├── WalletService.java
│   │   │       └── CallService.java
│   │   └── resources/
│   │       └── application.properties          # Spring Boot config
│   └── test/
│       └── java/com/mefriend/                  # JUnit 5 tests
└── pom.xml                                     # Maven configuration
```

## Common Errors & Solutions

### Error: `Database connection refused`

**Solution:**
- Check DATABASE_PUBLIC_URL in .env
- Ensure PostgreSQL is running: `brew services list` (macOS)
- Verify network connectivity to Railway PostgreSQL
- Check firewall rules

### Error: `Redis connection refused`

**Solution:**
- Redis is optional for local dev
- Either start Redis: `brew services start redis`
- Or remove redis dependency temporarily (modify pom.xml)

### Error: `Schema already exists`

**Solution:**
```sql
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
-- Then run schema.sql again
```

### Error: `Port 8080 already in use`

**Solution:**
```bash
# Find process using port 8080
lsof -i :8080

# Kill it (replace PID with actual process id)
kill -9 <PID>

# Or use different port
mvn spring-boot:run -Dserver.port=8090
```

## IDE Setup

### VS Code

1. Install extensions:
   - Extension Pack for Java
   - Spring Boot Extension Pack
   - REST Client

2. Open folder and Spring Boot will auto-detect Maven project

### IntelliJ IDEA

1. File → Open → Select backend folder
2. Mark `src/main/java` as Sources Root
3. Mark `src/test/java` as Tests Root
4. Run → Edit Configurations → Add "Spring Boot"
5. Select main class: `com.mefriend.MefriendApplication`

## Git Workflow

```bash
# Create feature branch
git checkout -b feature/user-authentication

# Make changes...

# Commit
git add .
git commit -m "Add user authentication endpoints"

# Push
git push origin feature/user-authentication

# Create pull request on GitHub
```

## Deployment Checklist

Before deploying to production:

- [ ] Change JWT_SECRET in .env
- [ ] Verify DATABASE_PUBLIC_URL points to production database
- [ ] Configure Google Play service account
- [ ] Set up Firebase service account
- [ ] Configure Agora credentials
- [ ] Enable HTTPS/SSL
- [ ] Set up monitoring/logging
- [ ] Run full test suite
- [ ] Backup production database
- [ ] Create release branch

## Next Steps

1. **Authentication** - Implement OTP verification and JWT token generation
2. **Chat API** - Add message endpoints with WebSocket support
3. **Google Play Integration** - Verify purchases and credit coins
4. **Call Management** - Integrate with Agora for real-time calling
5. **Admin Panel** - Create React dashboard for moderation

## Support & Documentation

- [Spring Boot Documentation](https://spring.io/projects/spring-boot)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)
- [Redis Docs](https://redis.io/documentation)
- [Agora Documentation](https://docs.agora.io)
- [Google Play Billing](https://developer.android.com/google/play/billing)

