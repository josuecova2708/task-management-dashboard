const db = require('../db/database');

class RoomManager {
  constructor() {
    this.userRooms = new Map(); // userId -> Set of roomIds
    this.roomUsers = new Map(); // roomId -> Set of userIds
  }

  // Check if user has access to a project
  async verifyProjectAccess(userId, projectId) {
    try {
      const result = await db.query(`
        SELECT p.id 
        FROM projects p 
        LEFT JOIN project_members pm ON p.id = pm.project_id 
        WHERE p.id = $1 AND (p.owner_id = $2 OR pm.user_id = $2)
      `, [projectId, userId]);
      
      return result.rows.length > 0;
    } catch (error) {
      console.error('Error verifying project access:', error);
      return false;
    }
  }

  // Join user to project room
  async joinProjectRoom(socket, projectId) {
    try {
      const userId = socket.userId;
      const roomId = `project:${projectId}`;
      
      // Verify user has access to this project
      const hasAccess = await this.verifyProjectAccess(userId, projectId);
      if (!hasAccess) {
        socket.emit('error', { message: 'Access denied to this project' });
        return false;
      }

      // Join socket room
      socket.join(roomId);
      
      // Track user in room
      if (!this.userRooms.has(userId)) {
        this.userRooms.set(userId, new Set());
      }
      this.userRooms.get(userId).add(roomId);
      
      if (!this.roomUsers.has(roomId)) {
        this.roomUsers.set(roomId, new Set());
      }
      this.roomUsers.get(roomId).add(userId);
      
      console.log(`User ${userId} joined project room ${roomId}`);
      
      // Notify other users in the room
      socket.to(roomId).emit('user-joined', {
        user: {
          id: socket.user.id,
          email: socket.user.email,
          fullName: socket.user.full_name,
          avatarUrl: socket.user.avatar_url
        },
        projectId
      });
      
      // Send current room users to the joining user
      const roomUserIds = Array.from(this.roomUsers.get(roomId) || []);
      socket.emit('room-users', {
        projectId,
        userIds: roomUserIds.filter(id => id !== userId) // Exclude self
      });
      
      return true;
    } catch (error) {
      console.error('Error joining project room:', error);
      socket.emit('error', { message: 'Failed to join project room' });
      return false;
    }
  }

  // Leave project room
  leaveProjectRoom(socket, projectId) {
    const userId = socket.userId;
    const roomId = `project:${projectId}`;
    
    socket.leave(roomId);
    
    // Remove from tracking
    if (this.userRooms.has(userId)) {
      this.userRooms.get(userId).delete(roomId);
      if (this.userRooms.get(userId).size === 0) {
        this.userRooms.delete(userId);
      }
    }
    
    if (this.roomUsers.has(roomId)) {
      this.roomUsers.get(roomId).delete(userId);
      if (this.roomUsers.get(roomId).size === 0) {
        this.roomUsers.delete(roomId);
      }
    }
    
    console.log(`User ${userId} left project room ${roomId}`);
    
    // Notify other users in the room
    socket.to(roomId).emit('user-left', {
      userId,
      projectId
    });
  }

  // Leave all rooms for a user (on disconnect)
  leaveAllRooms(socket) {
    const userId = socket.userId;
    if (!this.userRooms.has(userId)) return;
    
    const userRoomsList = Array.from(this.userRooms.get(userId));
    
    userRoomsList.forEach(roomId => {
      const projectId = roomId.replace('project:', '');
      this.leaveProjectRoom(socket, projectId);
    });
  }

  // Get users in a project room
  getRoomUsers(projectId) {
    const roomId = `project:${projectId}`;
    return Array.from(this.roomUsers.get(roomId) || []);
  }

  // Get rooms a user is in
  getUserRooms(userId) {
    return Array.from(this.userRooms.get(userId) || []);
  }

  // Broadcast to project room
  broadcastToProject(io, projectId, event, data, excludeUserId = null) {
    const roomId = `project:${projectId}`;
    const broadcast = excludeUserId 
      ? io.to(roomId).except(`user:${excludeUserId}`)
      : io.to(roomId);
    
    broadcast.emit(event, { ...data, projectId });
  }
}

// Single instance to share across the application
const roomManager = new RoomManager();

module.exports = roomManager;