import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  joinProject, 
  leaveProject,
  onTaskUpdated,
  onTaskCreated,
  onTaskDeleted,
  onTaskMoved,
  onBoardUpdated,
  onBoardCreated,
  onBoardDeleted,
  onCommentAdded,
  onUserJoined,
  onUserLeft,
  onRoomUsers,
  removeAllListeners
} from '../services/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [currentProjectId, setCurrentProjectId] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [realTimeCallbacks, setRealTimeCallbacks] = useState({});

  // Join project room
  const joinProjectRoom = (projectId) => {
    if (currentProjectId && currentProjectId !== projectId) {
      leaveProject(currentProjectId);
    }
    
    setCurrentProjectId(projectId);
    joinProject(projectId);
    console.log('Joined project room:', projectId);
  };

  // Leave project room
  const leaveProjectRoom = () => {
    if (currentProjectId) {
      leaveProject(currentProjectId);
      setCurrentProjectId(null);
      setOnlineUsers([]);
      console.log('Left project room');
    }
  };

  // Register callback for real-time events
  const registerCallback = (event, callback) => {
    setRealTimeCallbacks(prev => ({
      ...prev,
      [event]: [...(prev[event] || []), callback]
    }));
  };

  // Unregister callback
  const unregisterCallback = (event, callback) => {
    setRealTimeCallbacks(prev => ({
      ...prev,
      [event]: (prev[event] || []).filter(cb => cb !== callback)
    }));
  };

  // Execute callbacks for an event
  const executeCallbacks = (event, data) => {
    const callbacks = realTimeCallbacks[event] || [];
    callbacks.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error executing callback for ${event}:`, error);
      }
    });
  };

  // Set up socket event listeners
  useEffect(() => {
    if (!isAuthenticated) {
      removeAllListeners();
      setCurrentProjectId(null);
      setOnlineUsers([]);
      return;
    }

    // Task events
    onTaskCreated((data) => {
      console.log('Real-time: Task created', data);
      executeCallbacks('taskCreated', data);
    });

    onTaskUpdated((data) => {
      console.log('Real-time: Task updated', data);
      executeCallbacks('taskUpdated', data);
    });

    onTaskDeleted((data) => {
      console.log('Real-time: Task deleted', data);
      executeCallbacks('taskDeleted', data);
    });

    onTaskMoved((data) => {
      console.log('Real-time: Task moved', data);
      executeCallbacks('taskMoved', data);
    });

    // Board events
    onBoardCreated((data) => {
      console.log('Real-time: Board created', data);
      executeCallbacks('boardCreated', data);
    });

    onBoardUpdated((data) => {
      console.log('Real-time: Board updated', data);
      executeCallbacks('boardUpdated', data);
    });

    onBoardDeleted((data) => {
      console.log('Real-time: Board deleted', data);
      executeCallbacks('boardDeleted', data);
    });

    // Comment events
    onCommentAdded((data) => {
      console.log('Real-time: Comment added', data);
      executeCallbacks('commentAdded', data);
    });

    // User presence events
    onUserJoined((data) => {
      console.log('Real-time: User joined', data);
      setOnlineUsers(prev => {
        const exists = prev.find(user => user.id === data.user.id);
        if (!exists) {
          return [...prev, data.user];
        }
        return prev;
      });
      executeCallbacks('userJoined', data);
    });

    onUserLeft((data) => {
      console.log('Real-time: User left', data);
      setOnlineUsers(prev => prev.filter(user => user.id !== data.userId));
      executeCallbacks('userLeft', data);
    });

    onRoomUsers((data) => {
      console.log('Real-time: Room users', data);
      // This would require fetching user details from server
      executeCallbacks('roomUsers', data);
    });

    return () => {
      removeAllListeners();
    };
  }, [isAuthenticated, realTimeCallbacks]);

  const value = {
    currentProjectId,
    onlineUsers,
    joinProjectRoom,
    leaveProjectRoom,
    registerCallback,
    unregisterCallback
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};