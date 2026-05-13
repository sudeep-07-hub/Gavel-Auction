# Gavel — Real-Time Auctions

![Gavel Platform](https://via.placeholder.com/1200x600/0D0F14/C9A84C?text=Gavel+Real-Time+Auctions)

Gavel is a dark luxury, real-time auction platform built for the CSD303A Modern Application Development course assignment. It facilitates live bidding, automated auction closures, and instant notifications through a robust full-stack architecture.

## Tech Stack
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB) ![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white) ![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white) ![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white) ![Express.js](https://img.shields.io/badge/express.js-%23404d59.svg?style=for-the-badge&logo=express&logoColor=%2361DAFB) ![Socket.io](https://img.shields.io/badge/Socket.io-black?style=for-the-badge&logo=socket.io&badgeColor=010101) ![MongoDB](https://img.shields.io/badge/MongoDB-%234ea94b.svg?style=for-the-badge&logo=mongodb&logoColor=white)

## Features
- **Real-Time Bidding**: Powered by Socket.io, users can see bids placed by others instantly without refreshing.
- **Automated Lifecycle**: Background cron jobs automatically close auctions when they expire, determine winners, and issue notifications.
- **Role-Based Workflows**: Distinct views and capabilities for `buyers` and `sellers`.
- **Dark Luxury UI**: A bespoke design system utilizing `Cormorant Garamond` and `DM Mono` fonts with custom animations and gold accents.
- **PWA Ready**: Offline fallback cache via Service Workers and a Web App Manifest.

---

## Prerequisites
- Node.js (v20 or newer recommended)
- npm (v9 or newer)
- MongoDB Atlas account (or local MongoDB server)

---

## Quick Start (5 commands)

```bash
git clone <your-repo-url>
cd auction-platform
npm install            # installs concurrently (root)
npm run install:all    # installs server + client dependencies
# Fill in server/.env and client/.env (see .env.example in each)
npm run seed           # populates demo data (3 users, 5 auctions, 6 bids)
npm run dev            # starts Express (port 5001) + Vite (port 3000) simultaneously
```

**Demo credentials** (after seeding):
| Email | Password | Role |
|:------|:---------|:-----|
| `seller@gavel.dev` | `Gavel@123` | Seller |
| `buyer1@gavel.dev` | `Gavel@123` | Buyer |
| `buyer2@gavel.dev` | `Gavel@123` | Buyer |

---

## Detailed Local Setup

### 1. Database Configuration (MongoDB Atlas)
1. Create a cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under "Network Access", add `0.0.0.0/0` (or your specific IP) to the whitelist.
3. Under "Database Access", create a user with read/write privileges.
4. Get your connection string (URI) and replace `<password>` with your database user's password.

### 2. Backend Setup
1. Open a terminal and clone the repository.
2. Navigate to the `server` directory:
   ```bash
   cd server
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
5. Update `.env`:
   - `MONGODB_URI` = Your Atlas connection string
   - `JWT_SECRET` = A strong random string
   - `CLIENT_ORIGIN` = `http://localhost:5173` (for local development)
6. Start the server (uses nodemon for hot-reloading):
   ```bash
   npm run dev
   ```

### 3. Frontend Setup
1. Open a new terminal window.
2. Navigate to the `client` directory:
   ```bash
   cd client
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the Vite dev server:
   ```bash
   npm run dev
   ```
5. The application will be available at `http://localhost:5173`.

---

## Deployment Guide

### Backend (Render)
1. Create a new Web Service on [Render](https://render.com/).
2. Connect your repository.
3. Configure the following:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
4. Add your Environment Variables:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `CLIENT_ORIGIN` (Set to your Vercel URL later)
5. Alternatively, if your repository is connected to Render via a Blueprint, Render will automatically use the `server/render.yaml` file.
6. Make sure to whitelist Render's IP addresses (or all IPs) in MongoDB Atlas.

### Frontend (Vercel)
1. Create a new project on [Vercel](https://vercel.com/).
2. Import the repository.
3. Configure the following:
   - **Framework Preset**: Vite
   - **Root Directory**: `client`
4. Add your Environment Variables:
   - `VITE_API_URL` = `https://<your-render-app>.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://<your-render-app>.onrender.com`
5. Deploy. Vercel will use the `client/vercel.json` to handle React Router paths.

---

## Course Outcome Mapping

| Requirement | Implementation |
| :--- | :--- |
| **REST API** | Express router with full CRUD for Auctions, Bids, Notifications. |
| **Database** | MongoDB Atlas with Mongoose schemas (User, Auction, Bid, Notification). |
| **Real-time** | Socket.io integrated for live bid feeds and instant price updates. |
| **Frontend** | React SPA built with Vite, Tailwind CSS, and Context API. |
| **Security** | JWT Auth, bcrypt password hashing, Express Rate Limiter, Helmet. |
| **Deployment** | Configured for Vercel (Frontend) and Render (Backend). |
| **Bonus/PWA** | Custom manifest.json and sw.js implementing a Cache-First shell strategy. |
