#!/bin/bash

# MeFriend Railway Setup Helper Script
# This script guides you through Railway setup step-by-step

set -e

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║                                                            ║"
echo "║      🚀 MeFriend Railway Setup Helper Script 🚀           ║"
echo "║                                                            ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Color codes
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${YELLOW}This script will guide you through Railway setup.${NC}"
echo ""
echo "Prerequisites needed:"
echo "1. Railway account (create at https://railway.app)"
echo "2. PostgreSQL database provisioned in Railway"
echo "3. DATABASE_PUBLIC_URL from Railway Variables"
echo ""

# Step 1: Check if .env exists
echo -e "${YELLOW}Step 1: Checking .env file...${NC}"
if [ -f .env ]; then
    echo -e "${GREEN}✅ .env file found${NC}"
    
    # Check if DATABASE_PUBLIC_URL is set
    if grep -q 'DATABASE_PUBLIC_URL=' .env; then
        DB_URL=$(grep 'DATABASE_PUBLIC_URL=' .env | cut -d'=' -f2 | tr -d '"')
        if [[ $DB_URL == *"your_password_here"* ]] || [[ $DB_URL == *"your_railway_host"* ]]; then
            echo -e "${RED}⚠️  .env DATABASE_PUBLIC_URL is not configured${NC}"
            echo "Please update .env with your Railway URL:"
            echo "   nano .env"
            echo "   # Edit line: DATABASE_PUBLIC_URL=postgresql://..."
            exit 1
        else
            echo -e "${GREEN}✅ DATABASE_PUBLIC_URL is configured${NC}"
        fi
    fi
else
    echo -e "${RED}❌ .env file not found${NC}"
    exit 1
fi

echo ""

# Step 2: Check PostgreSQL client
echo -e "${YELLOW}Step 2: Checking PostgreSQL client...${NC}"
if command -v psql &> /dev/null; then
    echo -e "${GREEN}✅ psql (PostgreSQL client) is installed${NC}"
    psql --version
else
    echo -e "${RED}❌ psql not found. Install it:${NC}"
    echo "   macOS:   brew install postgresql"
    echo "   Ubuntu:  sudo apt-get install postgresql-client"
    echo "   Windows: https://www.postgresql.org/download/windows/"
    exit 1
fi

echo ""

# Step 3: Check Node.js packages
echo -e "${YELLOW}Step 3: Checking Node.js packages...${NC}"
if npm list pg dotenv &> /dev/null; then
    echo -e "${GREEN}✅ Required packages installed (pg, dotenv)${NC}"
else
    echo -e "${RED}❌ Missing packages. Installing...${NC}"
    npm install pg dotenv
    echo -e "${GREEN}✅ Packages installed${NC}"
fi

echo ""

# Step 4: Test database connection
echo -e "${YELLOW}Step 4: Testing database connection...${NC}"

node -e "
require('dotenv').config();
const pool = require('./db.js');

pool.query('SELECT NOW(), version()', (err, res) => {
  if (err) {
    console.error('\n❌ Connection failed:', err.message);
    console.error('Check your DATABASE_PUBLIC_URL in .env');
    process.exit(1);
  } else {
    console.log('✅ Connected to Railway PostgreSQL!');
    console.log('   Time:', res.rows[0].now);
    console.log('   Version:', res.rows[0].version.split('on')[0].trim());
    process.exit(0);
  }
});
"

echo ""

# Step 5: Offer to run schema
echo -e "${YELLOW}Step 5: Create database schema${NC}"
echo "This will create all 20+ tables needed for MeFriend."
echo ""
read -p "Do you want to run schema.sql now? (y/n): " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    DB_URL=$(grep 'DATABASE_PUBLIC_URL=' .env | cut -d'=' -f2 | tr -d '"')
    echo -e "${YELLOW}Running schema.sql...${NC}"
    
    if psql "$DB_URL" -f schema.sql; then
        echo -e "${GREEN}✅ Schema created successfully!${NC}"
        
        # Verify tables
        echo ""
        echo -e "${YELLOW}Verifying tables...${NC}"
        TABLE_COUNT=$(psql "$DB_URL" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" | xargs)
        echo -e "${GREEN}✅ $TABLE_COUNT tables created${NC}"
    else
        echo -e "${RED}❌ Schema creation failed${NC}"
        exit 1
    fi
else
    echo "Schema creation skipped. You can run it manually with:"
    echo "   psql \"\$(cat .env | grep DATABASE_PUBLIC_URL | cut -d'=' -f2 | tr -d '\"')\" -f schema.sql"
fi

echo ""

# Step 6: Ready to start
echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║                   ✅ SETUP COMPLETE! ✅                   ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "📋 Ready to start your MeFriend app!"
echo ""
echo "Start these in separate terminals:"
echo ""
echo "Terminal 1 - Backend:"
echo "   $ cd /Users/bikashkumar/MeFriend"
echo "   $ node MockAPIServer-PostgreSQL.js"
echo ""
echo "Terminal 2 - Frontend:"
echo "   $ cd /Users/bikashkumar/MeFriend/frontend/MeFriendApp"
echo "   $ npm start -- --clear"
echo ""
echo "Terminal 3 - Simulator:"
echo "   $ xcrun simctl openurl booted \"exp://localhost:8081\""
echo ""
echo "Then register in the app with:"
echo "   Phone: 9876543210"
echo "   Name: Test User"
echo "   DOB: 1998-05-15"
echo "   Gender: Male"
echo ""
echo "🎉 Enjoy your MeFriend app on Railway PostgreSQL!"
echo ""
