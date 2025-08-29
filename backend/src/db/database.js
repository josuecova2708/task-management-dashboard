const { Pool } = require('pg');

// Log the connection attempt
console.log('Attempting to connect to database...');
console.log('DATABASE_URL exists:', !!process.env.DATABASE_URL);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Test database connection with better error handling
pool.connect()
  .then((client) => {
    console.log('✅ Connected to PostgreSQL database successfully!');
    
    // Test query to verify connection
    return client.query('SELECT current_database(), current_user, version()')
      .then(result => {
        console.log('📊 Database info:');
        console.log('   - Database:', result.rows[0].current_database);
        console.log('   - User:', result.rows[0].current_user);
        console.log('   - Version:', result.rows[0].version.split(',')[0]);
        client.release();
      });
  })
  .catch((err) => {
    console.error('❌ Error connecting to database:');
    console.error('   Error code:', err.code);
    console.error('   Error message:', err.message);
    
    if (err.code === 'ECONNREFUSED') {
      console.error('   → PostgreSQL server is not running or not accessible');
    } else if (err.code === '28P01') {
      console.error('   → Invalid password for PostgreSQL user');
    } else if (err.code === '3D000') {
      console.error('   → Database "task_management" does not exist');
    } else if (err.code === 'ENOTFOUND') {
      console.error('   → Cannot resolve hostname (check DATABASE_URL)');
    }
    
    console.error('\n💡 Check your .env file and ensure:');
    console.error('   1. PostgreSQL is running');
    console.error('   2. Database "task_management" exists');
    console.error('   3. Password is correct');
    console.error('   4. DATABASE_URL format is: postgresql://username:password@localhost:5432/task_management');
  });

// Test connection function
const testConnection = async () => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log('✅ Database connection test successful:', result.rows[0].now);
    client.release();
  } catch (err) {
    console.error('❌ Database connection test failed:', err.message);
  }
};

module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
  pool,
  testConnection
};