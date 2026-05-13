# Wiring Verification — Gavel Auction Platform

This document traces every critical data flow end-to-end and confirms
the exact import/export chains are correctly connected.

---

## Flow 1 — A Buyer Places a Bid

```mermaid
sequenceDiagram
    participant BidForm as BidForm.jsx
    participant Axios as api/axios.js
    participant Auth as middleware/auth.js
    participant Bids as routes/bids.js
    participant MongoDB as MongoDB Atlas
    participant Handlers as socket/handlers.js
    participant Detail as AuctionDetail.jsx
    participant Notif as useNotifications.js

    BidForm->>Axios: api.post("/bids", { auctionId, amount })
    Axios->>Auth: Bearer token in header
    Auth->>Bids: req.user = { id, email, role }
    Bids->>MongoDB: Auction.findOneAndUpdate (atomic $lt guard)
    MongoDB-->>Bids: updatedAuction or null
    Bids->>MongoDB: Bid.create({ auctionId, userId, amount })
    Bids->>Handlers: broadcastBid(io, auctionId, bidData)
    Handlers->>Detail: io.to(auctionId).emit("bid:broadcast", bidData)
    Detail->>Detail: setCurrentBid + prepend BidFeed + priceFlash
    Bids->>MongoDB: Bid.find().sort(-1).skip(1).limit(1)
    Bids->>MongoDB: Notification.create({ userId: outbidUser, type: "outbid" })
    Bids->>Handlers: notifyUser(io, outbidUserId, notif)
    Handlers->>Notif: io.to("user:<id>").emit("notification:new", notif)
    Notif->>Notif: setNotifications(prev => [notif, ...prev]) + unreadCount++
```

### Step 3 — Atomic Guard (server/routes/bids.js:64–86)

```javascript
// ── ATOMIC GUARD ──────────────────────────────────────────────
const updatedAuction = await Auction.findOneAndUpdate(
  {
    _id: auctionId,
    status: 'active',
    endTime: { $gt: new Date() },
    currentBid: { $lt: bidAmount },   // only update if our amount is actually higher
  },
  { $set: { currentBid: bidAmount } },
  { new: true }
);

if (!updatedAuction) {
  return res.status(409).json({
    error: 'Bid rejected. Another bid was placed at the same time or your amount is not higher.',
  });
}

// Only create the Bid document if the auction update succeeded
const bid = await Bid.create({
  auctionId,
  userId: req.user.id,
  amount: bidAmount,
});
```

### Step 5 — Broadcast Bid (server/routes/bids.js:88–97)

```javascript
// ── Broadcast bid to everyone watching this auction ──────────
const io = req.app.get('io');
if (io) {
  broadcastBid(io, auctionId, {
    bidder: req.user.email,
    amount: bidAmount,
    timestamp: new Date(),
    auctionId,
  });
}
```

**Import chain:**
- `bids.js:7` → `const { broadcastBid, notifyUser } = require('../socket/handlers');`
- `handlers.js:5–7` → `const broadcastBid = (io, auctionId, bidData) => { io.to(auctionId).emit('bid:broadcast', bidData); };`

### Step 6 — Outbid Notification (server/routes/bids.js:99–122)

```javascript
const prevHighest = await Bid.find({ auctionId })
  .sort({ amount: -1 })
  .skip(1)    // skip the bid we just placed (already saved)
  .limit(1);

if (prevHighest.length > 0) {
  const outbidUserId = prevHighest[0].userId.toString();
  if (outbidUserId !== req.user.id) {
    // Persist notification to DB
    const notif = await Notification.create({
      userId: outbidUserId,
      type: 'outbid',
      message: `You were outbid on "${updatedAuction.title}". New highest bid: $${bidAmount.toLocaleString()}`,
    });

    // Push to user's personal socket room in real-time
    if (io) {
      notifyUser(io, outbidUserId, notif);
    }
  }
}
```

**Import chain:**
- `bids.js:7` → `const { broadcastBid, notifyUser } = require('../socket/handlers');`
- `handlers.js:13–15` → `const notifyUser = (io, userId, notification) => { io.to('user:${userId}').emit('notification:new', notification); };`

### Step 7 — Client-Side Socket Handler (client/src/pages/AuctionDetail.jsx:63–100)

```javascript
useEffect(() => {
  if (!socket) return;

  socket.emit('join:auction', id);

  const handleBidBroadcast = (bid) => {
    // Use functional state updates to avoid stale closures
    setCurrentBid(bid.amount);
    setInitialBids((prev) => [
      {
        _id: bid.timestamp || Date.now(),
        userId: { email: bid.bidder },
        amount: bid.amount,
        timestamp: bid.timestamp,
      },
      ...prev,
    ].slice(0, 50));
    triggerPriceFlash();
  };

  const handleAuctionEnd = ({ winner, finalAmount }) => {
    setAuction((prev) => ({
      ...prev,
      status: 'closed',
      winner: winner,
    }));
    setCurrentBid(finalAmount);
    addToast('This auction has closed.', 'info');
  };

  socket.on('bid:broadcast', handleBidBroadcast);
  socket.on('auction:end', handleAuctionEnd);

  return () => {
    socket.emit('leave:auction', id);
    socket.off('bid:broadcast', handleBidBroadcast);
    socket.off('auction:end', handleAuctionEnd);
  };
}, [socket, id, triggerPriceFlash, addToast]);
```

