# Single-Service Deployment Guide (Render / Railway / Heroku)

This application is configured as an **npm Workspaces Monorepo** with automatic sub-package installation. Running `npm install && npm run build` at the root automatically installs dependencies for both the `client` and `server`, builds the React frontend SPA, and compiles the Express backend server into a single production web service.

---

## 🚀 Exact Render Settings

When creating a new **Web Service** on Render, enter the following settings:

| Setting | Value |
| :--- | :--- |
| **Root Directory** | *(Leave blank - project root)* |
| **Environment / Runtime** | `Node` |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm start` |

---

## 🔑 Environment Variables

Configure the following in the **Environment** section on Render / Railway:

| Variable | Required | Description / Example |
| :--- | :--- | :--- |
| `PORT` | Auto | Render automatically sets this (defaults to `10000` or `5000`) |
| `MONGO_URI` | Optional | MongoDB connection string (e.g. `mongodb+srv://...`). If omitted, game automatically uses the in-memory database. |
| `DATABASE_URL` | Optional | PostgreSQL connection string (e.g. `postgres://...`). Alternative to MongoDB. |

---

## 🛠️ How It Works (Single-Process Architecture)

1. **Automatic Dependency Resolution**:
   - The root `package.json` specifies `"workspaces": ["server", "client"]` and a `"postinstall"` hook (`npm install --prefix client && npm install --prefix server`).
   - A single `npm install` command installs all dependencies across the entire monorepo automatically.

2. **Unified Build Order**:
   - `npm run build` executes `npm run build --prefix client` (compiling Vite React SPA to `client/dist`), then `npm run build --prefix server` (compiling TypeScript server to `server/dist`).

3. **Single Express & Socket.IO Server**:
   - `npm start` launches `node server/dist/index.js`.
   - The Express server automatically serves the compiled `client/dist` static assets and handles Socket.IO real-time gameplay on the exact same port (`PORT`).
