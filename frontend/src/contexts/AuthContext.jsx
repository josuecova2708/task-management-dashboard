import React, { createContext, useContext, useReducer, useEffect } from 'react';
import api, { authAPI } from '../services/api';
import { initSocket, disconnectSocket } from '../services/socket';

// Auth context
const AuthContext = createContext();

// Initial state
const initialState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isLoading: true,
  isAuthenticated: false,
  error: null
};

// Actions
const AUTH_ACTIONS = {
  LOGIN_START: 'LOGIN_START',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILURE: 'LOGIN_FAILURE',
  REGISTER_START: 'REGISTER_START',
  REGISTER_SUCCESS: 'REGISTER_SUCCESS',
  REGISTER_FAILURE: 'REGISTER_FAILURE',
  LOGOUT: 'LOGOUT',
  REFRESH_TOKEN: 'REFRESH_TOKEN',
  SET_USER: 'SET_USER',
  SET_LOADING: 'SET_LOADING',
  CLEAR_ERROR: 'CLEAR_ERROR'
};

// Reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.LOGIN_START:
    case AUTH_ACTIONS.REGISTER_START:
      return {
        ...state,
        isLoading: true,
        error: null
      };

    case AUTH_ACTIONS.LOGIN_SUCCESS:
    case AUTH_ACTIONS.REGISTER_SUCCESS:
      return {
        ...state,
        user: action.payload.user,
        accessToken: action.payload.accessToken,
        refreshToken: action.payload.refreshToken,
        isAuthenticated: true,
        isLoading: false,
        error: null
      };

    case AUTH_ACTIONS.LOGIN_FAILURE:
    case AUTH_ACTIONS.REGISTER_FAILURE:
      return {
        ...state,
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload
      };

    case AUTH_ACTIONS.LOGOUT:
      return {
        ...initialState,
        isLoading: false
      };

    case AUTH_ACTIONS.REFRESH_TOKEN:
      return {
        ...state,
        accessToken: action.payload.accessToken
      };

    case AUTH_ACTIONS.SET_USER:
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false
      };

    case AUTH_ACTIONS.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload
      };

    case AUTH_ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null
      };

    default:
      return state;
  }
};

// Token storage helpers
const TOKEN_KEYS = {
  ACCESS_TOKEN: 'task_app_access_token',
  REFRESH_TOKEN: 'task_app_refresh_token'
};

const storeTokens = (accessToken, refreshToken) => {
  if (accessToken) localStorage.setItem(TOKEN_KEYS.ACCESS_TOKEN, accessToken);
  if (refreshToken) localStorage.setItem(TOKEN_KEYS.REFRESH_TOKEN, refreshToken);
};

const getStoredTokens = () => ({
  accessToken: localStorage.getItem(TOKEN_KEYS.ACCESS_TOKEN),
  refreshToken: localStorage.getItem(TOKEN_KEYS.REFRESH_TOKEN)
});

