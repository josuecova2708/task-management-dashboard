// backend/src/controllers/boardController.js
const boardService = require('../services/boardService');
const roomManager = require('../socket/roomManager');
const { io } = require('../server');

const boardController = {
  // Get all boards for a project
  async getProjectBoards(req, res, next) {
    try {
      const { projectId } = req.params;
      const userId = req.user.id;

      const boards = await boardService.getProjectBoards(projectId, userId);
      res.json({ success: true, data: boards });
    } catch (error) {
      next(error);
    }
  },

  // Create new board
  async createBoard(req, res, next) {
    try {
      const { projectId } = req.params;
      const { name, color } = req.body;
      const userId = req.user.id;

      const board = await boardService.createBoard(projectId, userId, { name, color });
      
      // Emit real-time update
      if (board) {
        roomManager.broadcastToProject(io, projectId, 'board-created', {
          board,
          createdBy: req.user
        }, userId);
      }

      res.status(201).json({ success: true, data: board });
    } catch (error) {
      next(error);
    }
  },

  // Update board
  async updateBoard(req, res, next) {
    try {
      const { boardId } = req.params;
      const userId = req.user.id;
      const updates = req.body;

      const board = await boardService.updateBoard(boardId, userId, updates);
      if (!board) {
        return res.status(404).json({ 
          success: false, 
          message: 'Board not found or access denied' 
        });
      }

      // Emit real-time update
      if (board && board.projectId) {
        roomManager.broadcastToProject(io, board.projectId, 'board-updated', {
          boardId,
          updates: board,
          updatedBy: req.user
        }, userId);
      }

      res.json({ success: true, data: board });
    } catch (error) {
      next(error);
    }
  },

  // Delete board
  async deleteBoard(req, res, next) {
    try {
      const { boardId } = req.params;
      const userId = req.user.id;

      const result = await boardService.deleteBoard(boardId, userId);
      if (!result) {
        return res.status(404).json({ 
          success: false, 
          message: 'Board not found or access denied' 
        });
      }

      // Emit real-time update
      if (result.projectId) {
        roomManager.broadcastToProject(io, result.projectId, 'board-deleted', {
          boardId,
          deletedBy: req.user
        }, userId);
      }

      res.json({ success: true, message: 'Board deleted successfully' });
    } catch (error) {
      next(error);
    }
  },

  // Reorder boards
  async reorderBoards(req, res, next) {
    try {
      const { projectId } = req.params;
      const { boardOrders } = req.body; // Array of { id, position }
      const userId = req.user.id;

      const boards = await boardService.reorderBoards(projectId, userId, boardOrders);
      res.json({ success: true, data: boards });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = boardController;