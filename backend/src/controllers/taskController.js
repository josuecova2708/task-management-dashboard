// backend/src/controllers/taskController.js
const taskService = require('../services/taskService');
const roomManager = require('../socket/roomManager');
const { io } = require('../server');

const taskController = {
  // Get all tasks for a board
  async getBoardTasks(req, res, next) {
    try {
      const { boardId } = req.params;
      const userId = req.user.id;

      const tasks = await taskService.getBoardTasks(boardId, userId);
      res.json({ success: true, data: tasks });
    } catch (error) {
      next(error);
    }
  },

  // Get single task
  async getTask(req, res, next) {
    try {
      const { taskId } = req.params;
      const userId = req.user.id;

      const task = await taskService.getTaskWithDetails(taskId, userId);
      if (!task) {
        return res.status(404).json({ 
          success: false, 
          message: 'Task not found or access denied' 
        });
      }

      res.json({ success: true, data: task });
    } catch (error) {
      next(error);
    }
  },

  // Create new task
  async createTask(req, res, next) {
    try {
      const { boardId } = req.params;
      const { title, description, assigneeId, priority, dueDate } = req.body;
      const userId = req.user.id;

      console.log('Creating task with data:', {
        boardId,
        title,
        description,
        assigneeId,
        priority,
        dueDate,
        userId
      });

      const task = await taskService.createTask(boardId, userId, {
        title,
        description,
        assigneeId,
        priority,
        dueDate
      });

      // Emit real-time update
      if (task && task.board && task.board.project_id) {
        roomManager.broadcastToProject(io, task.board.project_id, 'task-created', {
          task,
          createdBy: req.user
        }, userId);
      }

      res.status(201).json({ success: true, data: task });
    } catch (error) {
      next(error);
    }
  },

  // Update task
  async updateTask(req, res, next) {
    try {
      const { taskId } = req.params;
      const userId = req.user.id;
      const updates = req.body;

      const task = await taskService.updateTask(taskId, userId, updates);
      if (!task) {
        return res.status(404).json({ 
          success: false, 
          message: 'Task not found or access denied' 
        });
      }

      // Emit real-time update
      if (task && task.board && task.board.project_id) {
        roomManager.broadcastToProject(io, task.board.project_id, 'task-updated', {
          taskId,
          updates: task,
          updatedBy: req.user
        }, userId);
      }

      res.json({ success: true, data: task });
    } catch (error) {
      next(error);
    }
  },

  // Delete task
  async deleteTask(req, res, next) {
    try {
      const { taskId } = req.params;
      const userId = req.user.id;

      const result = await taskService.deleteTask(taskId, userId);
      if (!result) {
        return res.status(404).json({ 
          success: false, 
          message: 'Task not found or access denied' 
        });
      }

      // Emit real-time update
      if (result.projectId) {
        roomManager.broadcastToProject(io, result.projectId, 'task-deleted', {
          taskId,
          deletedBy: req.user
        }, userId);
      }

      res.json({ success: true, message: 'Task deleted successfully' });
    } catch (error) {
      next(error);
    }
  },

  // Move task between boards or reorder within board
  async moveTask(req, res, next) {
    try {
      const { taskId } = req.params;
      const { sourceBoardId, destBoardId, newPosition } = req.body;
      const userId = req.user.id;



      const task = await taskService.moveTask(
        taskId, 
        userId, 
        sourceBoardId, 
        destBoardId, 
        newPosition
      );

      if (!task) {
        return res.status(404).json({ 
          success: false, 
          message: 'Task not found or access denied' 
        });
      }

      // Emit real-time update
      if (task && task.board && task.board.project_id) {
        roomManager.broadcastToProject(io, task.board.project_id, 'task-moved', {
          taskId,
          sourceBoardId,
          destBoardId,
          newPosition,
          task,
          movedBy: req.user
        }, userId);
      }

      res.json({ success: true, data: task });
    } catch (error) {
      next(error);
    }
  },

  // Bulk reorder tasks within a board
  async reorderTasks(req, res, next) {
    try {
      const { boardId } = req.params;
      const { taskOrders } = req.body; // Array of { id, position }
      const userId = req.user.id;

      const tasks = await taskService.reorderTasks(boardId, userId, taskOrders);
      res.json({ success: true, data: tasks });
    } catch (error) {
      next(error);
    }
  },

  // Add comment to task
  async addComment(req, res, next) {
    try {
      const { taskId } = req.params;
      const { content } = req.body;
      const userId = req.user.id;

      const comment = await taskService.addComment(taskId, userId, content);
      
      // Emit real-time update
      if (comment && comment.projectId) {
        roomManager.broadcastToProject(io, comment.projectId, 'comment-added', {
          taskId,
          comment,
          addedBy: req.user
        }, userId);
      }

      res.status(201).json({ success: true, data: comment });
    } catch (error) {
      next(error);
    }
  },

  // Get task comments
  async getComments(req, res, next) {
    try {
      const { taskId } = req.params;
      const userId = req.user.id;

      const comments = await taskService.getTaskComments(taskId, userId);
      res.json({ success: true, data: comments });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = taskController;