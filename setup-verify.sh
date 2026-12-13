#!/bin/bash

# MeFriend Setup Verification Script
# This script checks if all prerequisites are installed and configured

set -e

echo "================================"
echo "MeFriend Setup Verification"
echo "================================"
echo ""

# Color codes
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Counters
PASSED=0
FAILED=0
WARNINGS=0

# Function to check command existence
check_command() {
    if command -v $1 &> /dev/null; then
        echo -e "${GREEN}✓${NC} $1 is installed ($(command -v $1))"
        ((PASSED++))
        return 0
    else
        echo -e "${RED}✗${NC} $1 is NOT installed"
        ((FAILED++))
        return 1
    fi
}

# Function to check Java version
check_java() {
    if command -v java &> /dev/null; then
        VERSION=$(java -version 2>&1 | grep -oP 'version "\K[0-9.]+')
        MAJOR=$(echo $VERSION | cut -d. -f1)
        
        if [ "$MAJOR" -ge 21 ]; then
            echo -e "${GREEN}✓${NC} Java version $VERSION (OK)"
            ((PASSED++))
        else
            echo -e "${YELLOW}⚠${NC} Java version $VERSION (Requires 21+)"
            ((WARNINGS++))
        fi
    else
        echo -e "${RED}✗${NC} Java is NOT installed"
        ((FAILED++))
    fi
}

# Function to check directory
check_directory() {
    if [ -d "$1" ]; then
        echo -e "${GREEN}✓${NC} Directory exists: $1"
        ((PASSED++))
    else
        echo -e "${RED}✗${NC} Directory missing: $1"
        ((FAILED++))
    fi
}

# Function to check file
check_file() {
    if [ -f "$1" ]; then
        echo -e "${GREEN}✓${NC} File exists: $1"
        ((PASSED++))
    else
        echo -e "${RED}✗${NC} File missing: $1"
        ((FAILED++))
    fi
}

echo "1. Checking Prerequisites..."
echo "---"
check_command git
check_command java
check_command mvn
check_command psql
check_java
echo ""

echo "2. Checking Project Structure..."
echo "---"
check_directory "./backend"
check_directory "./backend/src/main/java"
check_directory "./backend/src/main/resources"
check_directory "./docs"
check_file "./schema.sql"
check_file "./README.md"
echo ""

echo "3. Checking Configuration Files..."
echo "---"
check_file "./.env.example"
check_file "./.gitignore"
check_file "./backend/pom.xml"
check_file "./backend/src/main/resources/application.properties"
echo ""

echo "4. Checking Java Source Files..."
echo "---"
check_file "./backend/src/main/java/com/mefriend/MefriendApplication.java"
check_file "./backend/src/main/java/com/mefriend/entity/User.java"
check_file "./backend/src/main/java/com/mefriend/repository/UserRepository.java"
check_file "./backend/src/main/java/com/mefriend/service/UserService.java"
check_file "./backend/src/main/java/com/mefriend/controller/UserController.java"
echo ""

echo "5. Checking Documentation..."
echo "---"
check_file "./README.md"
check_file "./DEVELOPMENT.md"
check_file "./ROADMAP.md"
check_file "./docs/API.md"
echo ""

echo "6. Checking .env Configuration..."
echo "---"
if [ -f "./.env" ]; then
    echo -e "${GREEN}✓${NC} .env file exists"
    ((PASSED++))
else
    echo -e "${YELLOW}⚠${NC} .env file not found (create from .env.example)"
    ((WARNINGS++))
fi
echo ""

echo "7. Git Status..."
echo "---"
if [ -d ".git" ]; then
    echo -e "${GREEN}✓${NC} Git repository initialized"
    ((PASSED++))
    
    COMMITS=$(git rev-list --all --count 2>/dev/null || echo "0")
    if [ "$COMMITS" -gt 0 ]; then
        echo -e "${GREEN}✓${NC} Git commits exist ($COMMITS)"
        ((PASSED++))
    else
        echo -e "${YELLOW}⚠${NC} No commits found"
        ((WARNINGS++))
    fi
else
    echo -e "${RED}✗${NC} Git not initialized"
    ((FAILED++))
fi
echo ""

echo "================================"
echo "Summary"
echo "================================"
echo -e "${GREEN}Passed:${NC}   $PASSED"
echo -e "${YELLOW}Warnings:${NC} $WARNINGS"
echo -e "${RED}Failed:${NC}   $FAILED"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All essential checks passed!${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Copy .env.example to .env: cp .env.example .env"
    echo "2. Edit .env with your credentials"
    echo "3. Set up PostgreSQL database:"
    echo "   psql 'your-database-url' -f schema.sql"
    echo "4. Build the backend:"
    echo "   cd backend && mvn clean package"
    echo "5. Run the backend:"
    echo "   mvn spring-boot:run"
else
    echo -e "${RED}✗ Some essential checks failed!${NC}"
    echo ""
    echo "Please install missing components and try again."
fi
