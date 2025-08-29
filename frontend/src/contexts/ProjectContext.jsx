// frontend/src/contexts/ProjectContext.jsx
import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import api, { projectAPI } from '../services/api';

const ProjectContext = createContext();

// Action types
const PROJECT_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  SET_PROJECTS: 'SET_PROJECTS',
  ADD_PROJECT: 'ADD_PROJECT',
  UPDATE_PROJECT: 'UPDATE_PROJECT',
  DELETE_PROJECT: 'DELETE_PROJECT',
  SET_CURRENT_PROJECT: 'SET_CURRENT_PROJECT',
  SET_BOARDS: 'SET_BOARDS',
  ADD_BOARD: 'ADD_BOARD',
  UPDATE_BOARD: 'UPDATE_BOARD',
  DELETE_BOARD: 'DELETE_BOARD',
  REORDER_BOARDS: 'REORDER_BOARDS',
  SET_TASKS: 'SET_TASKS',
  ADD_TASK: 'ADD_TASK',
  UPDATE_TASK: 'UPDATE_TASK',
  DELETE_TASK: 'DELETE_TASK',
  MOVE_TASK: 'MOVE_TASK',
  REORDER_TASKS: 'REORDER_TASKS'
};

// Initial state
const initialState = {
  projects: [],
  currentProject: null,
  boards: [],
  tasks: {},
  loading: false,
  error: null
};

// Reducer
function projectReducer(state, action) {
  switch (action.type) {
    case PROJECT_ACTIONS.SET_LOADING:
      return { ...state, loading: action.payload };
    
    case PROJECT_ACTIONS.SET_ERROR:
      return { ...state, error: action.payload, loading: false };
    
    case PROJECT_ACTIONS.SET_PROJECTS:
      return { ...state, projects: action.payload, loading: false };
    
    case PROJECT_ACTIONS.ADD_PROJECT:
      return { 
        ...state, 
        projects: [action.payload, ...state.projects],
        loading: false 
      };
    
    case PROJECT_ACTIONS.UPDATE_PROJECT:
      return {
        ...state,
        projects: state.projects.map(p => 
          p.id === action.payload.id ? action.payload : p
        ),
        currentProject: state.currentProject?.id === action.payload.id 
          ? action.payload 
          : state.currentProject,
        loading: false
      };
    
    case PROJECT_ACTIONS.DELETE_PROJECT:
      return {
        ...state,
        projects: state.projects.filter(p => p.id !== action.payload),
        currentProject: state.currentProject?.id === action.payload 
          ? null 
          : state.currentProject,
        loading: false
      };
    
    case PROJECT_ACTIONS.SET_CURRENT_PROJECT:
      return { 
        ...state, 
        currentProject: action.payload,
        boards: action.payload?.boards || [],
        tasks: action.payload?.boards ? 
          action.payload.boards.reduce((acc, board) => ({
            ...acc,
            [board.id]: board.tasks || []
          }), {}) : {},
        loading: false 
      };
    
    case PROJECT_ACTIONS.SET_BOARDS:
      return { ...state, boards: action.payload, loading: false };
    
    case PROJECT_ACTIONS.ADD_BOARD:
      return { 
        ...state, 
        boards: [...state.boards, action.payload],
        tasks: { ...state.tasks, [action.payload.id]: [] },
        loading: false 
      };
    
    case PROJECT_ACTIONS.UPDATE_BOARD:
      return {
        ...state,
        boards: state.boards.map(b => 
          b.id === action.payload.id ? action.payload : b
        ),
        loading: false
      };
    
    case PROJECT_ACTIONS.DELETE_BOARD:
      const newTasks = { ...state.tasks };
      delete newTasks[action.payload];
      return {
        ...state,
        boards: state.boards.filter(b => b.id !== action.payload),
        tasks: newTasks,
        loading: false
      };
    
    case PROJECT_ACTIONS.REORDER_BOARDS:
      return { ...state, boards: action.payload, loading: false };
    
    case PROJECT_ACTIONS.SET_TASKS:
      return {
        ...state,
        tasks: { ...state.tasks, [action.payload.boardId]: action.payload.tasks },
        loading: false
      };
    
    case PROJECT_ACTIONS.ADD_TASK:
      return {
        ...state,
        tasks: {
          ...state.tasks,
          [action.payload.board_id]: [
            ...(state.tasks[action.payload.board_id] || []),
            action.payload
          ]
        },
        loading: false
      };
    
    case PROJECT_ACTIONS.UPDATE_TASK:
      return {
        ...state,
        tasks: {
          ...state.tasks,
          [action.payload.board.id]: state.tasks[action.payload.board.id]?.map(t =>
            t.id === action.payload.id ? action.payload : t
          ) || []
        },
        loading: false
      };
    
    case PROJECT_ACTIONS.DELETE_TASK:
      return {
        ...state,
        tasks: Object.keys(state.tasks).reduce((acc, boardId) => ({
          ...acc,
          [boardId]: state.tasks[boardId].filter(t => t.id !== action.payload)
        }), {}),
        loading: false
      };
    
    case PROJECT_ACTIONS.MOVE_TASK:
      const { task, sourceBoardId, destBoardId } = action.payload;
      const newTasksState = { ...state.tasks };
      
      // Remove from ALL boards first (including source)
      Object.keys(newTasksState).forEach(boardId => {
        newTasksState[boardId] = newTasksState[boardId].filter(t => t.id !== task.id);
      });
      
      // Add to destination board with updated task data
      const updatedTask = {
        ...task,
        board_id: parseInt(destBoardId)
      };
      
      if (newTasksState[destBoardId]) {
        newTasksState[destBoardId] = [...newTasksState[destBoardId], updatedTask];
      } else {
        newTasksState[destBoardId] = [updatedTask];
      }
      

      
      return { ...state, tasks: newTasksState, loading: false };
    
    case PROJECT_ACTIONS.REORDER_TASKS:
      return {
        ...state,
        tasks: { ...state.tasks, [action.payload.boardId]: action.payload.tasks },
        loading: false
      };
    
    default:
      return state;
  }
}

