/**
 * MeFriend Backend Server - PostgreSQL Edition
 * Runs on localhost:8080 or deployed to Railway
 * 
 * Features:
 * - User registration and authentication
 * - Wallet management and coin transactions
 * - Call initiation and billing
 * - Chat and messaging
 * - PostgreSQL database integration
 */

require('dotenv').config();
const http = require('http');
const url = require('url');
const pool = require('./db');

const PORT = process.env.PORT || 8080;
const HOST = process.env.HOST || 'localhost';

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function json(data, statusCode = 200) {
  return {
    body: JSON.stringify(data),
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  };
}

function error(message, statusCode = 400) {
  return json({ error: message, timestamp: new Date().toISOString() }, statusCode);
}

function validateAge(dob) {
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age >= 18;
}

function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function validatePhone(phone) {
  const re = /^\d{10,15}$/;
  return re.test(phone.replace(/[^\d]/g, ''));
}

// ============================================================================
// API ENDPOINTS
// ============================================================================

const coinPacks = [
  { id: 1, price: 10, coins: 60, name: 'Starter', badge: null },
  { id: 2, price: 40, coins: 260, name: 'Basic', badge: null },
  { id: 3, price: 99, coins: 700, name: 'Popular', badge: 'Most Popular' },
  { id: 4, price: 199, coins: 1500, name: 'Value', badge: null },
  { id: 5, price: 499, coins: 4000, name: 'Super', badge: 'Best Value' },
  { id: 6, price: 999, coins: 9000, name: 'Mega', badge: null },
];

// Handler functions for each endpoint
async function handleRegister(req, res, body) {
  try {
    const data = JSON.parse(body);
    const { phone_number, name, dob, gender, bio = '' } = data;

    // Validation
    if (!phone_number || !name || !dob || !gender) {
      return sendResponse(res, error('Missing required fields: phone_number, name, dob, gender', 400));
    }

    if (!validatePhone(phone_number)) {
      return sendResponse(res, error('Invalid phone number', 400));
    }

    if (!validateAge(dob)) {
      return sendResponse(res, error('Must be 18 years or older', 400));
    }

    if (!['M', 'F', 'Other'].includes(gender)) {
      return sendResponse(res, error('Invalid gender. Must be M, F, or Other', 400));
    }

    // Check if user already exists
    const existingUser = await pool.query('SELECT id FROM users WHERE phone_number = $1', [phone_number]);
    if (existingUser.rows.length > 0) {
      return sendResponse(res, error('User with this phone number already exists', 400));
    }

    // Create user
    const userResult = await pool.query(
      `INSERT INTO users (phone_number, name, age, gender, bio, status)
       VALUES ($1, $2, $3, $4, $5, 'active')
       RETURNING id, phone_number, name, age, gender, bio, created_at`,
      [phone_number, name, calculateAge(dob), gender, bio]
    );

    const user = userResult.rows[0];
    const userId = user.id;

    // Create user profile
    await pool.query(
      `INSERT INTO user_profiles (user_id, is_online)
       VALUES ($1, true)`,
      [userId]
    );

    // Create wallet with 300 starting coins (free demo)
    const walletResult = await pool.query(
      `INSERT INTO wallets (user_id, balance, free_call_used)
       VALUES ($1, 300, false)
       RETURNING balance`,
      [userId]
    );

    // Log the transaction
    await pool.query(
      `INSERT INTO coin_transactions (user_id, amount, type, description, balance_after)
       VALUES ($1, 300, 'credit', 'Welcome bonus - 300 coins', 300)`,
      [userId]
    );

    return sendResponse(
      res,
      json({
        success: true,
        message: 'Registration successful! You received 300 free coins',
        user: {
          id: user.id,
          phone_number: user.phone_number,
          name: user.name,
          age: user.age,
          gender: user.gender,
          bio: user.bio,
        },
        wallet: {
          balance: 300,
          currency: 'coins',
          free_call_minutes: 5,
        },
        created_at: user.created_at,
      }, 201)
    );
  } catch (err) {
    console.error('Register error:', err);
    return sendResponse(res, error(`Registration failed: ${err.message}`, 500));
  }
}

