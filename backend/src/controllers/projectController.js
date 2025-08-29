// backend/src/controllers/projectController.js
const projectService = require('../services/projectService');
const roomManager = require('../socket/roomManager');
const { io } = require('../server');

const projectController = {
  // Get all user's projects
  async getUserProjects(req, res, next) {
    try {
      const userId = req.user.id;
      const projects = await projectService.getUserProjects(userId);
      res.json({ success: true, data: projects });
    } catch (error) {
      next(error);
    }
  },

  // Get single project with boards and tasks
  async getProject(req, res, next) {
    try {
      const { projectId } = req.params;
      const userId = req.user.id;
      
      const project = await projectService.getProjectWithDetails(projectId, userId);
      if (!project) {
        return res.status(404).json({ 
          success: false, 
          message: 'Project not found or access denied' 
        });
      }

      res.json({ success: true, data: project });
    } catch (error) {
      next(error);
    }
  },

  // Create new project
  async createProject(req, res, next) {
    try {
      const { name, description, color } = req.body;
      const ownerId = req.user.id;

      const project = await projectService.createProject({
        name,
        description,
        color,
        ownerId
      });

      res.status(201).json({ success: true, data: project });
    } catch (error) {
      next(error);
    }
  },

  // Update project
  async updateProject(req, res, next) {
    try {
      const { projectId } = req.params;
      const userId = req.user.id;
      const updates = req.body;

      const project = await projectService.updateProject(projectId, userId, updates);
      if (!project) {
        return res.status(404).json({ 
          success: false, 
          message: 'Project not found or access denied' 
        });
      }

      res.json({ success: true, data: project });
    } catch (error) {
      next(error);
    }
  },

  // Delete project
  async deleteProject(req, res, next) {
    try {
      const { projectId } = req.params;
      const userId = req.user.id;

      const deleted = await projectService.deleteProject(projectId, userId);
      if (!deleted) {
        return res.status(404).json({ 
          success: false, 
          message: 'Project not found or access denied' 
        });
      }

      res.json({ success: true, message: 'Project deleted successfully' });
    } catch (error) {
      next(error);
    }
  },

  // Add member to project
  async addMember(req, res, next) {
    try {
      const { projectId } = req.params;
      const { email, role = 'member' } = req.body;
      const userId = req.user.id;

      const member = await projectService.addMember(projectId, userId, email, role);
      
      // Emit real-time update
      if (member) {
        roomManager.broadcastToProject(io, projectId, 'member-added', {
          member,
          addedBy: req.user
        }, userId);
      }

      res.json({ success: true, data: member });
    } catch (error) {
      next(error);
    }
  },

  // Remove member from project
  async removeMember(req, res, next) {
    try {
      const { projectId, memberId } = req.params;
      const userId = req.user.id;

      const removed = await projectService.removeMember(projectId, userId, memberId);
      if (!removed) {
        return res.status(404).json({ 
          success: false, 
          message: 'Member not found or access denied' 
        });
      }

      // Emit real-time update
      roomManager.broadcastToProject(io, projectId, 'member-removed', {
        memberId,
        removedBy: req.user
      }, userId);

      res.json({ success: true, message: 'Member removed successfully' });
    } catch (error) {
      next(error);
    }
  },

  // Update member role
  async updateMemberRole(req, res, next) {
    try {
      const { projectId, memberId } = req.params;
      const { role } = req.body;
      const userId = req.user.id;

      const member = await projectService.updateMemberRole(projectId, userId, memberId, role);
      if (!member) {
        return res.status(404).json({ 
          success: false, 
          message: 'Member not found or access denied' 
        });
      }

      res.json({ success: true, data: member });
    } catch (error) {
      next(error);
    }
  },

  // Get project members
  async getMembers(req, res, next) {
    try {
      const { projectId } = req.params;
      const userId = req.user.id;

      const members = await projectService.getProjectMembers(projectId, userId);
      res.json({ success: true, data: members });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = projectController;