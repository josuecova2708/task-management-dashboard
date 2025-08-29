// backend/src/routes/projects.js
const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const boardController = require('../controllers/boardController');
const taskController = require('../controllers/taskController');
const { authenticateToken } = require('../middleware/auth');
const { validateProject, validateBoard, validateTask, validateMember } = require('../middleware/validation');

// All routes require authentication
router.use(authenticateToken);

// Project routes
router.get('/', projectController.getUserProjects);
router.post('/', validateProject, projectController.createProject);
router.get('/:projectId', projectController.getProject);
router.put('/:projectId', validateProject, projectController.updateProject);
router.delete('/:projectId', projectController.deleteProject);

// Project member routes
router.get('/:projectId/members', projectController.getMembers);
router.post('/:projectId/members', validateMember, projectController.addMember);
router.delete('/:projectId/members/:memberId', projectController.removeMember);
router.put('/:projectId/members/:memberId/role', projectController.updateMemberRole);

// Board routes (nested under projects)
router.get('/:projectId/boards', boardController.getProjectBoards);
router.post('/:projectId/boards', validateBoard, boardController.createBoard);
router.put('/:projectId/boards/:boardId', validateBoard, boardController.updateBoard);
router.delete('/:projectId/boards/:boardId', boardController.deleteBoard);

// Task routes (nested under boards)
router.get('/:projectId/boards/:boardId/tasks', taskController.getBoardTasks);
router.post('/:projectId/boards/:boardId/tasks', validateTask, taskController.createTask);
router.get('/:projectId/boards/:boardId/tasks/:taskId', taskController.getTask);
router.put('/:projectId/boards/:boardId/tasks/:taskId', validateTask, taskController.updateTask);
router.delete('/:projectId/boards/:boardId/tasks/:taskId', taskController.deleteTask);
router.put('/:projectId/boards/:boardId/tasks/:taskId/move', taskController.moveTask);

// Comment routes (nested under tasks)
router.post('/:projectId/boards/:boardId/tasks/:taskId/comments', taskController.addComment);
router.get('/:projectId/boards/:boardId/tasks/:taskId/comments', taskController.getComments);

module.exports = router;