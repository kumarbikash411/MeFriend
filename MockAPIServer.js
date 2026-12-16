const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');

// Mock database
const users = new Map();
const wallets = new Map();
const coinTransactions = [];
const calls = [];
let userIdCounter = 1000;
const databasePath = path.join(__dirname, '.mefriend-mock-database.json');

function loadDatabase() {
  try {
    const saved = JSON.parse(fs.readFileSync(databasePath, 'utf8'));
    for (const [id, user] of saved.users || []) users.set(id, user);
    for (const [id, wallet] of saved.wallets || []) wallets.set(id, wallet);
    coinTransactions.push(...(saved.coinTransactions || []));
    calls.push(...(saved.calls || []));
    const nextSavedId = Array.from(users.keys()).reduce((next, id) => {
      const match = /^user_(\d+)$/.exec(id);
      return match ? Math.max(next, Number(match[1]) + 1) : next;
    }, 1000);
    userIdCounter = Math.max(1000, saved.userIdCounter || 1000, nextSavedId);
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Could not load local mock database:', err.message);
  }
}

function saveDatabase() {
  const temporaryPath = `${databasePath}.tmp`;
  fs.writeFileSync(temporaryPath, JSON.stringify({
    users: Array.from(users.entries()),
    wallets: Array.from(wallets.entries()),
    coinTransactions,
    calls,
    userIdCounter,
  }, null, 2));
  fs.renameSync(temporaryPath, databasePath);
}

loadDatabase();

// Coin packs
const coinPacks = [
  { id: 1, price: 10, coins: 60, name: 'Starter' },
  { id: 2, price: 40, coins: 260, name: 'Basic' },
  { id: 3, price: 99, coins: 700, name: 'Popular' },
  { id: 4, price: 199, coins: 1500, name: 'Value' },
  { id: 5, price: 499, coins: 4000, name: 'Super' },
  { id: 6, price: 999, coins: 9000, name: 'Mega' },
];

// Helper functions
function generateUserId() {
  while (users.has(`user_${userIdCounter}`)) userIdCounter += 1;
  return `user_${userIdCounter++}`;
}

