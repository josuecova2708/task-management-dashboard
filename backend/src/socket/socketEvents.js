const roomManager = require('./roomManager');

const handleSocketEvents = (io, socket) => {
  console.log(`User connected: ${socket.user.email} (${socket.id})`);
  
  // Join project room
  socket.on('join-project', async ({ projectId }) => {
    console.log(`User ${socket.userId} requesting to join project ${projectId}`);
    await roomManager.joinProjectRoom(socket, projectId);
  });

  // Leave project room
  socket.on('leave-project', ({ projectId }) => {
    console.log(`User ${socket.userId} leaving project ${projectId}`);
    roomManager.leaveProjectRoom(socket, projectId);
  });

  // Task update events
  socket.on('task-updated', (data) => {
    const { taskId, projectId, updates } = data;
    console.log(`Task ${taskId} updated by user ${socket.userId}`);
    
    // Broadcast to all users in the project except sender
    roomManager.broadcastToProject(io, projectId, 'task-updated', {
      taskId,
      updates,
      updatedBy: socket.user
    }, socket.userId);
  });

  // Task moved between boards
  socket.on('task-moved', (data) => {
    const { taskId, projectId, sourceBoardId, destBoardId, newPosition } = data;
    console.log(`Task ${taskId} moved from board ${sourceBoardId} to ${destBoardId}`);
    
    roomManager.broadcastToProject(io, projectId, 'task-moved', {
      taskId,
      sourceBoardId,
      destBoardId,
      newPosition,
      movedBy: socket.user
    }, socket.userId);
  });

  // Task created
  socket.on('task-created', (data) => {
    const { task, projectId } = data;
    console.log(`New task created by user ${socket.userId}`);
    
    roomManager.broadcastToProject(io, projectId, 'task-created', {
      task,
      createdBy: socket.user
    }, socket.userId);
  });

  // Task deleted
  socket.on('task-deleted', (data) => {
    const { taskId, projectId } = data;
    console.log(`Task ${taskId} deleted by user ${socket.userId}`);
    
    roomManager.broadcastToProject(io, projectId, 'task-deleted', {
      taskId,
      deletedBy: socket.user
    }, socket.userId);
  });

  // Board updated
  socket.on('board-updated', (data) => {
    const { boardId, projectId, updates } = data;
    console.log(`Board ${boardId} updated by user ${socket.userId}`);
    
    roomManager.broadcastToProject(io, projectId, 'board-updated', {
      boardId,
      updates,
      updatedBy: socket.user
    }, socket.userId);
  });

  // User typing indicator
  socket.on('user-typing', (data) => {
    const { taskId, projectId, isTyping } = data;
    
    roomManager.broadcastToProject(io, projectId, 'user-typing', {
      taskId,
      userId: socket.userId,
      user: socket.user,
      isTyping
    }, socket.userId);
  });

  // Comment added
  socket.on('comment-added', (data) => {
    const { taskId, projectId, comment } = data;
    console.log(`Comment added to task ${taskId} by user ${socket.userId}`);
    
    roomManager.broadcastToProject(io, projectId, 'comment-added', {
      taskId,
      comment,
      addedBy: socket.user
    }, socket.userId);
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.user?.email} (${socket.id})`);
    roomManager.leaveAllRooms(socket);
  });

  // Handle errors
  socket.on('error', (error) => {
    console.error('Socket error:', error);
    socket.emit('error', { message: 'An error occurred' });
  });
};

module.exports = { handleSocketEvents };