### Step 8 — Outbid User Notification (client/src/hooks/useNotifications.js:28–35)

```javascript
useEffect(() => {
  if (!socket) return;
  const handler = (notif) => {
    setNotifications((prev) => [notif, ...prev]);
    setUnreadCount((prev) => prev + 1);
  };
  socket.on('notification:new', handler);
  return () => socket.off('notification:new', handler);
}, [socket]);
```

**Connection:** The server emits to `user:<outbidUserId>` → the outbid user's socket auto-joined `user:<id>` on connection (handlers.js:37) → `useNotifications` picks it up → Navbar bell badge increments.

---

## Flow 2 — Auction Closes via Cron

```mermaid
sequenceDiagram
    participant Cron as auctionCloser.js
    participant MongoDB as MongoDB Atlas
    participant Handlers as socket/handlers.js
    participant Detail as AuctionDetail.jsx

    Cron->>MongoDB: Auction.find({ status: "active", endTime: { $lte: now } })
    loop For each expired auction
        Cron->>MongoDB: Bid.findOne({ auctionId }).sort({ amount: -1 })
        Cron->>MongoDB: Notification.create({ userId: winner, type: "won" })
        Cron->>MongoDB: auction.status = "closed", auction.winner = winnerId, auction.save()
        Cron->>Handlers: broadcastAuctionEnd(io, auctionId, winnerId, finalAmount)
        Handlers->>Detail: io.to(auctionId).emit("auction:end", { auctionId, winner, finalAmount })
    end
    Detail->>Detail: setAuction({ status: "closed" }) → winner panel appears
```

### Steps 2–3 — Find Expired & Close (server/jobs/auctionCloser.js:14–45)

```javascript
// Find all auctions where status === "active" AND endTime <= now
const expiredAuctions = await Auction.find({
  status: 'active',
  endTime: { $lte: now },
});

if (expiredAuctions.length === 0) return;

for (const auction of expiredAuctions) {
  // Find highest bid
  const highestBid = await Bid.findOne({ auctionId: auction._id }).sort({ amount: -1 });

  let winnerId = null;
  let finalAmount = auction.currentBid;

  if (highestBid) {
    winnerId = highestBid.userId;
    finalAmount = highestBid.amount;

    // Create Notification for winner
    await Notification.create({
      userId: winnerId,
      type: 'won',
      message: `Congratulations! You won the auction for "${auction.title}" with a bid of $${finalAmount}.`,
    });
  }

  // Set auction.status = "closed", auction.winner
  auction.status = 'closed';
  auction.winner = winnerId;
  await auction.save();
```

**Import chain:**
- `auctionCloser.js:5` → `const { broadcastAuctionEnd } = require('../socket/handlers');`
- `auctionCloser.js:7` → `const auctionCloser = (io) => { ... }` — `io` is passed from `server.js:76`

### Steps 5–6 — Broadcast & Client Reaction

**Server (auctionCloser.js:48):**
```javascript
broadcastAuctionEnd(io, auction._id.toString(), winnerId, finalAmount);
```

**Handler (handlers.js:9–11):**
```javascript
const broadcastAuctionEnd = (io, auctionId, winner, finalAmount) => {
  io.to(auctionId).emit('auction:end', { auctionId, winner, finalAmount });
};
```

**Client (AuctionDetail.jsx:83–91):**
```javascript
const handleAuctionEnd = ({ winner, finalAmount }) => {
  setAuction((prev) => ({
    ...prev,
    status: 'closed',
    winner: winner,
  }));
  setCurrentBid(finalAmount);
  addToast('This auction has closed.', 'info');
};
```

When `auction.status` becomes `'closed'`, React re-renders and the conditional in the JSX switches from `<BidForm>` to the **Winner Panel** card.

---

## Flow 3 — User Registers and Logs In

```mermaid
sequenceDiagram
    participant Register as Register.jsx
    participant Axios as api/axios.js
    participant Auth as routes/auth.js
    participant UserModel as models/User.js
    participant MongoDB as MongoDB Atlas
    participant Context as AuthContext.jsx
    participant Socket as useSocket.js

    Register->>Axios: api.post("/auth/register", { email, password, role })
    Axios->>Auth: POST /api/auth/register
    Auth->>UserModel: User.create({ email, passwordHash: password })
    UserModel->>UserModel: pre-save hook → bcrypt.hash(passwordHash, 12)
    UserModel->>MongoDB: Save document
    Auth->>Auth: jwt.sign({ id, email, role }, JWT_SECRET, { expiresIn: "7d" })
    Auth-->>Register: { token, user: { id, email, role } }
    Register->>Context: login(token)
    Context->>Context: localStorage.setItem("token", token)
    Context->>Context: jwtDecode(token) → setUser({ id, email, role })
    Register->>Register: navigate based on role
    Note over Socket: Next useSocket() call reads fresh token from localStorage
```