function generateUUID() {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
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

function validateAge(dob) {
  return calculateAge(dob) >= 18;
}

function json(data, statusCode = 200) {
  return { body: JSON.stringify(data), statusCode };
}

function error(message, statusCode = 400) {
  return json({ error: message, timestamp: new Date().toISOString() }, statusCode);
}

function matchRoute(method, pathname) {
  const patterns = [
    { pattern: /^\/api\/v1\/users\/register$/, key: 'POST /api/v1/users/register' },
    { pattern: /^\/api\/v1\/users$/, key: 'GET /api/v1/users' },
    { pattern: /^\/api\/v1\/users\/phone\/[^/]+$/, key: 'GET /api/v1/users/phone/:phoneNumber' },
    { pattern: /^\/api\/v1\/users\/[^/]+$/, key: 'GET /api/v1/users/:userId' },
    { pattern: /^\/api\/v1\/wallet\/[^/]+$/, key: 'GET /api/v1/wallet/:userId' },
    { pattern: /^\/api\/v1\/wallet\/[^/]+\/add-coins$/, key: 'POST /api/v1/wallet/:userId/add-coins' },
    { pattern: /^\/api\/v1\/coin-packs$/, key: 'GET /api/v1/coin-packs' },
    { pattern: /^\/api\/v1\/calls\/initiate$/, key: 'POST /api/v1/calls/initiate' },
    { pattern: /^\/api\/v1\/calls\/[^/]+\/end$/, key: 'POST /api/v1/calls/:callId/end' },
    { pattern: /^\/api\/v1\/health$/, key: 'GET /api/v1/health' },
  ];

  for (const { pattern, key } of patterns) {
    if (pattern.test(pathname)) {
      const keyMethod = key.split(' ')[0];
      if (keyMethod === method) {
        return key;
      }
    }
  }
  return null;
}

function extractParams(method, pathname, key) {
  const params = {};
  if (key.includes(':userId')) {
    const match = pathname.match(/^\/api\/v1\/users\/([^/]+)$/);
    if (match) params.userId = match[1];
    const match2 = pathname.match(/^\/api\/v1\/wallet\/([^/]+)(?:\/add-coins)?$/);
    if (match2) params.userId = match2[1];
  }
  if (key.includes(':phoneNumber')) {
    const match = pathname.match(/^\/api\/v1\/users\/phone\/([^/]+)$/);
    if (match) params.phoneNumber = decodeURIComponent(match[1]);
  }
  if (key.includes(':callId')) {
    const match = pathname.match(/^\/api\/v1\/calls\/([^/]+)\/end$/);
    if (match) params.callId = match[1];
  }
  return params;
}

// API Handlers
const handlers = {
  'POST /api/v1/users/register': (req, body) => {
    try {
      const { name, phoneNumber, dob, gender, language, interests, bio } = JSON.parse(body);
      const normalizedPhone = String(phoneNumber || '').trim();
      
      if (!name || !normalizedPhone || !dob) {
        return error('Missing required fields: name, phoneNumber, dob', 400);
      }

      if (Array.from(users.values()).some(existing => existing.phoneNumber === normalizedPhone)) {
        return error('Phone number already registered. Sign in instead.', 409);
      }

      if (!validateAge(dob)) {
        return error('User must be 18 or older', 400);
      }

      const userId = generateUserId();
      const user = {
        id: userId,
        name,
        phoneNumber: normalizedPhone,
        gender: gender || 'NOT_SPECIFIED',
        age: calculateAge(dob),
        isVerified: true,
        isActive: true,
        createdAt: new Date().toISOString(),
        onlineStatus: 'ONLINE'
      };

      const profile = {
        userId,
        bio: bio || '',
        interests: interests || [],
        languages: language ? [language] : ['English'],
        profilePhoto: `https://api.example.com/photos/${userId}`,
        postsCount: 0,
        followersCount: 0,
        followingCount: 0
      };

      const wallet = {
        userId,
        balance: 300, // Free 5-min demo
        totalSpent: 0,
        totalEarned: 0
      };

      users.set(userId, { ...user, profile });
      wallets.set(userId, wallet);
      saveDatabase();

      return json({
        message: 'User registered successfully',
        user: {
          id: userId,
          name,
          phoneNumber: normalizedPhone,
          createdAt: user.createdAt,
          profile
        },
        wallet: { balance: wallet.balance, userId }
      }, 201);
    } catch (e) {
      return error(`Invalid request: ${e.message}`, 400);
    }
  },

  'GET /api/v1/users': () => json(Array.from(users.values(), user => ({
    userId: user.id,
    name: user.name,
    gender: user.gender,
    age: user.age,
    interests: user.profile.interests,
    onlineStatus: user.onlineStatus
  }))),

  'GET /api/v1/users/phone/:phoneNumber': (req, body, params) => {
    const phoneNumber = String(params.phoneNumber || '').trim();
    const user = Array.from(users.values()).find(candidate => candidate.phoneNumber === phoneNumber);
    if (!user) return error('No account found for that phone number.', 404);

    return json({
      id: user.id,
      userId: user.id,
      name: user.name,
      phoneNumber: user.phoneNumber,
      age: user.age,
      gender: user.gender,
      bio: user.profile.bio,
      onlineStatus: user.onlineStatus,
      createdAt: user.createdAt
    });
  },

  'GET /api/v1/users/:userId': (req, body, params) => {
    const { userId } = params;
    const user = users.get(userId);
    
    if (!user) {
      return error('User not found', 404);
    }

    return json({
      id: user.id,
      name: user.name,
      phoneNumber: user.phoneNumber,
      onlineStatus: user.onlineStatus,
      profile: user.profile,
      createdAt: user.createdAt
    });
  },

  'GET /api/v1/wallet/:userId': (req, body, params) => {
    const { userId } = params;
    const wallet = wallets.get(userId);
    
    if (!wallet) {
      return error('Wallet not found', 404);
    }

    return json({
      userId,
      balance: wallet.balance,
      currency: 'coins',
      totalSpent: wallet.totalSpent,
      totalEarned: wallet.totalEarned,
      transactions: coinTransactions.filter(t => t.userId === userId).slice(-10)
    });
  },

  'POST /api/v1/wallet/:userId/add-coins': (req, body, params) => {
    try {
      const { userId } = params;
      const { packId } = JSON.parse(body);
      
      const wallet = wallets.get(userId);
      if (!wallet) {
        return error('Wallet not found', 404);
      }

      const pack = coinPacks.find(p => p.id == packId);
      if (!pack) {
        return error('Invalid coin pack', 400);
      }

      wallet.balance += pack.coins;
      wallet.totalEarned += pack.coins;

      const transaction = {
        id: generateUUID(),
        userId,
        type: 'PURCHASE',
        amount: pack.coins,
        packId,
        timestamp: new Date().toISOString(),
        status: 'SUCCESS'
      };
      coinTransactions.push(transaction);
      saveDatabase();

      return json({
        message: 'Coins added successfully',
        wallet: { balance: wallet.balance, userId },
        pack: { id: pack.id, coins: pack.coins, price: pack.price },
        transaction
      });
    } catch (e) {
      return error(`Invalid request: ${e.message}`, 400);
    }
  },

  'GET /api/v1/coin-packs': (req, body) => {
    return json({
      packs: coinPacks.map(p => ({
        id: p.id,
        coins: p.coins,
        price: p.price,
        currency: 'INR',
        name: p.name,
        pricePerCoin: (p.price / p.coins).toFixed(2)
      }))
    });
  },

  'POST /api/v1/calls/initiate': (req, body, params) => {
    try {
      const { callerId, receiverId, callType } = JSON.parse(body);
      
      const caller = users.get(callerId);
      const receiver = users.get(receiverId);
      
      if (!caller || !receiver) {
        return error('User not found', 404);
      }

      const callId = generateUUID();
      const coinsPerMinute = callType === 'VIDEO' ? 20 : 10;
      
      const call = {
        id: callId,
        callerId,
        receiverId,
        callType,
        status: 'INITIATED',
        coinsPerMinute,
        startTime: new Date().toISOString(),
        endTime: null,
        duration: 0,
        coinsDeducted: 0
      };

      calls.push(call);
      saveDatabase();

      return json({
        message: 'Call initiated',
        call: {
          id: callId,
          status: 'INITIATED',
          callType,
          coinsPerMinute,
          receiver: { id: receiverId, name: receiver.name }
        }
      }, 201);
    } catch (e) {
      return error(`Invalid request: ${e.message}`, 400);
    }
  },

  'POST /api/v1/calls/:callId/end': (req, body, params) => {
    try {
      const { callId } = params;
      const { durationSeconds } = JSON.parse(body);
      
      const call = calls.find(c => c.id === callId);
      if (!call) {
        return error('Call not found', 404);
      }

      const durationMinutes = Math.ceil(durationSeconds / 60);
      const coinsDeducted = durationMinutes * call.coinsPerMinute;
      
      const callerWallet = wallets.get(call.callerId);
      if (callerWallet.balance < coinsDeducted) {
        return error('Insufficient coins', 400);
      }

      callerWallet.balance -= coinsDeducted;
      callerWallet.totalSpent += coinsDeducted;
      
      const receiverWallet = wallets.get(call.receiverId);
      receiverWallet.balance += coinsDeducted * 0.7;
      receiverWallet.totalEarned += coinsDeducted * 0.7;

      call.status = 'ENDED';
      call.endTime = new Date().toISOString();
      call.duration = durationSeconds;
      call.coinsDeducted = coinsDeducted;

      const transaction = {
        id: generateUUID(),
        userId: call.callerId,
        type: 'CALL_DEBIT',
        amount: -coinsDeducted,
        callId,
        timestamp: new Date().toISOString(),
        status: 'SUCCESS'
      };
      coinTransactions.push(transaction);
      saveDatabase();

      return json({
        message: 'Call ended',
        call: {
          id: callId,
          duration: durationSeconds,
          durationMinutes,
          coinsDeducted,
          callerBalance: callerWallet.balance,
          receiverEarned: coinsDeducted * 0.7
        }
      });
    } catch (e) {
      return error(`Invalid request: ${e.message}`, 400);
    }
  },

  'GET /api/v1/health': (req) => {
    return json({
      status: 'UP',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      environment: 'mock-simulator'
    });
  },

  'GET /': (req) => {
    return {
      body: `
<!DOCTYPE html>
<html>
<head>
  <title>MeFriend API - Mock Simulator</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 1000px; margin: 50px auto; }
    .endpoint { background: #f5f5f5; padding: 15px; margin: 10px 0; border-left: 4px solid #007bff; }
    .method { font-weight: bold; color: #007bff; }
    .path { font-family: monospace; }
    h1 { color: #333; }
    .success { color: green; }
    .error { color: red; }
  </style>
</head>
<body>
  <h1>🎉 MeFriend Mock API Simulator</h1>
  <p>Backend is running! Use the endpoints below to test the app.</p>
  
  <h2>Available Endpoints:</h2>
  
  <div class="endpoint">
    <div class="method">POST</div>
    <div class="path">/api/v1/users/register</div>
    <p>Register a new user</p>
    <p>Body: { name, phoneNumber, dob, gender, language, interests, bio }</p>
  </div>

  <div class="endpoint">
    <div class="method">GET</div>
    <div class="path">/api/v1/users/:userId</div>
    <p>Get user profile</p>
  </div>

  <div class="endpoint">
    <div class="method">GET</div>
    <div class="path">/api/v1/wallet/:userId</div>
    <p>Get wallet balance</p>
  </div>

  <div class="endpoint">
    <div class="method">GET</div>
    <div class="path">/api/v1/coin-packs</div>
    <p>List all coin packs</p>
  </div>

  <div class="endpoint">
    <div class="method">POST</div>
    <div class="path">/api/v1/wallet/:userId/add-coins</div>
    <p>Add coins to wallet</p>
    <p>Body: { packId }</p>
  </div>

  <div class="endpoint">
    <div class="method">POST</div>
    <div class="path">/api/v1/calls/initiate</div>
    <p>Initiate a call</p>
    <p>Body: { callerId, receiverId, callType: 'AUDIO' | 'VIDEO' }</p>
  </div>

  <div class="endpoint">
    <div class="method">POST</div>
    <div class="path">/api/v1/calls/:callId/end</div>
    <p>End a call and deduct coins</p>
    <p>Body: { durationSeconds }</p>
  </div>

  <div class="endpoint">
    <div class="method">GET</div>
    <div class="path">/api/v1/health</div>
    <p>Health check</p>
  </div>

  <hr>
  <p><strong>Try it out:</strong></p>
  <ul>
    <li>Open your terminal</li>
    <li>Run: curl http://localhost:8080/api/v1/health</li>
    <li>See TESTING_GUIDE.md for complete examples</li>
  </ul>
</body>
</html>
      `,
      statusCode: 200
    };
  }
};

const testUsers = [
  { name: 'Aarav (Test)', phoneNumber: 'test-male-1', gender: 'MALE', interests: ['Music', 'Sports'] },
  { name: 'Rohan (Test)', phoneNumber: 'test-male-2', gender: 'MALE', interests: ['Travel', 'Movies'] },
  { name: 'Ananya (Test)', phoneNumber: 'test-female-1', gender: 'FEMALE', interests: ['Music', 'Travel'] },
  { name: 'Priya (Test)', phoneNumber: 'test-female-2', gender: 'FEMALE', interests: ['Movies', 'Sports'] }
];

for (const user of testUsers) {
  if (Array.from(users.values()).some(existing => existing.phoneNumber === user.phoneNumber)) continue;
  const result = handlers['POST /api/v1/users/register'](null, JSON.stringify({
    ...user,
    dob: '1998-01-01'
  }));
  if (result.statusCode !== 201) {
    throw new Error(`Failed to create mock test user: ${result.body}`);
  }
}

// Server
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    // Try to match route
    let key = matchRoute(method, pathname);
    
    // Handle root path
    if (pathname === '/' && method === 'GET') {
      key = 'GET /';
    }

    let handler = handlers[key];

    if (handler) {
      try {
        const params = extractParams(method, pathname, key);
        const result = handler(req, body, params);
        res.writeHead(result.statusCode || 200, { 'Content-Type': 'application/json' });
        res.end(result.body);
      } catch (e) {
        const errorResult = error(`Server error: ${e.message}`, 500);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(errorResult.body);
      }
    } else {
      const result = error('Not found', 404);
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(result.body);
    }
  });
});

