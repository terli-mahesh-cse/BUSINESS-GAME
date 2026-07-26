import express from 'express';
import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { getDatabaseService } from './db/database';
import { GameEngine } from './game/engine';
import { BOARD_SPACES } from './game/board';
import { Room, GameState, Player } from './types/game';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Serve static React client files in single-service deployments
const clientDistPath = path.resolve(process.cwd(), 'client/dist');
if (fs.existsSync(clientDistPath)) {
  console.log(`Serving static client bundle from: ${clientDistPath}`);
  app.use(express.static(clientDistPath));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const db = getDatabaseService();

// Map to track active intervals for room auctions
const roomIntervals = new Map<string, NodeJS.Timeout>();

// Run real-time auction countdown
function startAuctionTimer(roomId: string) {
  if (roomIntervals.has(roomId)) return;

  const interval = setInterval(async () => {
    try {
      const room = await db.getRoom(roomId);
      if (!room || !room.state || !room.state.activeAuction || !room.state.activeAuction.active) {
        clearInterval(interval);
        roomIntervals.delete(roomId);
        return;
      }

      const auction = room.state.activeAuction;
      auction.timer--;

      const hasWinner = auction.biddersLeft.length === 1 && auction.highestBidderId;
      const noBidders = auction.biddersLeft.length === 0;

      if (auction.timer <= 0 || hasWinner || noBidders) {
        clearInterval(interval);
        roomIntervals.delete(roomId);

        if (auction.highestBidderId) {
          const winner = room.state.players.find((p) => p.id === auction.highestBidderId);
          const prop = room.state.properties[auction.propertyIndex];
          const space = BOARD_SPACES[auction.propertyIndex];

          if (winner && prop && space) {
            winner.cash -= auction.highestBid;
            prop.ownerId = winner.id;
            room.state.log.push(
              `🔨 Auction resolved! ${winner.name} won ${space.name} for $${auction.highestBid}.`
            );
          }
        } else {
          room.state.log.push(
            `🔨 Auction for ${BOARD_SPACES[auction.propertyIndex].name} ended with no bids.`
          );
        }

        room.state.activeAuction = null;
        if (room.state.turnState === 'auction') {
          room.state.turnState = 'waiting_end_turn';
        }

        await db.saveRoom(room);
        io.to(roomId).emit('state_update', room.state);
      } else {
        await db.saveRoom(room);
        io.to(roomId).emit('state_update', room.state);
      }
    } catch (err) {
      console.error(`Auction timer error on room ${roomId}:`, err);
      clearInterval(interval);
      roomIntervals.delete(roomId);
    }
  }, 1000);

  roomIntervals.set(roomId, interval);
}

// Map to track which socket corresponds to which player in a room
const socketToPlayer = new Map<string, { roomId: string; playerId: string }>();

// Map to track active sockets for players in a room (for reconnection)
const playerSockets = new Map<string, string>(); // 'roomId:playerId' -> socketId

// Helper to generate a room code
function generateRoomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

io.on('connection', (socket: Socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // 1. Create or Join Room
  socket.on('join_room', async ({ roomId, playerId, name, token, color }) => {
    try {
      let isHost = false;
      let targetRoomId = roomId ? roomId.toUpperCase() : '';

      // Generate a new room if none provided
      if (!targetRoomId) {
        targetRoomId = generateRoomCode();
        isHost = true;
      }

      let room = await db.getRoom(targetRoomId);

      // If room didn't exist, create it as the host
      if (!room) {
        room = {
          id: targetRoomId,
          hostId: playerId,
          players: [],
          state: null,
        };
        isHost = true;
      }

      // Check if game is in progress
      if (room.state && room.state.status !== 'lobby') {
        // RECONNECTION check
        const playerInGame = room.state.players.find((p) => p.id === playerId);
        if (playerInGame) {
          console.log(`Player ${name} (${playerId}) rejoining active game in room ${targetRoomId}`);
          
          // Link socket
          socket.join(targetRoomId);
          socketToPlayer.set(socket.id, { roomId: targetRoomId, playerId });
          playerSockets.set(`${targetRoomId}:${playerId}`, socket.id);

          // Return latest state to rejoining player
          socket.emit('rejoin_success', {
            room,
            isHost: room.hostId === playerId,
          });

          // Log and notify others
          room.state.log.push(`${playerInGame.name} has reconnected.`);
          await db.saveRoom(room);
          io.to(targetRoomId).emit('state_update', room.state);
          return;
        } else {
          socket.emit('error_message', 'Game is already in progress in this room.');
          return;
        }
      }

      // Lobby stage - handle joins
      if (room.players.length >= 8) {
        socket.emit('error_message', 'Room is full (maximum 8 players).');
        return;
      }

      // If this playerId is already in the lobby, update their details
      const existingLobbyIndex = room.players.findIndex((p) => p.id === playerId);
      if (existingLobbyIndex !== -1) {
        room.players[existingLobbyIndex] = {
          id: playerId,
          name,
          token,
          color,
          isReady: isHost ? true : room.players[existingLobbyIndex].isReady, // Host is always ready
        };
      } else {
        room.players.push({
          id: playerId,
          name,
          token,
          color,
          isReady: isHost, // Host is ready by default
        });
      }

      // Make sure room has a host
      if (!room.hostId || room.players.length === 1) {
        room.hostId = playerId;
        room.players[0].isReady = true;
      }

      // Save room and join Socket.IO room
      socket.join(targetRoomId);
      socketToPlayer.set(socket.id, { roomId: targetRoomId, playerId });
      playerSockets.set(`${targetRoomId}:${playerId}`, socket.id);

      await db.saveRoom(room);

      console.log(`Player ${name} joined lobby room ${targetRoomId}`);
      io.to(targetRoomId).emit('room_update', room);

    } catch (err: any) {
      console.error('join_room error:', err);
      socket.emit('error_message', 'Failed to join room.');
    }
  });

  // 2. Toggle Ready Status
  socket.on('toggle_ready', async () => {
    const session = socketToPlayer.get(socket.id);
    if (!session) return;
    const { roomId, playerId } = session;

    try {
      const room = await db.getRoom(roomId);
      if (!room || (room.state && room.state.status !== 'lobby')) return;

      const player = room.players.find((p) => p.id === playerId);
      if (player && player.id !== room.hostId) {
        player.isReady = !player.isReady;
        await db.saveRoom(room);
        io.to(roomId).emit('room_update', room);
      }
    } catch (err) {
      console.error('toggle_ready error:', err);
    }
  });

  // 3. Update House Rules
  socket.on('update_house_rules', async (rules) => {
    const session = socketToPlayer.get(socket.id);
    if (!session) return;
    const { roomId, playerId } = session;

    try {
      const room = await db.getRoom(roomId);
      if (!room || room.hostId !== playerId || (room.state && room.state.status !== 'lobby')) return;

      if (!room.state) {
        room.state = { houseRules: rules } as any;
      } else {
        room.state.houseRules = rules;
      }

      await db.saveRoom(room);
      io.to(roomId).emit('room_update', room);
    } catch (err) {
      console.error('update_house_rules error:', err);
    }
  });

  // 4. Start Game
  socket.on('start_game', async () => {
    const session = socketToPlayer.get(socket.id);
    if (!session) return;
    const { roomId, playerId } = session;

    try {
      const room = await db.getRoom(roomId);
      if (!room || room.hostId !== playerId) return;

      // Verify all players are ready
      const allReady = room.players.every((p) => p.isReady);
      if (!allReady) {
        socket.emit('error_message', 'All players must be ready to start.');
        return;
      }

      if (room.players.length < 2) {
        socket.emit('error_message', 'A minimum of 2 players is required.');
        return;
      }

      // Initialize the authoritative state
      const initialRules = room.state?.houseRules || {
        freeParkingJackpot: false,
        doubleGoMoney: false,
        noRentInJail: false,
        unlimitedHousing: false,
      };

      room.state = GameEngine.initializeGame(room);
      room.state.houseRules = initialRules;

      await db.saveRoom(room);
      io.to(roomId).emit('game_start', room.state);

    } catch (err) {
      console.error('start_game error:', err);
      socket.emit('error_message', 'Failed to start game.');
    }
  });

  // 5. In-game Action Handler
  socket.on('game_action', async (action) => {
    const session = socketToPlayer.get(socket.id);
    if (!session) return;
    const { roomId, playerId } = session;

    try {
      const room = await db.getRoom(roomId);
      if (!room || !room.state || room.state.status !== 'playing') return;

      room.state = GameEngine.handleAction(room.state, playerId, action);
      await db.saveRoom(room);
      io.to(roomId).emit('state_update', room.state);

      // Start auction countdown if active
      if (room.state.activeAuction && room.state.activeAuction.active) {
        startAuctionTimer(roomId);
      }
    } catch (err) {
      console.error('game_action error:', err);
    }
  });

  // 6. In-game Chat Messages
  socket.on('send_chat', async (messageText: string) => {
    const session = socketToPlayer.get(socket.id);
    if (!session) return;
    const { roomId, playerId } = session;

    try {
      const room = await db.getRoom(roomId);
      if (!room) return;

      const player = room.players.find((p) => p.id === playerId);
      const name = player ? player.name : 'Spectator';

      io.to(roomId).emit('chat_message', {
        senderId: playerId,
        senderName: name,
        text: messageText,
        timestamp: Date.now(),
      });
    } catch (err) {
      console.error('send_chat error:', err);
    }
  });

  // 6. Handle Disconnection
  socket.on('disconnect', async () => {
    console.log(`Socket disconnected: ${socket.id}`);
    const session = socketToPlayer.get(socket.id);
    if (!session) return;
    const { roomId, playerId } = session;

    try {
      // Clean up mapping
      socketToPlayer.delete(socket.id);
      if (playerSockets.get(`${roomId}:${playerId}`) === socket.id) {
        playerSockets.delete(`${roomId}:${playerId}`);
      }

      const room = await db.getRoom(roomId);
      if (!room) return;

      // In lobby mode, remove the player if they disconnect
      if (!room.state || room.state.status === 'lobby') {
        room.players = room.players.filter((p) => p.id !== playerId);

        // If host disconnected, assign a new host
        if (room.hostId === playerId && room.players.length > 0) {
          room.hostId = room.players[0].id;
          room.players[0].isReady = true; // Host ready
        }

        if (room.players.length === 0) {
          await db.deleteRoom(roomId);
          console.log(`Deleted empty room lobby: ${roomId}`);
        } else {
          await db.saveRoom(room);
          io.to(roomId).emit('room_update', room);
        }
      } else {
        // During active gameplay, do not delete them from players list so they can reconnect
        console.log(`Player ${playerId} disconnected from active room ${roomId}. Waiting for reconnect.`);
        room.state.log.push(`${room.state.players.find(p => p.id === playerId)?.name || 'A player'} has disconnected.`);
        await db.saveRoom(room);
        io.to(roomId).emit('state_update', room.state);
      }
    } catch (err) {
      console.error('disconnect handler error:', err);
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