// Provider component
export function ProjectProvider({ children }) {
  const [state, dispatch] = useReducer(projectReducer, initialState);
  const { user } = useAuth();

  // Fetch user projects
  const fetchProjects = useCallback(async () => {
    try {
      dispatch({ type: PROJECT_ACTIONS.SET_LOADING, payload: true });
      const response = await projectAPI.getProjects();
      dispatch({ type: PROJECT_ACTIONS.SET_PROJECTS, payload: response.data.data });
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
    }
  }, []);

  // Fetch single project with details
  const fetchProject = useCallback(async (projectId) => {
    try {
      dispatch({ type: PROJECT_ACTIONS.SET_LOADING, payload: true });
      const response = await projectAPI.getProject(projectId);
      dispatch({ type: PROJECT_ACTIONS.SET_CURRENT_PROJECT, payload: response.data.data });
      return response.data.data;
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    }
  }, []);

  // Create project
  const createProject = useCallback(async (projectData) => {
    try {
      dispatch({ type: PROJECT_ACTIONS.SET_LOADING, payload: true });
      const response = await projectAPI.createProject(projectData);
      dispatch({ type: PROJECT_ACTIONS.ADD_PROJECT, payload: response.data.data });
      return response.data.data;
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    }
  }, []);

  // Update project
  const updateProject = useCallback(async (projectId, updates) => {
    try {
      dispatch({ type: PROJECT_ACTIONS.SET_LOADING, payload: true });
      const response = await projectAPI.updateProject(projectId, updates);
      dispatch({ type: PROJECT_ACTIONS.UPDATE_PROJECT, payload: response.data.data });
      return response.data.data;
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    }
  }, []);

  // Delete project
  const deleteProject = useCallback(async (projectId) => {
    try {
      dispatch({ type: PROJECT_ACTIONS.SET_LOADING, payload: true });
      await projectAPI.deleteProject(projectId);
      dispatch({ type: PROJECT_ACTIONS.DELETE_PROJECT, payload: projectId });
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    }
  }, []);

  // Create board
  const createBoard = useCallback(async (projectId, boardData) => {
    try {
      dispatch({ type: PROJECT_ACTIONS.SET_LOADING, payload: true });
      const response = await projectAPI.createBoard(projectId, boardData);
      dispatch({ type: PROJECT_ACTIONS.ADD_BOARD, payload: response.data.data });
      return response.data.data;
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    }
  }, []);

  // Update board
  const updateBoard = useCallback(async (projectId, boardId, updates) => {
    try {
      dispatch({ type: PROJECT_ACTIONS.SET_LOADING, payload: true });
      const response = await projectAPI.updateBoard(projectId, boardId, updates);
      dispatch({ type: PROJECT_ACTIONS.UPDATE_BOARD, payload: response.data.data });
      return response.data.data;
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    }
  }, []);

  // Delete board
  const deleteBoard = useCallback(async (projectId, boardId) => {
    try {
      dispatch({ type: PROJECT_ACTIONS.SET_LOADING, payload: true });
      await projectAPI.deleteBoard(projectId, boardId);
      dispatch({ type: PROJECT_ACTIONS.DELETE_BOARD, payload: boardId });
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    }
  }, []);

  // Create task
  const createTask = useCallback(async (projectId, boardId, taskData) => {
    try {
      dispatch({ type: PROJECT_ACTIONS.SET_LOADING, payload: true });
      const response = await projectAPI.createTask(projectId, boardId, taskData);
      dispatch({ type: PROJECT_ACTIONS.ADD_TASK, payload: response.data.data });
      return response.data.data;
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    }
  }, []);

  // Update task
  const updateTask = useCallback(async (projectId, boardId, taskId, updates) => {
    try {
      dispatch({ type: PROJECT_ACTIONS.SET_LOADING, payload: true });
      const response = await projectAPI.updateTask(projectId, boardId, taskId, updates);
      dispatch({ type: PROJECT_ACTIONS.UPDATE_TASK, payload: response.data.data });
      return response.data.data;
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    }
  }, []);

  // Delete task
  const deleteTask = useCallback(async (projectId, boardId, taskId) => {
    try {
      dispatch({ type: PROJECT_ACTIONS.SET_LOADING, payload: true });
      await projectAPI.deleteTask(projectId, boardId, taskId);
      dispatch({ type: PROJECT_ACTIONS.DELETE_TASK, payload: taskId });
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    }
  }, []);

  // Move task
  const moveTask = useCallback(async (projectId, boardId, taskId, sourceBoardId, destBoardId, newPosition) => {
    try {
      const response = await projectAPI.moveTask(projectId, boardId, taskId, {
        sourceBoardId,
        destBoardId,
        newPosition
      });
      

      
      // Instead of manually updating state, refresh the project to get the latest data
      await fetchProject(projectId);
      
      return response.data.data;
    } catch (error) {
      dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    }
  }, [fetchProject]);

  // Clear error
  const clearError = useCallback(() => {
    dispatch({ type: PROJECT_ACTIONS.SET_ERROR, payload: null });
  }, []);

  // Load projects when user changes
  useEffect(() => {
    if (user) {
      fetchProjects();
    }
  }, [user]);

  const value = {
    // State
    ...state,
    
    // Actions
    fetchProjects,
    fetchProject,
    createProject,
    updateProject,
    deleteProject,
    createBoard,
    updateBoard,
    deleteBoard,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    clearError
  };

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  );
}

// Hook to use project context
export const useProject = () => {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return context;
};