# 🎲 Business — Multiplayer Property Trading Game

A full-stack, real-time multiplayer board game inspired by classic property-trading games like Monopoly. Play with 2–8 friends online — buy properties, collect rent, build houses and hotels, trade, and bankrupt your opponents to win.

## 🌐 Live Demo

**Play now:** [https://business-game-3nkh.onrender.com](https://business-game-3nkh.onrender.com)

> ⚠️ Hosted on Render's free tier — the server may take 30–60 seconds to wake up if it's been idle. Just wait for the first load.

## 🎮 How to Play

1. Open the live link above
2. Enter a nickname, pick a token and color
3. **Host a room** (leave the room code blank) or **join** with a friend's room code
4. Share the room code — or hit the **WhatsApp invite** button to send a direct join link
5. Once everyone's in and marked **Ready**, the host clicks **Start Game**
6. Roll, move, buy properties, collect rent, trade, build houses/hotels, and try to be the last player standing!

## ✨ Features

- Real-time multiplayer via WebSockets (Socket.IO)
- Server-authoritative game engine — all rules enforced server-side, no client-side cheating
- Full official rule set: doubles/jail logic, rent tiers, mortgages, auctions, trading, even-build housing rules, bankruptcy routing
- Room-code based lobby system — no account or sign-up needed
- WhatsApp invite links
- Dark mode / light mode toggle
- In-game text chat
- Polished, icon-rich board UI

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript, Tailwind CSS, Vite
- **Backend:** Node.js, Express, Socket.IO
- **Database:** In-memory by default (MongoDB/PostgreSQL optional via env vars)
- **Deployment:** Single-service deploy on Render

## 💻 Run Locally

```bash
git clone https://github.com/terli-mahesh-cse/BUSINESS-GAME.git
cd BUSINESS-GAME
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. Open multiple tabs/incognito windows to test multiplayer locally.

## 🚀 Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full deployment instructions (Render/Railway, single-service setup).

**Quick settings for Render:**
- Build Command: `npm install && npm run build`
- Start Command: `npm start`
- Environment Variables: none required (optional `MONGO_URI` for persistent storage)

## 📋 License

Personal/educational project — not affiliated with Hasbro or the official Monopoly brand.
