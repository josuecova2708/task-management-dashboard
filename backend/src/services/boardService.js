// backend/src/services/boardService.js
const db = require('../db/database');

const boardService = {
  // Get all boards for a project
  async getProjectBoards(projectId, userId) {
    // Verify user has access to project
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
        b.id, b.name, b.position, b.color, b.created_at,
        COUNT(t.id) as task_count
      FROM boards b
      LEFT JOIN tasks t ON b.id = t.board_id
      WHERE b.project_id = $1
      GROUP BY b.id, b.name, b.position, b.color, b.created_at
      ORDER BY b.position ASC
    `;
    
    const result = await db.query(query, [projectId]);
    return result.rows;
  },

  // Create new board
  async createBoard(projectId, userId, { name, color = '#E5E7EB' }) {
    // Verify user has access to project
    const accessQuery = `
      SELECT p.id FROM projects p
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE p.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const accessResult = await db.query(accessQuery, [projectId, userId]);
    if (accessResult.rows.length === 0) {
      throw new Error('Access denied');
    }

    // Get next position
    const positionQuery = `
      SELECT COALESCE(MAX(position), 0) + 1 as next_position
      FROM boards
      WHERE project_id = $1
    `;
    
    const positionResult = await db.query(positionQuery, [projectId]);
    const nextPosition = positionResult.rows[0].next_position;

    // Create board
    const insertQuery = `
      INSERT INTO boards (project_id, name, position, color)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    
    const result = await db.query(insertQuery, [projectId, name, nextPosition, color]);
    return result.rows[0];
  },

  // Update board
  async updateBoard(boardId, userId, updates) {
    // Verify user has access
    const accessQuery = `
      SELECT b.id FROM boards b
      JOIN projects p ON b.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE b.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
    `;
    
    const accessResult = await db.query(accessQuery, [boardId, userId]);
    if (accessResult.rows.length === 0) {
      return null;
    }

    const allowedFields = ['name', 'color'];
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

    values.push(boardId);

    const query = `
      UPDATE boards 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await db.query(query, values);
    return result.rows[0];
  },

  // Delete board
  async deleteBoard(boardId, userId) {
    // Verify user has access and board is not the last one
    const accessQuery = `
      SELECT 
        b.id, b.project_id,
        COUNT(*) OVER (PARTITION BY b.project_id) as board_count
      FROM boards b
      JOIN projects p ON b.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE b.id = $1 AND (p.owner_id = $2 OR pm.role = 'admin')
    `;
    
    const accessResult = await db.query(accessQuery, [boardId, userId]);
    if (accessResult.rows.length === 0) {
      return false;
    }

    const board = accessResult.rows[0];
    if (board.board_count <= 1) {
      throw new Error('Cannot delete the last board in a project');
    }

    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');

      // Move all tasks to the first remaining board
      const firstBoardQuery = `
        SELECT id FROM boards 
        WHERE project_id = $1 AND id != $2 
        ORDER BY position ASC 
        LIMIT 1
      `;
      
      const firstBoardResult = await client.query(firstBoardQuery, [board.project_id, boardId]);
      
      if (firstBoardResult.rows.length > 0) {
        const targetBoardId = firstBoardResult.rows[0].id;
        
        // Get next position in target board
        const maxPosQuery = `
          SELECT COALESCE(MAX(position), 0) + 1 as next_position
          FROM tasks WHERE board_id = $1
        `;
        
        const maxPosResult = await client.query(maxPosQuery, [targetBoardId]);
        const startPosition = maxPosResult.rows[0].next_position;

        // Move tasks
        await client.query(`
          UPDATE tasks 
          SET board_id = $1, position = position + $2
          WHERE board_id = $3
        `, [targetBoardId, startPosition, boardId]);
      }

      // Delete the board
      const deleteResult = await client.query(
        'DELETE FROM boards WHERE id = $1 RETURNING id',
        [boardId]
      );

      await client.query('COMMIT');
      return deleteResult.rows.length > 0;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Reorder boards
  async reorderBoards(projectId, userId, boardOrders) {
    // Verify user has access
    const accessQuery = `
      SELECT p.id FROM projects p
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = $2
      WHERE p.id = $1 AND (p.owner_id = $2 OR pm.role IN ('admin', 'member'))
    `;
    
    const accessResult = await db.query(accessQuery, [projectId, userId]);
    if (accessResult.rows.length === 0) {
      throw new Error('Access denied');
    }

    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');

      // Update positions
      for (const { id, position } of boardOrders) {
        await client.query(
          'UPDATE boards SET position = $1 WHERE id = $2 AND project_id = $3',
          [position, id, projectId]
        );
      }

      // Get updated boards
      const query = `
        SELECT id, name, position, color, created_at
        FROM boards
        WHERE project_id = $1
        ORDER BY position ASC
      `;
      
      const result = await client.query(query, [projectId]);
      
      await client.query('COMMIT');
      return result.rows;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
};

module.exports = boardService;