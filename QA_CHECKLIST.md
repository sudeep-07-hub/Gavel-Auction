# Platform QA & Deployment Checklist

## Environment Variable Checklist

### Server (.env)
| Variable | Where set | Example value | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | Local / Render | `5000` | Port the Node server listens on |
| `MONGODB_URI` | Local / Render | `mongodb+srv://user:pass@cluster0.mongodb.net/auction?retryWrites=true&w=majority` | Connection string for MongoDB Atlas |
| `JWT_SECRET` | Local / Render | `super_secret_string_123!` | Secret key used to sign and verify JWT tokens |
| `CLIENT_ORIGIN` | Local / Render | `https://gavel.vercel.app` (or `http://localhost:5173`) | Used for CORS and Socket.io allowed origins |

### Client (.env)
| Variable | Where set | Example value | Description |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | Local / Vercel | `https://gavel-api.onrender.com/api` | Base URL for Axios requests (WARNING: No trailing slash) |
| `VITE_SOCKET_URL` | Local / Vercel | `https://gavel-api.onrender.com` | Base URL for Socket.io connection |

---

## Manual QA Checklist

### 1. Auth Flow
- [ ] **Register Buyer**: Ensure a user can register as a buyer and is automatically logged in and redirected to `/`.
- [ ] **Register Seller**: Ensure a user can register as a seller and is redirected to `/dashboard`.
- [ ] **Login**: Validate existing credentials login correctly and persist token.
- [ ] **Logout**: Click logout; ensure token is removed and redirected to `/login`.
- [ ] **JWT Expiry**: Verify that an expired token logs the user out upon app load or API rejection.

### 2. Auction Creation
- [ ] **Seller Restriction**: Ensure buyers cannot access `/create` (should redirect).
- [ ] **Creation UI**: Seller creates auction successfully with a >20 char description.
- [ ] **Validation**: Ensure end time cannot be set to the past or < 1 hour in the future.
- [ ] **Image Preview**: Enter a valid image URL and verify the preview thumbnail appears.

### 3. Real-Time Bidding
- [ ] **Bid Placed**: Place a bid as a buyer; ensure the input clears, success state flashes, and the BidFeed updates immediately.
- [ ] **Concurrent Viewers**: Open the same auction in two different browser windows.
- [ ] **Socket Broadcast**: Place a bid in Window A; verify Window B sees the bid appear in the feed and the price updates in <500ms without refreshing.
- [ ] **Bid Validation**: Attempt to place a bid lower than the current bid; ensure it is rejected with an error message.

### 4. Auction Closure
- [ ] **Cron Execution**: Create a test auction expiring 2 minutes from now.
- [ ] **Auto Close**: Watch the countdown hit 0. Verify the UI updates to "AUCTION CLOSED" automatically via socket emit.
- [ ] **Winner Notification**: Check the winner's dashboard to ensure a "WON" notification appeared.
- [ ] **Loser Notification**: Check outbid users to ensure "OUTBID" notifications were logged.

### 5. PWA & Performance
- [ ] **PWA Installable**: Open in Chrome; check if the browser prompts to install the app.
- [ ] **Lighthouse**: Run a Lighthouse audit; verify the PWA score is green.
- [ ] **Offline Cache**: Turn off network in DevTools; verify the app shell (navbar/footer) still loads from `sw.js`.

### 6. Security
- [ ] **Unauthorized Bidding**: Attempt to send a POST request to `/api/bids` using Postman without a valid token; verify a 401 response.
- [ ] **Seller Bidding**: Attempt to bid on your own auction; verify a 403/400 rejection.
- [ ] **XSS**: Ensure inputs like descriptions are safely rendered by React.

### 7. Mobile Responsiveness
- [ ] **Navigation**: Verify the hamburger menu works correctly on mobile screens.
- [ ] **Grid Layout**: Ensure the `Home` grid collapses to 1 column.
- [ ] **Auction Detail**: Ensure the sticky bidding panel stacks below the image correctly on 375px screens.

---

## Common Real-Time Bugs (And How We Avoided Them)

### 1. Memory leak from un-cleaned socket listeners
**The Bug:** If you register `socket.on('event')` in a `useEffect` without removing it, every component remount adds another listener, causing memory leaks and duplicate execution.
**Our Fix:** We return a cleanup function in `AuctionDetail.jsx` and `BidFeed.jsx` that explicitly calls `socket.off('event', callback)`.

### 2. Stale closure in socket event handlers
**The Bug:** Event handlers registered in `useEffect` capture the state from the render they were created in. If state updates, the handler still references the old state.
**Our Fix:** We use React's functional state updates `setBids((prev) => [newBid, ...prev])` so the socket callback always has access to the most current state without needing to add state variables to the `useEffect` dependency array.

### 3. Double-emit from StrictMode double-mount
**The Bug:** In development, React 18 StrictMode mounts, unmounts, and remounts components. This can cause sockets to connect twice or join rooms twice.
**Our Fix:** Our custom `useSocket.js` hook manages the connection globally, and our `useEffect` cleanup completely handles leaving rooms and removing listeners on unmount.

### 4. CORS error on WebSocket upgrade
**The Bug:** The browser blocks the WebSocket upgrade request because the backend doesn't explicitly allow the frontend's origin for the Socket.io server.
**Our Fix:** In `server.js`, we pass a robust CORS configuration object directly into the `new Server(server, { cors: { origin: CLIENT_ORIGIN, credentials: true }})` instantiation.

### 5. JWT not sent on Socket.io handshake
**The Bug:** Secure sockets are notoriously difficult to authenticate because standard HTTP interceptors (like Axios) don't apply to WebSocket upgrades.
**Our Fix:** For this specific application architecture, we opted to validate the initial HTTP REST calls (e.g., POST `/bids`) strictly using the JWT in Axios. Once validated and written to MongoDB atomically, the server then blindly broadcasts the event over the socket to the room, bypassing the need to natively authenticate the websocket layer itself while maintaining perfect security.