### Steps 2–3 — Server Registration (server/routes/auth.js:9–48)

```javascript
// POST /api/auth/register
router.post('/register', authLimiter, async (req, res) => {
  const { email, password, role } = req.body;

  // ... validation ...

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    return res.status(409).json({ error: 'Email already in use' });
  }

  const user = await User.create({
    email,
    passwordHash: password, // Pre-save hook hashes this
    role: assignedRole,
  });

  const token = jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.status(201).json({
    token,
    user: { id: user._id, email: user.email, role: user.role },
  });
});
```

### Steps 5–6 — Client Login & Socket Reconnect (client/src/context/AuthContext.jsx:38–50)

```javascript
const login = useCallback((newToken) => {
  localStorage.setItem('token', newToken);
  setToken(newToken);
  const decoded = jwtDecode(newToken);
  setUser({ id: decoded.id, email: decoded.email, role: decoded.role });
}, []);

const logout = useCallback(() => {
  disconnectSocket(); // Clean up the singleton socket connection
  localStorage.removeItem('token');
  setUser(null);
  setToken(null);
}, []);
```

**Socket reconnect chain:**
- `AuthContext.jsx:3` → `import { disconnectSocket } from '../hooks/useSocket';`
- On `login()`, the token is written to `localStorage`. The next time any component calls `useSocket()`, since `socketInstance` is still the old connection (or null after logout), a new connection is created reading the fresh token:
  ```javascript
  // useSocket.js:12
  const token = localStorage.getItem('token');
  socketInstance = io(SOCKET_URL, { auth: { token }, ... });
  ```

---

## Final Wiring Checklist

### Server Startup (5 items)

- [ ] `server.js` calls `await connectDB()` before `initSocket(io)` and `server.listen()` — confirmed via async IIFE at line 73
- [ ] `connectDB()` calls `process.exit(1)` on connection failure so the server never runs without a database
- [ ] `app.set('io', io)` is called at `server.js:35`, making `io` accessible in all route handlers via `req.app.get('io')`
- [ ] `auctionCloser(io)` receives the same `io` instance that `initSocket(io)` configured — both called at `server.js:76–77`
- [ ] `initSocket(io)` registers the JWT auth middleware so anonymous sockets are rejected with `"Authentication required"`

### Auth Flow (3 items)

- [ ] `POST /api/auth/register` returns `{ token, user: { id, email, role } }` with status `201` — `auth.js:41`
- [ ] `POST /api/auth/login` rejects wrong passwords with `401` and message `"Invalid credentials"` — never leaks whether email exists
- [ ] `AuthContext.logout()` calls `disconnectSocket()` **first**, then clears `localStorage` and nulls state — prevents zombie socket reconnection

### Real-Time Bidding (5 items)

- [ ] Two simultaneous bids for the same auction: the `Auction.findOneAndUpdate` `$lt` guard ensures only the higher bid succeeds; the lower gets `409 Conflict`
- [ ] `socket.on('bid:broadcast')` uses functional state updates (`setCurrentBid(bid.amount)`, `setInitialBids(prev => ...)`) — no stale closure bugs
- [ ] `socket.off('bid:broadcast', handleBidBroadcast)` in the `useEffect` cleanup prevents duplicate listeners on React StrictMode double-mount
- [ ] Socket.io connection with an invalid token is rejected with `"Invalid token"` error by the `io.use()` middleware in `handlers.js:21–31`
- [ ] The outbid user receives a real-time `notification:new` event because they auto-joined `user:<id>` room on socket connect (`handlers.js:37`)

### Database Reads (4 items)

- [ ] `GET /api/auctions` returns populated seller emails via `.populate('seller', 'email')` — never returns raw ObjectIds to the frontend
- [ ] `GET /api/auctions/:id` returns `{ auction, bids }` with both `seller` and `winner` populated and top 10 bids populated with `userId.email`
- [ ] `GET /api/auctions/my-listings` is defined **before** `GET /api/auctions/:id` in `auctions.js` so Express doesn't parse `"my-listings"` as an ObjectId
- [ ] All read queries use `.lean()` for performance — returns plain JS objects instead of Mongoose documents

### Deployment Readiness (3 items)

- [ ] `client/vercel.json` has a catch-all rewrite `"/(.*)" → "/index.html"` so React Router deep links don't 404 on Vercel
- [ ] `server/render.yaml` defines all required env vars (`MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`) with `sync: false` (manual entry required)
- [ ] Root `package.json` provides `npm run install:all` and `npm run dev` so a new developer can start the entire stack with 5 commands