async function handleGetWallet(req, res, userId) {
  try {
    const walletResult = await pool.query(
      `SELECT id, balance, free_call_used FROM wallets WHERE user_id = $1`,
      [userId]
    );

    if (walletResult.rows.length === 0) {
      return sendResponse(res, error('Wallet not found', 404));
    }

    const wallet = walletResult.rows[0];

    // Get recent transactions
    const transactionsResult = await pool.query(
      `SELECT amount, type, description, created_at FROM coin_transactions
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [userId]
    );

    return sendResponse(
      res,
      json({
        success: true,
        wallet: {
          id: wallet.id,
          balance: wallet.balance,
          currency: 'coins',
          free_call_used: wallet.free_call_used,
          free_call_minutes_remaining: wallet.free_call_used ? 0 : 5,
        },
        recent_transactions: transactionsResult.rows,
      })
    );
  } catch (err) {
    console.error('Get wallet error:', err);
    return sendResponse(res, error(`Failed to get wallet: ${err.message}`, 500));
  }
}

async function handleInitiateCall(req, res, body) {
  try {
    const data = JSON.parse(body);
    const { user_id, call_type, friend_id, friend_name } = data;

    if (!user_id || !call_type || !['audio', 'video'].includes(call_type)) {
      return sendResponse(res, error('Invalid call_type. Must be audio or video', 400));
    }

    // Get user's wallet
    const walletResult = await pool.query(
      `SELECT id, balance, free_call_used FROM wallets WHERE user_id = $1 FOR UPDATE`,
      [user_id]
    );

    if (walletResult.rows.length === 0) {
      return sendResponse(res, error('Wallet not found', 404));
    }

    const wallet = walletResult.rows[0];
    const ratePerMinute = call_type === 'audio' ? 10 : 20;
    const freeDuration = wallet.free_call_used ? 0 : 5;
    const callDuration = 1; // 1 minute for each call

    // Check balance
    if (wallet.balance < ratePerMinute && freeDuration === 0) {
      return sendResponse(res, error(`Insufficient coins. Need ${ratePerMinute} coins`, 400));
    }

    // Create call record
    const callResult = await pool.query(
      `INSERT INTO calls (caller_id, receiver_id, call_type, status, started_at, duration_minutes, coins_per_minute)
       VALUES ($1, $2, $3, 'initiated', NOW(), 1, $4)
       RETURNING id, caller_id, receiver_id, call_type, status, started_at`,
      [user_id, friend_id || `friend_${Math.random().toString(36).substr(2, 9)}`, call_type, ratePerMinute]
    );

    const call = callResult.rows[0];
    const callId = call.id;

    // Deduct coins if not free call or free call already used
    if (freeDuration === 0) {
      const coinsDeducted = ratePerMinute * callDuration;
      await pool.query(
        `UPDATE wallets SET balance = balance - $1 WHERE id = $2`,
        [coinsDeducted, wallet.id]
      );

      await pool.query(
        `INSERT INTO coin_transactions (user_id, amount, type, description, balance_after)
         VALUES ($1, -$2, 'debit', $3, (SELECT balance FROM wallets WHERE id = $4))`,
        [user_id, coinsDeducted, `${call_type.toUpperCase()} call with ${friend_name || 'friend'}`, wallet.id]
      );
    } else {
      // Mark free call as used
      await pool.query(
        `UPDATE wallets SET free_call_used = true WHERE id = $1`,
        [wallet.id]
      );
    }

    return sendResponse(
      res,
      json({
        success: true,
        message: `${call_type.toUpperCase()} call initiated`,
        call: {
          id: callId,
          caller_id: call.caller_id,
          receiver_id: call.receiver_id,
          call_type: call.call_type,
          status: call.status,
          started_at: call.started_at,
          duration_seconds: 30, // Demo calls last 30 seconds
          free_call: freeDuration > 0,
        },
        wallet_balance: wallet.balance - (freeDuration === 0 ? ratePerMinute : 0),
      }, 201)
    );
  } catch (err) {
    console.error('Initiate call error:', err);
    return sendResponse(res, error(`Failed to initiate call: ${err.message}`, 500));
  }
}

async function handleEndCall(req, res, callId, body) {
  try {
    const data = body ? JSON.parse(body) : {};
    const { user_id, duration_seconds = 30 } = data;

    // Get call details
    const callResult = await pool.query(
      `SELECT id, caller_id, duration_minutes, coins_per_minute FROM calls WHERE id = $1`,
      [callId]
    );

    if (callResult.rows.length === 0) {
      return sendResponse(res, error('Call not found', 404));
    }

    const call = callResult.rows[0];
    const durationMinutes = Math.ceil(duration_seconds / 60);

    // Update call record
    await pool.query(
      `UPDATE calls SET status = 'ended', ended_at = NOW(), duration_minutes = $1 WHERE id = $2`,
      [durationMinutes, callId]
    );

    return sendResponse(
      res,
      json({
        success: true,
        message: 'Call ended',
        call: {
          id: callId,
          duration_seconds,
          duration_minutes: durationMinutes,
          coins_charged: call.coins_per_minute * durationMinutes,
        },
      })
    );
  } catch (err) {
    console.error('End call error:', err);
    return sendResponse(res, error(`Failed to end call: ${err.message}`, 500));
  }
}

async function handleBuyCoins(req, res, body) {
  try {
    const data = JSON.parse(body);
    const { user_id, pack_id } = data;

    if (!user_id || !pack_id) {
      return sendResponse(res, error('Missing user_id or pack_id', 400));
    }

    // Find coin pack
    const pack = coinPacks.find(p => p.id === parseInt(pack_id));
    if (!pack) {
      return sendResponse(res, error('Invalid coin pack', 404));
    }

    // Get wallet
    const walletResult = await pool.query(
      `SELECT id, balance FROM wallets WHERE user_id = $1 FOR UPDATE`,
      [user_id]
    );

    if (walletResult.rows.length === 0) {
      return sendResponse(res, error('Wallet not found', 404));
    }

    const wallet = walletResult.rows[0];
    const newBalance = wallet.balance + pack.coins;

    // Create purchase record
    const purchaseResult = await pool.query(
      `INSERT INTO purchases (user_id, pack_id, amount, currency, coins_purchased, status)
       VALUES ($1, $2, $3, 'INR', $4, 'completed')
       RETURNING id, created_at`,
      [user_id, pack.id, pack.price, pack.coins]
    );

    // Update wallet
    await pool.query(
      `UPDATE wallets SET balance = $1 WHERE id = $2`,
      [newBalance, wallet.id]
    );

    // Create transaction record
    await pool.query(
      `INSERT INTO coin_transactions (user_id, amount, type, description, balance_after)
       VALUES ($1, $2, 'credit', $3, $4)`,
      [user_id, pack.coins, `Purchased ${pack.name} pack (${pack.coins} coins) for ₹${pack.price}`, newBalance]
    );

    return sendResponse(
      res,
      json({
        success: true,
        message: `Successfully purchased ${pack.coins} coins`,
        purchase: {
          id: purchaseResult.rows[0].id,
          pack_name: pack.name,
          coins: pack.coins,
          price: `₹${pack.price}`,
          purchased_at: purchaseResult.rows[0].created_at,
        },
        wallet: {
          balance: newBalance,
          previous_balance: wallet.balance,
        },
      }, 201)
    );
  } catch (err) {
    console.error('Buy coins error:', err);
    return sendResponse(res, error(`Failed to purchase coins: ${err.message}`, 500));
  }
}

async function handleGetCoinPacks(req, res) {
  try {
    return sendResponse(
      res,
      json({
        success: true,
        coin_packs: coinPacks,
        note: 'Prices in INR (₹). Real purchases require Google Play Billing integration.',
      })
    );
  } catch (err) {
    console.error('Get coin packs error:', err);
    return sendResponse(res, error(`Failed to get coin packs: ${err.message}`, 500));
  }
}

function handleHealth(req, res) {
  return sendResponse(
    res,
    json({
      status: 'UP',
      message: 'MeFriend Backend is running',
      timestamp: new Date().toISOString(),
      database: 'PostgreSQL (Railway)',
      version: '1.0.0',
    })
  );
}

// ============================================================================
// ROUTING
// ============================================================================

function matchRoute(method, pathname) {
  if (method === 'OPTIONS') return { type: 'options' };

  // Health check
  if (pathname === '/api/v1/health') return { type: 'health' };

  // User registration
  if (pathname === '/api/v1/users/register' && method === 'POST') {
    return { type: 'register' };
  }

  // Get wallet
  const walletMatch = pathname.match(/^\/api\/v1\/wallet\/([a-f0-9-]+)$/);
  if (walletMatch && method === 'GET') {
    return { type: 'wallet', userId: walletMatch[1] };
  }

  // Initiate call
  if (pathname === '/api/v1/calls/initiate' && method === 'POST') {
    return { type: 'call_initiate' };
  }

  // End call
  const endCallMatch = pathname.match(/^\/api\/v1\/calls\/([a-f0-9-]+)\/end$/);
  if (endCallMatch && method === 'POST') {
    return { type: 'call_end', callId: endCallMatch[1] };
  }

  // Buy coins
  if (pathname === '/api/v1/wallet/buy-coins' && method === 'POST') {
    return { type: 'buy_coins' };
  }

  // Get coin packs
  if (pathname === '/api/v1/coin-packs' && method === 'GET') {
    return { type: 'coin_packs' };
  }

  return null;
}

function sendResponse(res, response) {
  res.writeHead(response.statusCode, response.headers);
  res.end(response.body);
}

function calculateAge(dob) {
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

// ============================================================================
// SERVER SETUP
// ============================================================================

const server = http.createServer(async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const pathname = url.parse(req.url).pathname;
  const method = req.method;

  console.log(`📨 ${method} ${pathname}`);

  const route = matchRoute(method, pathname);

  if (!route) {
    sendResponse(res, error('Not found', 404));
    return;
  }

  // Handle health check
  if (route.type === 'health') {
    return sendResponse(res, handleHealth(req, res));
  }

  // Handle GET requests (no body needed)
  if (method === 'GET') {
    if (route.type === 'wallet') {
      return handleGetWallet(req, res, route.userId);
    }
    if (route.type === 'coin_packs') {
      return handleGetCoinPacks(req, res);
    }
  }

  // Handle POST requests (need to read body)
  if (method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
      if (body.length > 1e6) {
        req.connection.destroy();
      }
    });

    req.on('end', async () => {
      try {
        if (route.type === 'register') {
          return handleRegister(req, res, body);
        }
        if (route.type === 'call_initiate') {
          return handleInitiateCall(req, res, body);
        }
        if (route.type === 'call_end') {
          return handleEndCall(req, res, route.callId, body);
        }
        if (route.type === 'buy_coins') {
          return handleBuyCoins(req, res, body);
        }
      } catch (err) {
        console.error('Request handler error:', err);
        sendResponse(res, error('Internal server error', 500));
      }
    });

    return;
  }

  sendResponse(res, error('Method not allowed', 405));
});

server.listen(PORT, HOST, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║          🎉 MeFriend Backend Server Started! 🎉           ║
║                                                            ║
║  🔗 URL: http://${HOST}:${PORT}                                     ║
║  💾 Database: PostgreSQL (Railway)                         ║
║  ✅ Status: Running                                        ║
║                                                            ║
║  Endpoints:                                                ║
║  POST   /api/v1/users/register      - Register user       ║
║  GET    /api/v1/wallet/{userId}     - Get wallet          ║
║  POST   /api/v1/calls/initiate      - Start call          ║
║  POST   /api/v1/calls/{id}/end      - End call            ║
║  POST   /api/v1/wallet/buy-coins    - Purchase coins      ║
║  GET    /api/v1/coin-packs          - Get coin packs      ║
║  GET    /api/v1/health              - Health check        ║
║                                                            ║
║  Test: curl http://${HOST}:${PORT}/api/v1/health              ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    pool.end();
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  server.close(() => {
    pool.end();
    process.exit(0);
  });
});