const clearStoredTokens = () => {
  localStorage.removeItem(TOKEN_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(TOKEN_KEYS.REFRESH_TOKEN);
};

// Auth provider component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Auto-refresh token setup
  useEffect(() => {
    let refreshInterval;

    if (state.accessToken) {
      // Set up automatic token refresh (every 14 minutes, token expires in 15)
      refreshInterval = setInterval(async () => {
        await refreshAccessToken();
      }, 14 * 60 * 1000);
    }

    return () => {
      if (refreshInterval) clearInterval(refreshInterval);
    };
  }, [state.accessToken]);

  // Initialize auth state on app load
  useEffect(() => {
    const initializeAuth = async () => {
      const { accessToken, refreshToken } = getStoredTokens();

      if (accessToken && refreshToken) {
        try {
          // Set token in API service
          api.setAuthToken(accessToken);
          
          // Try to get current user
          const response = await authAPI.getProfile();
          
          if (response.data.success) {
            // Initialize Socket.io connection with existing token
            initSocket(accessToken);
            
            dispatch({
              type: AUTH_ACTIONS.SET_USER,
              payload: response.data.data.user
            });
            
            dispatch({
              type: AUTH_ACTIONS.REFRESH_TOKEN,
              payload: { accessToken }
            });
          } else {
            // Invalid token, clear storage
            clearStoredTokens();
            dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
          }
        } catch (error) {
          // Token invalid or expired, try refresh
          if (refreshToken) {
            const refreshed = await refreshAccessToken(refreshToken);
            if (!refreshed) {
              clearStoredTokens();
            }
          } else {
            clearStoredTokens();
          }
          dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
        }
      } else {
        dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
      }
    };

    initializeAuth();
  }, []);

  // Login
  const login = async (email, password) => {
    dispatch({ type: AUTH_ACTIONS.LOGIN_START });

    try {
      const response = await authAPI.login({ email, password });
      
      if (response.data.success) {
        const { user, accessToken, refreshToken } = response.data.data;
        
        // Store tokens
        storeTokens(accessToken, refreshToken);
        
        // Set auth token in API service
        api.setAuthToken(accessToken);
        
        // Initialize Socket.io connection
        initSocket(accessToken);
        
        dispatch({
          type: AUTH_ACTIONS.LOGIN_SUCCESS,
          payload: { user, accessToken, refreshToken }
        });
        
        return { success: true };
      } else {
        dispatch({
          type: AUTH_ACTIONS.LOGIN_FAILURE,
          payload: response.data.message
        });
        return { success: false, error: response.data.message };
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Login failed';
      dispatch({
        type: AUTH_ACTIONS.LOGIN_FAILURE,
        payload: errorMessage
      });
      return { success: false, error: errorMessage };
    }
  };

  // Register
  const register = async (email, password, fullName) => {
    dispatch({ type: AUTH_ACTIONS.REGISTER_START });

    try {
      const response = await authAPI.register({ 
        email, 
        password, 
        fullName 
      });
      
      if (response.data.success) {
        const { user, accessToken, refreshToken } = response.data.data;
        
        // Store tokens
        storeTokens(accessToken, refreshToken);
        
        // Set auth token in API service
        api.setAuthToken(accessToken);
        
        // Initialize Socket.io connection
        initSocket(accessToken);
        
        dispatch({
          type: AUTH_ACTIONS.REGISTER_SUCCESS,
          payload: { user, accessToken, refreshToken }
        });
        
        return { success: true };
      } else {
        dispatch({
          type: AUTH_ACTIONS.REGISTER_FAILURE,
          payload: response.data.message
        });
        return { success: false, error: response.data.message };
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Registration failed';
      dispatch({
        type: AUTH_ACTIONS.REGISTER_FAILURE,
        payload: errorMessage
      });
      return { success: false, error: errorMessage };
    }
  };

  // Refresh access token
  const refreshAccessToken = async (token = null) => {
    try {
      const refreshToken = token || state.refreshToken || getStoredTokens().refreshToken;
      
      if (!refreshToken) {
        dispatch({ type: AUTH_ACTIONS.LOGOUT });
        return false;
      }

      const response = await authAPI.refresh(refreshToken);
      
      if (response.data.success) {
        const { accessToken } = response.data.data;
        
        // Store new access token
        localStorage.setItem(TOKEN_KEYS.ACCESS_TOKEN, accessToken);
        
        // Set auth token in API service
        api.setAuthToken(accessToken);
        
        dispatch({
          type: AUTH_ACTIONS.REFRESH_TOKEN,
          payload: { accessToken }
        });
        
        return true;
      } else {
        dispatch({ type: AUTH_ACTIONS.LOGOUT });
        clearStoredTokens();
        return false;
      }
    } catch (error) {
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
      clearStoredTokens();
      return false;
    }
  };

  // Logout
  const logout = async () => {
    try {
      // Call logout endpoint (optional)
      if (state.accessToken) {
        await authAPI.logout();
      }
    } catch (error) {
      // Ignore logout API errors
      console.warn('Logout API call failed:', error.message);
    } finally {
      // Clear tokens and state regardless of API response
      clearStoredTokens();
      api.setAuthToken(null);
      
      // Disconnect Socket.io
      disconnectSocket();
      
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
    }
  };

  // Clear error
  const clearError = () => {
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });
  };

  // Context value
  const value = {
    // State
    user: state.user,
    isLoading: state.isLoading,
    isAuthenticated: state.isAuthenticated,
    error: state.error,
    
    // Actions
    login,
    register,
    logout,
    refreshAccessToken,
    clearError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};