const PORT = 8080;
server.listen(PORT, () => {
  console.log(`\n╔════════════════════════════════════════════════════════╗`);
  console.log(`║   🎉 MeFriend Mock API Simulator Started! 🎉           ║`);
  console.log(`╚════════════════════════════════════════════════════════╝`);
  console.log(`\n📡 Server running on http://localhost:${PORT}`);
  console.log(`\n📚 Available endpoints:`);
  console.log(`   • GET  / (web UI)`);
  console.log(`   • GET  /api/v1/health`);
  console.log(`   • POST /api/v1/users/register`);
  console.log(`   • GET  /api/v1/users`);
  console.log(`   • GET  /api/v1/users/phone/:phoneNumber`);
  console.log(`   • GET  /api/v1/users/:userId`);
  console.log(`   • GET  /api/v1/wallet/:userId`);
  console.log(`   • POST /api/v1/wallet/:userId/add-coins`);
  console.log(`   • GET  /api/v1/coin-packs`);
  console.log(`   • POST /api/v1/calls/initiate`);
  console.log(`   • POST /api/v1/calls/:callId/end`);
  console.log(`\n🧪 Test with: curl http://localhost:${PORT}/api/v1/health`);
  console.log(`\n📖 See /Users/bikashkumar/MeFriend/TESTING_GUIDE.md for examples\n`);
});
