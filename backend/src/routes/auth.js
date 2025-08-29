const express = require('express');
const router = express.Router();

// Import controllers and middleware
const {
  register,
  login,
  refresh,
  getMe,
  logout
} = require('../controllers/authController');

const { authenticateToken } = require('../middleware/auth');
const {
  validateRegister,
  validateLogin,
  validateRefreshToken,
  authRateLimit
} = require('../middleware/validation');
const { catchAsync } = require('../middleware/errorHandler');

// Auth routes
router.post('/register', 
  authRateLimit, 
  validateRegister, 
  catchAsync(register)
);

router.post('/login', 
  authRateLimit, 
  validateLogin, 
  catchAsync(login)
);

router.post('/refresh', 
  validateRefreshToken, 
  catchAsync(refresh)
);

router.get('/me', 
  authenticateToken, 
  catchAsync(getMe)
);

router.post('/logout', 
  authenticateToken, 
  catchAsync(logout)
);

module.exports = router;