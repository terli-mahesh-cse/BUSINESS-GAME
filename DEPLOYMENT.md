# Single-Service Deployment Guide (Render / Railway / Heroku)

This application is configured to run as a **single Web Service** from a single repository process. The Express server serves both real-time Socket.IO game actions and the compiled React SPA static bundle on the exact same port (`PORT`).

---

## 🚀 Deployment Instructions for Render

### Step 1: Create a New Web Service
1. Log in to [Render Dashboard](https://dashboard.render.com).
2. Click **New +** -> **Web Service**.
3. Connect your GitHub / GitLab repository containing this project.

### Step 2: Configure Service Settings
- **Name**: `business-game` (or your preferred app name)
- **Region**: Choose the closest region to your players
- **Branch**: `main` (or your active default branch)
- **Root Directory**: *(Leave empty - project root)*
- **Runtime**: `Node`
- **Build Command**:
  ```bash
  npm install && npm run build
  ```
- **Start Command**:
  ```bash
  npm start
  ```

### Step 3: Environment Variables
Configure the following in the **Environment** section:

| Variable | Required | Description / Example |
| :--- | :--- | :--- |
| `PORT` | Auto | Render automatically sets this (defaults to `10000` or `5000`) |
| `MONGO_URI` | Optional | MongoDB connection string (e.g. `mongodb+srv://...`). If omitted, game uses in-memory DB. |
| `DATABASE_URL` | Optional | PostgreSQL connection string (e.g. `postgres://...`). Alternative to MongoDB. |

Click **Create Web Service**. Render will automatically build the React client, compile the TypeScript server, and launch the unified application!

---

## ⚡ Deployment Instructions for Railway

1. Log in to [Railway.app](https://railway.app).
2. Click **New Project** -> **Deploy from GitHub repo**.
3. Select your repository.
4. Railway automatically detects Node.js and uses `npm run build` and `npm start`.
5. Add optional environment variables (`MONGO_URI` or `DATABASE_URL`) under **Variables**.

---

## 🛠️ Local Production Verification

To test single-service mode locally before deploying:

1. Build both client and server:
   ```bash
   npm run build
   ```
2. Start the single production process:
   ```bash
   npm start
   ```
3. Open `http://localhost:5000` in your browser. The single Express server will serve the React app and connect Socket.IO on port 5000!
