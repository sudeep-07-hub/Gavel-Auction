const jwt = require('jsonwebtoken');

// ── Emit helpers (exported for use in route files) ────────────

const broadcastBid = (io, auctionId, bidData) => {
  io.to(auctionId).emit('bid:broadcast', bidData);
};

const broadcastAuctionEnd = (io, auctionId, winner, finalAmount) => {
  io.to(auctionId).emit('auction:end', { auctionId, winner, finalAmount });
};

const notifyUser = (io, userId, notification) => {
  io.to(`user:${userId}`).emit('notification:new', notification);
};

// ── Socket initialisation ─────────────────────────────────────

const initSocket = (io) => {
  // Fix 1 — JWT authentication middleware on every connection
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded; // attach { id, email, role } to socket
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`⚡ Socket connected: ${socket.user.email} (${socket.id})`);

    // Fix 2 — Join a personal room for targeted notifications
    socket.join(`user:${socket.user.id}`);

    // Auction rooms
    socket.on('join:auction', (auctionId) => {
      socket.join(auctionId);
      console.log(`  → ${socket.user.email} joined auction room ${auctionId}`);
    });

    socket.on('leave:auction', (auctionId) => {
      socket.leave(auctionId);
      console.log(`  ← ${socket.user.email} left auction room ${auctionId}`);
    });

    socket.on('disconnect', () => {
      console.log(`⚡ Socket disconnected: ${socket.user.email}`);
    });
  });
};

module.exports = {
  initSocket,
  broadcastBid,
  broadcastAuctionEnd,
  notifyUser,
};
