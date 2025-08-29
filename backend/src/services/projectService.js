// backend/src/services/projectService.js
const db = require('../db/database');

const projectService = {
  // Get all projects for a user (owned or member)
  async getUserProjects(userId) {
    const query = `
      SELECT DISTINCT 
        p.id, p.name, p.description, p.color, p.created_at, p.updated_at,
        u.full_name as owner_name,
        pm.role as user_role,
        COUNT(t.id) as task_count,
        COUNT(CASE WHEN pm2.user_id IS NOT NULL THEN 1 END) as member_count
      FROM projects p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $1
      LEFT JOIN project_members pm2 ON p.id = pm2.project_id
      LEFT JOIN boards b ON p.id = b.project_id
      LEFT JOIN tasks t ON b.id = t.board_id
      WHERE p.owner_id = $1 OR pm.user_id = $1
      GROUP BY p.id, p.name, p.description, p.color, p.created_at, p.updated_at, u.full_name, pm.role
      ORDER BY p.updated_at DESC
    `;
    
    const result = await db.query(query, [userId]);
    return result.rows;
  },

  // Get single project with full details
  async getProjectWithDetails(projectId, userId) {
    // First check if user has access
    const accessQuery = `
      SELECT p.*, u.full_name as owner_name, pm.role as user_role
      FROM projects p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE p.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const projectResult = await db.query(accessQuery, [projectId, userId]);
    if (projectResult.rows.length === 0) {
      return null;
    }

    const project = projectResult.rows[0];

    // Get boards with tasks
    const boardsQuery = `
      SELECT 
        b.id, b.name, b.position, b.color, b.created_at,
        json_agg(
          json_build_object(
            'id', t.id,
            'title', t.title,
            'description', t.description,
            'priority', t.priority,
            'due_date', t.due_date,
            'position', t.position,
            'created_at', t.created_at,
            'updated_at', t.updated_at,
            'assignee', json_build_object(
              'id', u.id,
              'full_name', u.full_name,
              'email', u.email,
              'avatar_url', u.avatar_url
            ),
            'creator', json_build_object(
              'id', u2.id,
              'full_name', u2.full_name,
              'email', u2.email
            )
          ) ORDER BY t.position ASC
        ) FILTER (WHERE t.id IS NOT NULL) as tasks
      FROM boards b
      LEFT JOIN tasks t ON b.id = t.board_id
      LEFT JOIN users u ON t.assignee_id = u.id
      LEFT JOIN users u2 ON t.created_by = u2.id
      WHERE b.project_id = $1
      GROUP BY b.id, b.name, b.position, b.color, b.created_at
      ORDER BY b.position ASC
    `;

    const boardsResult = await db.query(boardsQuery, [projectId]);
    project.boards = boardsResult.rows.map(board => ({
      ...board,
      tasks: board.tasks || []
    }));

    return project;
  },

  // Create new project
  async createProject({ name, description, color, ownerId }) {
    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');

      // Create project
      const projectQuery = `
        INSERT INTO projects (name, description, color, owner_id)
        VALUES ($1, $2, $3, $4)
        RETURNING *
      `;
      const projectResult = await client.query(projectQuery, [name, description, color, ownerId]);
      const project = projectResult.rows[0];

      // Create default boards
      const defaultBoards = [
        { name: 'To Do', position: 1, color: '#EF4444' },
        { name: 'In Progress', position: 2, color: '#F59E0B' },
        { name: 'Done', position: 3, color: '#10B981' }
      ];

      for (const board of defaultBoards) {
        await client.query(
          'INSERT INTO boards (project_id, name, position, color) VALUES ($1, $2, $3, $4)',
          [project.id, board.name, board.position, board.color]
        );
      }

      await client.query('COMMIT');
      return project;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Update project
  async updateProject(projectId, userId, updates) {
    // Verify ownership or admin role
    const permissionQuery = `
      SELECT p.id FROM projects p
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE p.id = $1 AND (p.owner_id = $2 OR pm.role = 'admin')
    `;
    
    const permissionResult = await db.query(permissionQuery, [projectId, userId]);
    if (permissionResult.rows.length === 0) {
      return null;
    }

    const allowedFields = ['name', 'description', 'color'];
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        updateFields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (updateFields.length === 0) {
      throw new Error('No valid fields to update');
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(projectId);

    const query = `
      UPDATE projects 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await db.query(query, values);
    return result.rows[0];
  },

  // Delete project
  async deleteProject(projectId, userId) {
    const query = `
      DELETE FROM projects 
      WHERE id = $1 AND owner_id = $2
      RETURNING id
    `;
    
    const result = await db.query(query, [projectId, userId]);
    return result.rows.length > 0;
  },

  // Add member to project
  async addMember(projectId, ownerId, email, role) {
    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');

      // Verify project ownership or admin role
      const permissionQuery = `
        SELECT p.id FROM projects p
        LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
        WHERE p.id = $1 AND (p.owner_id = $2 OR pm.role = 'admin')
      `;
      
      const permissionResult = await client.query(permissionQuery, [projectId, ownerId]);
      if (permissionResult.rows.length === 0) {
        throw new Error('Access denied');
      }

      // Find user by email
      const userQuery = 'SELECT id, full_name, email FROM users WHERE email = $1';
      const userResult = await client.query(userQuery, [email]);
      
      if (userResult.rows.length === 0) {
        throw new Error('User not found');
      }

      const user = userResult.rows[0];

      // Check if already a member
      const memberQuery = 'SELECT id FROM project_members WHERE project_id = $1 AND user_id = $2';
      const memberResult = await client.query(memberQuery, [projectId, user.id]);
      
      if (memberResult.rows.length > 0) {
        throw new Error('User is already a member');
      }

      // Add member
      const insertQuery = `
        INSERT INTO project_members (project_id, user_id, role)
        VALUES ($1, $2, $3)
        RETURNING *
      `;
      
      const insertResult = await client.query(insertQuery, [projectId, user.id, role]);
      
      await client.query('COMMIT');
      
      return {
        ...insertResult.rows[0],
        user: user
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Remove member from project
  async removeMember(projectId, ownerId, memberId) {
    const permissionQuery = `
      SELECT p.id FROM projects p
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE p.id = $1 AND (p.owner_id = $2 OR pm.role = 'admin')
    `;
    
    const permissionResult = await db.query(permissionQuery, [projectId, ownerId]);
    if (permissionResult.rows.length === 0) {
      return false;
    }

    const query = `
      DELETE FROM project_members 
      WHERE project_id = $1 AND user_id = $2 AND user_id != (
        SELECT owner_id FROM projects WHERE id = $1
      )
      RETURNING id
    `;
    
    const result = await db.query(query, [projectId, memberId]);
    return result.rows.length > 0;
  },

  // Update member role
  async updateMemberRole(projectId, ownerId, memberId, role) {
    const permissionQuery = `
      SELECT p.id FROM projects p
      WHERE p.id = $1 AND p.owner_id = $2
    `;
    
    const permissionResult = await db.query(permissionQuery, [projectId, ownerId]);
    if (permissionResult.rows.length === 0) {
      return null;
    }

    const query = `
      UPDATE project_members 
      SET role = $1
      WHERE project_id = $2 AND user_id = $3
      RETURNING *
    `;
    
    const result = await db.query(query, [role, projectId, memberId]);
    return result.rows[0];
  },

  // Get project members
  async getProjectMembers(projectId, userId) {
    // Verify access
    const accessQuery = `
      SELECT p.id FROM projects p
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE p.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const accessResult = await db.query(accessQuery, [projectId, userId]);
    if (accessResult.rows.length === 0) {
      throw new Error('Access denied');
    }

    const query = `
      SELECT 
        pm.id, pm.role, pm.joined_at,
        u.id as user_id, u.full_name, u.email, u.avatar_url,
        CASE WHEN p.owner_id = u.id THEN true ELSE false END as is_owner
      FROM project_members pm
      JOIN users u ON pm.user_id = u.id
      JOIN projects p ON pm.project_id = p.id
      WHERE pm.project_id = $1
      UNION
      SELECT 
        NULL as id, 'owner' as role, p.created_at as joined_at,
        u.id as user_id, u.full_name, u.email, u.avatar_url,
        true as is_owner
      FROM projects p
      JOIN users u ON p.owner_id = u.id
      WHERE p.id = $1
      ORDER BY is_owner DESC, joined_at ASC
    `;
    
    const result = await db.query(query, [projectId]);
    return result.rows;
  }
};

module.exports = projectService;