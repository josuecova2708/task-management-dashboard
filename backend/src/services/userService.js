const { pool } = require('../db/database');
const bcrypt = require('bcryptjs');

class UserService {
  // Find user by email
  static async findByEmail(email) {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    return result.rows[0] || null;
  }

  // Find user by ID
  static async findById(userId) {
    const result = await pool.query(
      'SELECT id, email, full_name, avatar_url, created_at, updated_at FROM users WHERE id = $1',
      [userId]
    );
    return result.rows[0] || null;
  }

  // Create new user
  static async create(userData) {
    const { email, password, fullName, avatarUrl = null } = userData;
    
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, full_name, avatar_url) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, email, full_name, avatar_url, created_at, updated_at`,
      [email.toLowerCase(), passwordHash, fullName, avatarUrl]
    );
    
    return result.rows[0];
  }

  // Update user profile
  static async updateProfile(userId, updates) {
    const allowedFields = ['full_name', 'avatar_url'];
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    // Build dynamic update query
    Object.keys(updates).forEach(key => {
      if (allowedFields.includes(key) && updates[key] !== undefined) {
        updateFields.push(`${key} = $${paramCount}`);
        values.push(updates[key]);
        paramCount++;
      }
    });

    if (updateFields.length === 0) {
      throw new Error('No valid fields to update');
    }

    // Add updated_at timestamp
    updateFields.push(`updated_at = NOW()`);
    values.push(userId);

    const query = `
      UPDATE users 
      SET ${updateFields.join(', ')} 
      WHERE id = $${paramCount} 
      RETURNING id, email, full_name, avatar_url, created_at, updated_at
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Change password
  static async changePassword(userId, currentPassword, newPassword) {
    // Get current password hash
    const userResult = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    const user = userResult.rows[0];

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isValidPassword) {
      throw new Error('Current password is incorrect');
    }

    // Hash new password
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [newPasswordHash, userId]
    );

    return true;
  }

  // Verify password
  static async verifyPassword(userId, password) {
    const result = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return false;
    }

    return await bcrypt.compare(password, result.rows[0].password_hash);
  }

  // Get user statistics
  static async getStats(userId) {
    const result = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM projects WHERE owner_id = $1) as owned_projects,
        (SELECT COUNT(*) FROM project_members WHERE user_id = $1) as member_projects,
        (SELECT COUNT(*) FROM tasks WHERE assignee_id = $1) as assigned_tasks,
        (SELECT COUNT(*) FROM tasks WHERE created_by = $1) as created_tasks,
        (SELECT COUNT(*) FROM comments WHERE user_id = $1) as comments_count
    `, [userId]);

    return result.rows[0];
  }

  // Search users by email or name (for invitations)
  static async search(query, limit = 10) {
    const searchTerm = `%${query.toLowerCase()}%`;
    
    const result = await pool.query(`
      SELECT id, email, full_name, avatar_url 
      FROM users 
      WHERE LOWER(email) LIKE $1 OR LOWER(full_name) LIKE $1
      ORDER BY full_name
      LIMIT $2
    `, [searchTerm, limit]);

    return result.rows;
  }

  // Check if user exists
  static async exists(userId) {
    const result = await pool.query(
      'SELECT 1 FROM users WHERE id = $1',
      [userId]
    );
    return result.rows.length > 0;
  }

  // Soft delete user (mark as deleted instead of removing)
  static async softDelete(userId) {
    await pool.query(
      'UPDATE users SET email = CONCAT(email, \'_deleted_\', EXTRACT(EPOCH FROM NOW())), updated_at = NOW() WHERE id = $1',
      [userId]
    );
    return true;
  }
}

module.exports = UserService;