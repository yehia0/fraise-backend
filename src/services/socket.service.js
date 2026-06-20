const socketIO = require('socket.io');

let io;

const initSocket = (server) => {
  io = socketIO(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.id}`);

    // ── Order Rooms ──────────────────────
    socket.on('join_order', (orderId) => {
      socket.join(`order_${orderId}`);
      console.log(`📦 Joined order room: ${orderId}`);
    });

    // ── Restaurant Room ──────────────────
    socket.on('join_restaurant', (restaurantId) => {
      socket.join(`restaurant_${restaurantId}`);
      console.log(`🍽️ Joined restaurant room: ${restaurantId}`);
    });

    // ── Driver Room ──────────────────────
    socket.on('join_driver', (driverId) => {
      socket.join(`driver_${driverId}`);
      console.log(`🛵 Joined driver room: ${driverId}`);
    });

    // ── Chat Room ────────────────────────
    socket.on('join_chat', (chatId) => {
      socket.join(`chat_${chatId}`);
      console.log(`💬 Joined chat room: ${chatId}`);
    });

    socket.on('leave_chat', (chatId) => {
      socket.leave(`chat_${chatId}`);
      console.log(`💬 Left chat room: ${chatId}`);
    });

    // ── Typing Indicator ─────────────────
    socket.on('typing', ({ chatId, userName }) => {
      socket.to(`chat_${chatId}`).emit('user_typing', { userName });
    });

    socket.on('stop_typing', ({ chatId }) => {
      socket.to(`chat_${chatId}`).emit('user_stop_typing');
    });

    // ── Driver Location ──────────────────
    socket.on('update_location', ({ orderId, lat, lng }) => {
      io.to(`order_${orderId}`).emit('driver_location', { lat, lng });
    });

    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.id}`);
    });
  });

  return io;
};

const emitToRoom = (room, event, data) => {
  if (io) io.to(room).emit(event, data);
};

module.exports = { initSocket, emitToRoom };