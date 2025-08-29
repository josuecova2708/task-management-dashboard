const jwt = require('jsonwebtoken');

class JWTUtils {
  // Generate access token
  static generateAccessToken(userId) {
    return jwt.sign(
      { 
        userId, 
        type: 'access',
        iat: Math.floor(Date.now() / 1000)
      },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );
  }

  // Generate refresh token
  static generateRefreshToken(userId) {
    return jwt.sign(
      { 
        userId, 
        type: 'refresh',
        iat: Math.floor(Date.now() / 1000)
      },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );
  }

  // Generate both tokens
  static generateTokenPair(userId) {
    return {
      accessToken: this.generateAccessToken(userId),
      refreshToken: this.generateRefreshToken(userId)
    };
  }

  // Verify access token
  static verifyAccessToken(token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.type !== 'access') {
        throw new Error('Invalid token type');
      }
      return decoded;
    } catch (error) {
      throw error;
    }
  }

  // Verify refresh token
  static verifyRefreshToken(token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
      if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type');
      }
      return decoded;
    } catch (error) {
      throw error;
    }
  }

  // Decode token without verification (for debugging)
  static decodeToken(token) {
    return jwt.decode(token);
  }

  // Get token expiry time
  static getTokenExpiry(token) {
    const decoded = this.decodeToken(token);
    if (!decoded || !decoded.exp) {
      return null;
    }
    return new Date(decoded.exp * 1000);
  }

  // Check if token is expired
  static isTokenExpired(token) {
    const expiry = this.getTokenExpiry(token);
    if (!expiry) return true;
    return Date.now() >= expiry.getTime();
  }

  // Extract user ID from token without verification
  static extractUserId(token) {
    const decoded = this.decodeToken(token);
    return decoded ? decoded.userId : null;
  }

  // Create a short-lived token for email verification
  static generateEmailVerificationToken(userId, email) {
    return jwt.sign(
      { 
        userId, 
        email, 
        type: 'email_verification',
        iat: Math.floor(Date.now() / 1000)
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
  }

  // Create a password reset token
  static generatePasswordResetToken(userId, email) {
    return jwt.sign(
      { 
        userId, 
        email, 
        type: 'password_reset',
        iat: Math.floor(Date.now() / 1000)
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
  }

  // Verify special tokens (email verification, password reset)
  static verifySpecialToken(token, expectedType) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.type !== expectedType) {
        throw new Error('Invalid token type');
      }
      return decoded;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = JWTUtils;