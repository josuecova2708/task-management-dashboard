const jwt = require('jsonwebtoken');
const db = require('../db/database');

const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return next(new Error('Authentication token required'));
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database
    const result = await db.query(
      'SELECT id, email, full_name, avatar_url FROM users WHERE id = $1',
      [decoded.userId]
    );
    
    if (result.rows.length === 0) {
      return next(new Error('User not found'));
    }
    
    // Add user info to socket
    socket.user = result.rows[0];
    socket.userId = result.rows[0].id;
    
    console.log(`Socket authenticated for user: ${socket.user.email} (${socket.user.id})`);
    next();
    
  } catch (error) {
    console.error('Socket authentication error:', error.message);
    next(new Error('Invalid authentication token'));
  }
};

module.exports = { authenticateSocket };