// backend/src/app.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const db = require('./db/database');

console.log('Loading app.js...');

// Import middleware
console.log('Loading errorHandler...');
const { globalErrorHandler, notFound } = require('./middleware/errorHandler');
console.log('globalErrorHandler loaded:', typeof globalErrorHandler);

// Import routes
console.log('Loading auth routes...');
const authRoutes = require('./routes/auth');
console.log('authRoutes loaded:', typeof authRoutes);

console.log('Loading project routes...');
const projectRoutes = require('./routes/projects');
console.log('projectRoutes loaded:', typeof projectRoutes);

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// API routes
console.log('Setting up auth routes...');
app.use('/api/auth', authRoutes);

console.log('Setting up project routes...');
app.use('/api/projects', projectRoutes);

// 404 handler for API routes - using catch-all route
app.use('/api', (req, res, next) => {
  const err = new Error(`Can't find ${req.originalUrl} on this server!`);
  err.statusCode = 404;
  next(err);
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Task Management API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      projects: '/api/projects',
      health: '/health'
    }
  });
});

// Global error handler (must be last)
console.log('Setting up error handler...');
app.use(globalErrorHandler);

// Test database connection
console.log('Testing database connection...');
db.testConnection();

console.log('App setup complete');
module.exports = app;