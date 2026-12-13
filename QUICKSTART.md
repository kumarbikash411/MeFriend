# MeFriend - Quick Start Guide

This guide will get you up and running with the MeFriend backend in 15 minutes.

## ⚡ 5-Minute Quick Start

### 1. Prerequisites Check

```bash
# Check Java version (should be 21+)
java -version

# Check Git
git --version
```

### 2. Database Setup (Choose ONE)

#### Option A: Railway PostgreSQL (Recommended for Production)

1. Create account at [railway.app](https://railway.app)
2. Create a PostgreSQL database plugin
3. Copy the `DATABASE_PUBLIC_URL` from Railway console
4. Run:
   ```bash
   psql "$DATABASE_PUBLIC_URL" -f schema.sql
   ```

#### Option B: Local PostgreSQL (for Development)

```bash
# Install PostgreSQL (macOS)
brew install postgresql@15
brew services start postgresql@15

# Create database
createdb mefriend

# Load schema
psql -d mefriend -f schema.sql

# Verify tables
psql -d mefriend -c "\dt"
```

#### Option C: Docker PostgreSQL

```bash
docker run -d \
  -e POSTGRES_DB=mefriend \
  -e POSTGRES_USER=admin \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  postgres:15-alpine

psql postgresql://admin:password@localhost/mefriend -f schema.sql
```

### 3. Build & Run Backend

#### Option A: Maven (Recommended)

Install Maven:
```bash
# macOS
brew install maven

# or download from https://maven.apache.org/download.cgi
```

Then:
```bash
cd backend
mvn clean install
mvn spring-boot:run
```

#### Option B: Gradle (Alternative)

Create `backend/build.gradle` or use the provided pom.xml converted to Gradle.

#### Option C: Java IDE (Easiest)

1. Open `backend` folder in IntelliJ IDEA or VS Code
2. IDE auto-detects Maven project
3. Click Run or press Shift+F10 (IntelliJ) / Ctrl+Shift+D (VS Code)

### 4. Verify It Works

```bash
# In another terminal
curl http://localhost:8080/api/v1/health
```

Expected response:
```json
{
  "status": "UP",
  "service": "MeFriend Backend API"
}
```

---

## 🔧 Configuration

### Environment Variables

Create `.env` file:

```bash
cp .env.example .env
```

Edit `.env` with your values. **At minimum**, you need:

```bash
# Database (use your Railway or local URL)
DATABASE_PUBLIC_URL="postgresql://user:pass@host:5432/mefriend"

# Keep these defaults for local development
REDIS_HOST="localhost"
REDIS_PORT="6379"
JWT_SECRET="dev-secret-change-in-production"
```

### Spring Boot Configuration

The app reads from `backend/src/main/resources/application.properties` and `.env` variables.

---

## 🧪 Testing the API

### Register a User

```bash
curl -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+919876543210",
    "name": "Rahul Singh",
    "age": 24,
    "gender": "M",
    "email": "rahul@example.com",
    "bio": "Cricket lover"
  }'
```

**Success Response (201):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "phoneNumber": "+919876543210",
  "name": "Rahul Singh",
  "age": 24,
  "gender": "M",
  "email": "rahul@example.com",
  "bio": "Cricket lover",
  "isVerified": false,
  "createdAt": "2024-01-13T12:34:56"
}
```

**Save this UUID for next tests!**

### Check Wallet Balance

```bash
# Replace with UUID from above
curl http://localhost:8080/api/v1/wallet/550e8400-e29b-41d4-a716-446655440000
```

Response:
```json
{
  "id": "660e8400-e29b-41d4-a716-446655440001",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "coinBalance": 0,
  "totalCoinsEarned": 0,
  "totalCoinsSpent": 0
}
```

### Create a Call

```bash
# Register two users first (steps above)
# Then initiate a call between them

curl -X POST "http://localhost:8080/api/v1/calls/initiate?callerId=USER1_ID&calleeId=USER2_ID&callType=audio"
```

---

## 🐛 Troubleshooting

### "Cannot find Maven"

**Solution:** Install Maven

```bash
# macOS
brew install maven

# Ubuntu/Debian
sudo apt-get install maven

# Or manually download from maven.apache.org
```

### "Connection refused" (PostgreSQL)

**Solution:** Check PostgreSQL is running

```bash
# Check if PostgreSQL is running
brew services list | grep postgres

# Start if not running
brew services start postgresql

# Test connection
psql -d mefriend -c "SELECT 1"
```

### "Port 8080 already in use"

**Solution:** Kill the process or use different port

```bash
# Find process using port 8080
lsof -i :8080

# Kill it (replace PID)
kill -9 <PID>

# Or run on different port
mvn spring-boot:run -Dspring-boot.run.arguments="--server.port=8090"
```

### "Database error" in Spring Boot

**Solution:** Verify DATABASE_PUBLIC_URL

```bash
# Test connection
psql "$DATABASE_PUBLIC_URL" -c "SELECT 1"

# View all tables
psql "$DATABASE_PUBLIC_URL" -c "\dt"
```

### Application won't compile

**Solution:** Check Java version

```bash
# Should be 21 or higher
java -version

# Update if needed
brew install java@21
```

---

## 📚 Next Steps

1. **Read Documentation:**
   - [README.md](./README.md) - Project overview
   - [DEVELOPMENT.md](./DEVELOPMENT.md) - Detailed setup
   - [docs/API.md](./docs/API.md) - API endpoints
   - [ROADMAP.md](./ROADMAP.md) - Feature timeline

2. **Explore the Code:**
   - `backend/src/main/java/com/mefriend/` - Source code
   - `schema.sql` - Database schema

3. **Continue Development:**
   - Add authentication (Phase 1)
   - Build chat system (Phase 2)
   - Integrate Google Play billing (Phase 3)

4. **Contribute:**
   - Create feature branch
   - Make changes
   - Submit pull request

---

## 🚀 Deployment Checklist

Before deploying to production:

- [ ] Change `JWT_SECRET` in production environment
- [ ] Configure production PostgreSQL database
- [ ] Set up Redis for real-time features
- [ ] Configure Agora for calling
- [ ] Set up Firebase for notifications
- [ ] Enable HTTPS/SSL
- [ ] Set up monitoring and logging
- [ ] Run full test suite
- [ ] Load test the API
- [ ] Security audit

---

## 💡 Tips

### Local Development
```bash
# Keep backend running in one terminal
cd backend
mvn spring-boot:run

# In another terminal, test API with curl or Postman
curl http://localhost:8080/api/v1/health
```

### Database Inspection
```bash
# Connect to database
psql "$DATABASE_PUBLIC_URL"

# View users
SELECT id, name, phone_number, created_at FROM users;

# View wallet balances
SELECT u.name, w.coin_balance FROM wallets w
JOIN users u ON w.user_id = u.id;

# View transactions
SELECT * FROM coin_transactions ORDER BY created_at DESC LIMIT 10;
```

### View Spring Boot Logs
```bash
# Logs appear in terminal when running mvn spring-boot:run
# For detailed logs, modify src/main/resources/application.properties:
# logging.level.com.mefriend=DEBUG
```

---

## 📞 Support

- **Issues:** Create an issue on GitHub
- **Discussion:** Start a discussion on GitHub
- **Docs:** See [DEVELOPMENT.md](./DEVELOPMENT.md) for detailed guides

---

## 📄 License

MIT License - See LICENSE file

