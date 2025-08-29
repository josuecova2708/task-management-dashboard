import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket = null;

export const initSocket = (token) => {
  if (socket && socket.connected) {
    socket.disconnect();
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    withCredentials: true,
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// Project room management
export const joinProject = (projectId) => {
  if (socket && socket.connected) {
    console.log('Joining project room:', projectId);
    socket.emit('join-project', { projectId });
  }
};

export const leaveProject = (projectId) => {
  if (socket && socket.connected) {
    console.log('Leaving project room:', projectId);
    socket.emit('leave-project', { projectId });
  }
};

// Real-time event listeners
export const onTaskUpdated = (callback) => {
  if (socket) {
    socket.on('task-updated', callback);
  }
};

export const onTaskCreated = (callback) => {
  if (socket) {
    socket.on('task-created', callback);
  }
};

export const onTaskDeleted = (callback) => {
  if (socket) {
    socket.on('task-deleted', callback);
  }
};

export const onTaskMoved = (callback) => {
  if (socket) {
    socket.on('task-moved', callback);
  }
};

export const onBoardUpdated = (callback) => {
  if (socket) {
    socket.on('board-updated', callback);
  }
};

export const onBoardCreated = (callback) => {
  if (socket) {
    socket.on('board-created', callback);
  }
};

export const onBoardDeleted = (callback) => {
  if (socket) {
    socket.on('board-deleted', callback);
  }
};

export const onCommentAdded = (callback) => {
  if (socket) {
    socket.on('comment-added', callback);
  }
};

export const onUserJoined = (callback) => {
  if (socket) {
    socket.on('user-joined', callback);
  }
};

export const onUserLeft = (callback) => {
  if (socket) {
    socket.on('user-left', callback);
  }
};

export const onUserTyping = (callback) => {
  if (socket) {
    socket.on('user-typing', callback);
  }
};

export const onRoomUsers = (callback) => {
  if (socket) {
    socket.on('room-users', callback);
  }
};

// Remove all listeners
export const removeAllListeners = () => {
  if (socket) {
    socket.removeAllListeners();
  }
};