import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { GameState, Room } from '../types/game';

export interface ChatMessage {
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [room, setRoom] = useState<Room | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // In dev, Vite config proxies socket.io connections automatically
    const socket = io(window.location.origin, {
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      setError(null);
      
      // Auto-reconnect flow: if a room was previously stored in sessionStorage, try to rejoin
      const savedRoomId = sessionStorage.getItem('business_room_id');
      const savedName = sessionStorage.getItem('business_player_name');
      const savedToken = sessionStorage.getItem('business_player_token');
      const savedColor = sessionStorage.getItem('business_player_color');
      
      if (savedRoomId && savedName) {
        let playerId = localStorage.getItem('business_player_id');
        if (!playerId) {
          playerId = 'usr_' + Math.random().toString(36).substring(2, 9);
          localStorage.setItem('business_player_id', playerId);
        }
        socket.emit('join_room', {
          roomId: savedRoomId,
          playerId,
          name: savedName,
          token: savedToken || 'Car',
          color: savedColor || '#3b82f6',
        });
      }
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('room_update', (updatedRoom: Room) => {
      setRoom(updatedRoom);
      setGameState(updatedRoom.state);
      if (updatedRoom.id) {
        sessionStorage.setItem('business_room_id', updatedRoom.id);
      }
    });

    socket.on('game_start', (state: GameState) => {
      setGameState(state);
    });

    socket.on('state_update', (state: GameState) => {
      setGameState(state);
    });

    socket.on('chat_message', (msg: ChatMessage) => {
      setChat((prev) => [...prev, msg]);
    });

    socket.on('error_message', (msg: string) => {
      setError(msg);
      // If error joining, clear saved room to prevent retry loops
      sessionStorage.removeItem('business_room_id');
    });

    socket.on('rejoin_success', ({ room: updatedRoom }: { room: Room }) => {
      setRoom(updatedRoom);
      setGameState(updatedRoom.state);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const joinRoom = (roomId: string, name: string, token: string, color: string) => {
    let playerId = localStorage.getItem('business_player_id');
    if (!playerId) {
      playerId = 'usr_' + Math.random().toString(36).substring(2, 9);
      localStorage.setItem('business_player_id', playerId);
    }
    
    // Save to session storage for rejoining on page refreshes
    sessionStorage.setItem('business_player_name', name);
    sessionStorage.setItem('business_player_token', token);
    sessionStorage.setItem('business_player_color', color);
    if (roomId) {
      sessionStorage.setItem('business_room_id', roomId);
    }

    socketRef.current?.emit('join_room', {
      roomId,
      playerId,
      name,
      token,
      color,
    });
  };

  const toggleReady = () => {
    socketRef.current?.emit('toggle_ready');
  };

  const updateHouseRules = (rules: any) => {
    socketRef.current?.emit('update_house_rules', rules);
  };

  const startGame = () => {
    socketRef.current?.emit('start_game');
  };

  const sendChat = (text: string) => {
    socketRef.current?.emit('send_chat', text);
  };

  const emitGameAction = (actionType: string, payload: any = {}) => {
    socketRef.current?.emit('game_action', { type: actionType, ...payload });
  };

  const leaveRoom = () => {
    sessionStorage.removeItem('business_room_id');
    sessionStorage.removeItem('business_player_name');
    window.location.reload();
  };

  return {
    socket: socketRef.current,
    isConnected,
    room,
    gameState,
    chat,
    error,
    joinRoom,
    toggleReady,
    updateHouseRules,
    startGame,
    sendChat,
    emitGameAction,
    leaveRoom,
    setError,
  };
}
