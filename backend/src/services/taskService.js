// backend/src/services/taskService.js
const db = require('../db/database');

const taskService = {
  // Get all tasks for a board
  async getBoardTasks(boardId, userId) {
    // Verify user has access to the project
    const accessQuery = `
      SELECT b.id FROM boards b
      JOIN projects p ON b.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE b.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const accessResult = await db.query(accessQuery, [boardId, userId]);
    if (accessResult.rows.length === 0) {
      throw new Error('Access denied');
    }

    const query = `
      SELECT 
        t.id, t.title, t.description, t.priority, t.due_date, 
        t.position, t.created_at, t.updated_at,
        json_build_object(
          'id', assignee.id,
          'full_name', assignee.full_name,
          'email', assignee.email,
          'avatar_url', assignee.avatar_url
        ) as assignee,
        json_build_object(
          'id', creator.id,
          'full_name', creator.full_name,
          'email', creator.email
        ) as creator,
        COUNT(c.id) as comment_count
      FROM tasks t
      LEFT JOIN users assignee ON t.assignee_id = assignee.id
      LEFT JOIN users creator ON t.created_by = creator.id
      LEFT JOIN comments c ON t.id = c.task_id
      WHERE t.board_id = $1
      GROUP BY t.id, assignee.id, assignee.full_name, assignee.email, assignee.avatar_url,
               creator.id, creator.full_name, creator.email
      ORDER BY t.position ASC
    `;
    
    const result = await db.query(query, [boardId]);
    return result.rows;
  },

  // Get single task with details
  async getTaskWithDetails(taskId, userId) {
    const query = `
      SELECT 
        t.id, t.title, t.description, t.priority, t.due_date, 
        t.position, t.created_at, t.updated_at, t.board_id,
        json_build_object(
          'id', assignee.id,
          'full_name', assignee.full_name,
          'email', assignee.email,
          'avatar_url', assignee.avatar_url
        ) as assignee,
        json_build_object(
          'id', creator.id,
          'full_name', creator.full_name,
          'email', creator.email
        ) as creator,
        json_build_object(
          'id', b.id,
          'name', b.name,
          'project_id', b.project_id
        ) as board
      FROM tasks t
      LEFT JOIN users assignee ON t.assignee_id = assignee.id
      LEFT JOIN users creator ON t.created_by = creator.id
      JOIN boards b ON t.board_id = b.id
      JOIN projects p ON b.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE t.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const result = await db.query(query, [taskId, userId]);
    return result.rows[0] || null;
  },

  // Create new task
  async createTask(boardId, userId, { title, description, assigneeId, priority = 'medium', dueDate }) {
    // Verify user has access to the project
    const accessQuery = `
      SELECT b.id, p.id as project_id FROM boards b
      JOIN projects p ON b.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE b.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const accessResult = await db.query(accessQuery, [boardId, userId]);
    if (accessResult.rows.length === 0) {
      throw new Error('Access denied');
    }

    // Verify assignee is a project member (if provided)
    if (assigneeId) {
      const assigneeQuery = `
        SELECT u.id FROM users u
        JOIN projects p ON p.id = $2
        LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = u.id
        WHERE u.id = $1 AND (p.owner_id = u.id OR pm.user_id = u.id)
      `;
      
      const assigneeResult = await db.query(assigneeQuery, [assigneeId, accessResult.rows[0].project_id]);
      if (assigneeResult.rows.length === 0) {
        throw new Error('Assignee is not a project member');
      }
    }

    // Get next position
    const positionQuery = `
      SELECT COALESCE(MAX(position), 0) + 1 as next_position
      FROM tasks
      WHERE board_id = $1
    `;
    
    const positionResult = await db.query(positionQuery, [boardId]);
    const nextPosition = positionResult.rows[0].next_position;

    // Create task
    const insertQuery = `
      INSERT INTO tasks (board_id, title, description, assignee_id, priority, due_date, position, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const result = await db.query(insertQuery, [
      boardId, title, description, assigneeId, priority, dueDate, nextPosition, userId
    ]);

    // Get task with related data
    return await this.getTaskWithDetails(result.rows[0].id, userId);
  },

  // Update task
  async updateTask(taskId, userId, updates) {
    // Verify user has access
    const accessQuery = `
      SELECT t.id, b.project_id FROM tasks t
      JOIN boards b ON t.board_id = b.id
      JOIN projects p ON b.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE t.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const accessResult = await db.query(accessQuery, [taskId, userId]);
    if (accessResult.rows.length === 0) {
      return null;
    }

    // Verify assignee is a project member (if being updated)
    if (updates.assigneeId) {
      const assigneeQuery = `
        SELECT u.id FROM users u
        JOIN projects p ON p.id = $2
        LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = u.id
        WHERE u.id = $1 AND (p.owner_id = u.id OR pm.user_id = u.id)
      `;
      
      const assigneeResult = await db.query(assigneeQuery, [updates.assigneeId, accessResult.rows[0].project_id]);
      if (assigneeResult.rows.length === 0) {
        throw new Error('Assignee is not a project member');
      }
    }

    const allowedFields = ['title', 'description', 'assigneeId', 'priority', 'dueDate'];
    const fieldMap = {
      assigneeId: 'assignee_id',
      dueDate: 'due_date'
    };

    const updateFields = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        const dbField = fieldMap[key] || key;
        updateFields.push(`${dbField} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (updateFields.length === 0) {
      throw new Error('No valid fields to update');
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(taskId);

    const query = `
      UPDATE tasks 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    await db.query(query, values);
    
    // Return updated task with relations
    return await this.getTaskWithDetails(taskId, userId);
  },

  // Delete task
  async deleteTask(taskId, userId) {
    const accessQuery = `
      SELECT t.id FROM tasks t
      JOIN boards b ON t.board_id = b.id
      JOIN projects p ON b.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE t.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const accessResult = await db.query(accessQuery, [taskId, userId]);
    if (accessResult.rows.length === 0) {
      return false;
    }

    const query = 'DELETE FROM tasks WHERE id = $1 RETURNING id';
    const result = await db.query(query, [taskId]);
    return result.rows.length > 0;
  },

  // Move task between boards or reorder within board
  async moveTask(taskId, userId, sourceBoardId, destBoardId, newPosition) {


    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');

      // Verify user has access to both boards
      const accessQuery = `
        SELECT DISTINCT p.id FROM boards b
        JOIN projects p ON b.project_id = p.id
        LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $1
        WHERE b.id IN ($2, $3) AND (p.owner_id = $1 OR pm.user_id = $1)
      `;
      
      const accessResult = await client.query(accessQuery, [userId, sourceBoardId, destBoardId]);
      if (accessResult.rows.length === 0) {
        throw new Error('Access denied');
      }

      // Ensure newPosition is a valid number
      const validPosition = newPosition && !isNaN(newPosition) ? parseFloat(newPosition) : 1;
      


      // Update task position and board
      const updateQuery = `
        UPDATE tasks 
        SET board_id = $1, position = $2, updated_at = NOW()
        WHERE id = $3
        RETURNING *
      `;
      
      const result = await client.query(updateQuery, [destBoardId, validPosition, taskId]);
      
      if (result.rows.length === 0) {
        throw new Error('Task not found');
      }

      await client.query('COMMIT');
      
      // Return updated task with relations
      return await this.getTaskWithDetails(taskId, userId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Bulk reorder tasks within a board
  async reorderTasks(boardId, userId, taskOrders) {
    // Verify user has access
    const accessQuery = `
      SELECT b.id FROM boards b
      JOIN projects p ON b.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE b.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const accessResult = await db.query(accessQuery, [boardId, userId]);
    if (accessResult.rows.length === 0) {
      throw new Error('Access denied');
    }

    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');

      // Update positions
      for (const { id, position } of taskOrders) {
        await client.query(
          'UPDATE tasks SET position = $1, updated_at = NOW() WHERE id = $2 AND board_id = $3',
          [position, id, boardId]
        );
      }

      // Get updated tasks
      const result = await client.query(`
        SELECT 
          t.id, t.title, t.description, t.priority, t.due_date, 
          t.position, t.created_at, t.updated_at,
          json_build_object(
            'id', assignee.id,
            'full_name', assignee.full_name,
            'email', assignee.email,
            'avatar_url', assignee.avatar_url
          ) as assignee,
          json_build_object(
            'id', creator.id,
            'full_name', creator.full_name,
            'email', creator.email
          ) as creator
        FROM tasks t
        LEFT JOIN users assignee ON t.assignee_id = assignee.id
        LEFT JOIN users creator ON t.created_by = creator.id
        WHERE t.board_id = $1
        ORDER BY t.position ASC
      `, [boardId]);
      
      await client.query('COMMIT');
      return result.rows;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Add comment to task
  async addComment(taskId, userId, content) {
    // Verify user has access to task
    const accessQuery = `
      SELECT t.id FROM tasks t
      JOIN boards b ON t.board_id = b.id
      JOIN projects p ON b.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE t.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const accessResult = await db.query(accessQuery, [taskId, userId]);
    if (accessResult.rows.length === 0) {
      throw new Error('Access denied');
    }

    const insertQuery = `
      INSERT INTO comments (task_id, user_id, content)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    
    const result = await db.query(insertQuery, [taskId, userId, content]);
    
    // Get comment with user details
    const commentQuery = `
      SELECT 
        c.id, c.content, c.created_at,
        json_build_object(
          'id', u.id,
          'full_name', u.full_name,
          'email', u.email,
          'avatar_url', u.avatar_url
        ) as user
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = $1
    `;
    
    const commentResult = await db.query(commentQuery, [result.rows[0].id]);
    return commentResult.rows[0];
  },

  // Get task comments
  async getTaskComments(taskId, userId) {
    // Verify user has access to task
    const accessQuery = `
      SELECT t.id FROM tasks t
      JOIN boards b ON t.board_id = b.id
      JOIN projects p ON b.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE t.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const accessResult = await db.query(accessQuery, [taskId, userId]);
    if (accessResult.rows.length === 0) {
      throw new Error('Access denied');
    }

    const query = `
      SELECT 
        c.id, c.content, c.created_at,
        json_build_object(
          'id', u.id,
          'full_name', u.full_name,
          'email', u.email,
          'avatar_url', u.avatar_url
        ) as user
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.task_id = $1
      ORDER BY c.created_at ASC
    `;
    
    const result = await db.query(query, [taskId]);
    return result.rows;
  }
};

module.exports = taskService;