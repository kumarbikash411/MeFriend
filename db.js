const { Pool } = require('pg');
require('dotenv').config();

// Create connection pool for Railway PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_PUBLIC_URL || 'postgresql://localhost/mefriend',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Log connection events
pool.on('connect', () => {
  console.log('✅ PostgreSQL connection established');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected error on idle client', err);
});

// Test connection
pool.query('SELECT NOW()', (err, result) => {
  if (err) {
    console.error('❌ Database connection test failed:', err.message);
  } else {
    console.log('✅ Database connection successful! Time:', result.rows[0].now);
  }
});

module.exports = pool;
