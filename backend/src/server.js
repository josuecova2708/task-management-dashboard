require('dotenv').config();
const app = require('./app');
const http = require('http');
const { Server } = require('socket.io');
const { authenticateSocket } = require('./socket/socketAuth');
const { handleSocketEvents } = require('./socket/socketEvents');

const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // Vite default port
    credentials: true
  }
});

// Socket.io authentication middleware
io.use(authenticateSocket);

// Socket.io connection handling
io.on('connection', (socket) => {
  handleSocketEvents(io, socket);
});

// Start server
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Socket.io server ready with authentication`);
});

// Export for use in other files
module.exports = { io };