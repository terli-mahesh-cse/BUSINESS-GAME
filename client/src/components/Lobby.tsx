import React, { useState } from 'react';
import { Room } from '../types/game';
import { Copy, Check, Play, User, Users, Shield, MessageCircle, Sun, Moon } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

interface LobbyProps {
  room: Room | null;
  joinRoom: (roomId: string, name: string, token: string, color: string) => void;
  toggleReady: () => void;
  updateHouseRules: (rules: any) => void;
  startGame: () => void;
  leaveRoom: () => void;
  error: string | null;
  setError: (err: string | null) => void;
}

const TOKENS = ['Car', 'Battleship', 'Thimble', 'Top Hat', 'Shoe', 'Iron', 'Cat', 'Train'];
const COLORS = [
  '#ef4444', // Red
  '#3b82f6', // Blue
  '#10b981', // Green
  '#f59e0b', // Yellow
  '#8b5cf6', // Purple
  '#ec4899', // Pink
  '#14b8a6', // Teal
  '#f97316', // Orange
];

export const Lobby: React.FC<LobbyProps> = ({
  room,
  joinRoom,
  toggleReady,
  updateHouseRules,
  startGame,
  leaveRoom,
  error,
  setError,
}) => {
  const { theme, toggleTheme } = useTheme();
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return (urlParams.get('code') || urlParams.get('room') || '').toUpperCase();
  });
  const [selectedToken, setSelectedToken] = useState('Car');
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [copied, setCopied] = useState(false);

  const localPlayerId = localStorage.getItem('business_player_id') || '';

  const handleCopyCode = () => {
    if (room?.id) {
      navigator.clipboard.writeText(room.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleWhatsAppInvite = () => {
    if (!room?.id) return;
    const joinUrl = `${window.location.origin}/?code=${room.id}`;
    const text = `Join my Business game! 🎲 Room code: ${room.id}\nClick to join: ${joinUrl}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleSubmitJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a nickname.');
      return;
    }
    joinRoom(roomCode, name.trim(), selectedToken, selectedColor);
  };

  // If not in a room, render the join/create form
  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
        <div className="max-w-md w-full glass-panel-glow rounded-3xl p-8 shadow-2xl relative overflow-hidden bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
          
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 dark:from-indigo-400 dark:via-purple-400 dark:to-pink-400 bg-clip-text text-transparent">
                BUSINESS
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">Real-Time Multiplayer Property Trading</p>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2.5 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl transition border border-slate-200 dark:border-slate-700"
              title="Toggle Theme"
            >
              {theme === 'dark' ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-indigo-600" />}
            </button>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-200 text-sm px-4 py-3 rounded-xl mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmitJoin} className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-2">Nickname</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 dark:text-slate-500">
                  <User size={18} />
                </span>
                <input
                  type="text"
                  maxLength={15}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700/50 rounded-xl py-3 pl-10 pr-4 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-2">Room Code (Leave empty to host)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 dark:text-slate-500">
                  <Users size={18} />
                </span>
                <input
                  type="text"
                  maxLength={6}
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="CREATE NEW ROOM"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700/50 rounded-xl py-3 pl-10 pr-4 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-semibold tracking-widest"
                />
              </div>
            </div>

            {/* Token Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-2">Choose Token</label>
              <div className="grid grid-cols-4 gap-2">
                {TOKENS.map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => setSelectedToken(token)}
                    className={`py-2 px-1 text-xs font-bold rounded-lg border transition ${
                      selectedToken === token
                        ? 'bg-indigo-600 border-indigo-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    {token}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-2">Player Color</label>
              <div className="flex items-center space-x-3 bg-slate-100 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700/30">
                {COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className="w-8 h-8 rounded-full border-2 transition transform hover:scale-110 flex items-center justify-center"
                    style={{
                      backgroundColor: color,
                      borderColor: selectedColor === color ? '#ffffff' : 'transparent',
                    }}
                  >
                    {selectedColor === color && <Check size={14} className="text-white" />}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-3.5 rounded-xl transition shadow-lg hover:shadow-indigo-500/20"
            >
              {roomCode ? 'Join Room' : 'Host Room'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Inside a Room (Lobby Waiting Screen)
  const isHost = room.hostId === localPlayerId;
  const selfPlayer = room.players.find((p) => p.id === localPlayerId);
  const everyoneReady = room.players.every((p) => p.isReady);
  const canStart = everyoneReady && room.players.length >= 2;

  const activeRules = room.state?.houseRules || {
    freeParkingJackpot: false,
    doubleGoMoney: false,
    noRentInJail: false,
    unlimitedHousing: false,
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 gap-8">
        
        {/* Lobby Info & Players List */}
        <div className="md:col-span-7 glass-panel-glow rounded-3xl p-8 relative overflow-hidden flex flex-col justify-between bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>

          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tracking-widest uppercase">Waiting Room</h2>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">BUSINESS Lobby</h1>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-700 transition"
                  title="Toggle Theme"
                >
                  {theme === 'dark' ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-indigo-600" />}
                </button>
                <button
                  onClick={leaveRoom}
                  className="text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 transition"
                >
                  Leave
                </button>
              </div>
            </div>

            {/* Room Code Callout */}
            <div className="bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between mb-6">
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Share Room Code</p>
                <p className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-wider font-mono">{room.id}</p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleWhatsAppInvite}
                  className="px-3.5 py-2.5 bg-emerald-600/10 dark:bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:text-white rounded-xl transition flex items-center gap-2 text-xs font-bold shadow-md"
                  title="Invite via WhatsApp"
                >
                  <MessageCircle size={18} />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="p-3 bg-slate-200 dark:bg-slate-800 hover:bg-indigo-600 rounded-xl text-slate-700 dark:text-slate-300 hover:text-white transition flex items-center"
                  title="Copy Code"
                >
                  {copied ? <Check size={18} /> : <Copy size={18} />}
                </button>
              </div>
            </div>

            {/* Players in Lobby */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Connected Players ({room.players.length} / 8)
              </h3>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {room.players.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-slate-100/60 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className="w-4 h-4 rounded-full border border-white/50 shadow-sm"
                        style={{ backgroundColor: p.color }}
                      ></div>
                      <span className="font-semibold text-slate-900 dark:text-slate-200 text-sm">
                        {p.name} {p.id === room.hostId && <span className="text-[10px] text-amber-500 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded font-bold uppercase ml-1">Host</span>}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">({p.token})</span>
                    </div>

                    <div>
                      {p.isReady ? (
                        <span className="text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-bold px-2.5 py-1 rounded-full">
                          Ready
                        </span>
                      ) : (
                        <span className="text-xs bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold px-2.5 py-1 rounded-full">
                          Waiting...
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Action Footer Button */}
          <div className="mt-8">
            {isHost ? (
              <button
                onClick={startGame}
                disabled={!canStart}
                className={`w-full py-4 rounded-2xl font-black text-sm uppercase tracking-wider transition flex items-center justify-center gap-2 ${
                  canStart
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-600/20'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed border border-slate-300 dark:border-slate-700'
                }`}
              >
                <Play size={18} />
                {canStart ? 'Start Business Game' : 'Waiting for players to ready up (2+ min)'}
              </button>
            ) : (
              <button
                onClick={toggleReady}
                className={`w-full py-4 rounded-2xl font-black text-sm uppercase tracking-wider transition ${
                  selfPlayer?.isReady
                    ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-600/20'
                    : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg'
                }`}
              >
                {selfPlayer?.isReady ? 'Cancel Ready' : 'I am Ready!'}
              </button>
            )}
          </div>
        </div>

        {/* House Rules Configuration Card */}
        <div className="md:col-span-5 bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-indigo-600 dark:text-indigo-400 mb-2">
              <Shield size={18} />
              <h3 className="text-sm font-bold uppercase tracking-wider">House Rules Config</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              {isHost ? 'Toggle official Monopoly rule variants for this match.' : 'Host configured match rule variants:'}
            </p>

            <div className="space-y-4">
              <label className="flex items-start space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={activeRules.freeParkingJackpot}
                  onChange={(e) =>
                    updateHouseRules({ ...activeRules, freeParkingJackpot: e.target.checked })
                  }
                  className="mt-1 rounded bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-800 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-200 block">Free Parking Jackpot</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal block">
                    All tax payments and chance fines accumulate in Free Parking pot.
                  </span>
                </div>
              </label>

              <label className="flex items-start space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={activeRules.doubleGoMoney}
                  onChange={(e) =>
                    updateHouseRules({ ...activeRules, doubleGoMoney: e.target.checked })
                  }
                  className="mt-1 rounded bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-800 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-200 block">Double GO Money ($400)</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal block">
                    Landing directly on GO awards $400 instead of standard $200.
                  </span>
                </div>
              </label>

              <label className="flex items-start space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={activeRules.noRentInJail}
                  onChange={(e) =>
                    updateHouseRules({ ...activeRules, noRentInJail: e.target.checked })
                  }
                  className="mt-1 rounded bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-800 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-200 block">No Rent While in Jail</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal block">
                    Players in jail cannot collect rent from opposing players landing on their deeds.
                  </span>
                </div>
              </label>

              <label className="flex items-start space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={activeRules.unlimitedHousing}
                  onChange={(e) =>
                    updateHouseRules({ ...activeRules, unlimitedHousing: e.target.checked })
                  }
                  className="mt-1 rounded bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-800 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-200 block">Unlimited Bank Housing</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal block">
                    Disables 32 house / 12 hotel bank scarcity cap auctions.
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-center">
            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
              Server Authoritative Rule Validation Active
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};
