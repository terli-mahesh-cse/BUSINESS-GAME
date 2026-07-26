import { useState } from 'react';
import { useSocket } from './hooks/useSocket';
import { useTheme } from './hooks/useTheme';
import { Lobby } from './components/Lobby';
import { BOARD_SPACES } from './game/board';
import { Board } from './components/Board';
import {
  Send,
  LogOut,
  MessageSquare,
  Dices,
  User2,
  Landmark,
  CreditCard,
  RefreshCw,
  Scale,
  Sun,
  Moon
} from 'lucide-react';

function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    room,
    gameState,
    chat,
    error,
    isConnected,
    joinRoom,
    toggleReady,
    updateHouseRules,
    startGame,
    leaveRoom,
    sendChat,
    emitGameAction,
    setError,
  } = useSocket();

  const localPlayerId = localStorage.getItem('business_player_id') || '';

  const [chatInput, setChatInput] = useState('');
  const [showTradeBuilder, setShowTradeBuilder] = useState(false);
  const [tradeReceiverId, setTradeReceiverId] = useState('');
  const [tradeSenderCash, setTradeSenderCash] = useState(0);
  const [tradeReceiverCash, setTradeReceiverCash] = useState(0);
  const [tradeSenderProps, setTradeSenderProps] = useState<number[]>([]);
  const [tradeReceiverProps, setTradeReceiverProps] = useState<number[]>([]);
  const [tradeSenderCards, setTradeSenderCards] = useState(0);
  const [tradeReceiverCards, setTradeReceiverCards] = useState(0);

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (chatInput.trim()) {
      sendChat(chatInput.trim());
      setChatInput('');
    }
  };

  const getSpaceRentEstimate = (position: number): number => {
    if (!gameState) return 0;
    const prop = gameState.properties[position];
    const space = BOARD_SPACES[position];
    if (!prop || !space) return 0;

    if (space.type === 'railroad') {
      const ownerRailroads = Object.values(gameState.properties).filter(
        (p) => p.ownerId === prop.ownerId && BOARD_SPACES[p.spaceIndex].type === 'railroad'
      ).length;
      return [0, 25, 50, 100, 200][ownerRailroads] || 25;
    }

    if (space.type === 'utility') {
      const ownerUtilities = Object.values(gameState.properties).filter(
        (p) => p.ownerId === prop.ownerId && BOARD_SPACES[p.spaceIndex].type === 'utility'
      ).length;
      const mult = ownerUtilities === 2 ? 10 : 4;
      const diceSum = (gameState.dice[0] || 3) + (gameState.dice[1] || 4);
      return diceSum * mult;
    }

    if (space.type === 'street' && (space as any).rentMatrix) {
      const rentMatrix = (space as any).rentMatrix;
      if (prop.hotel) return rentMatrix[5];
      if (prop.houses > 0) return rentMatrix[prop.houses];
      
      const isMonopoly = Object.values(gameState.properties).filter(
        (p) => p.ownerId === prop.ownerId && BOARD_SPACES[p.spaceIndex].colorGroup === space.colorGroup
      ).length === (space.colorGroup === 'brown' || space.colorGroup === 'dark-blue' ? 2 : 3);

      return isMonopoly ? rentMatrix[0] * 2 : rentMatrix[0];
    }

    return 0;
  };

  const handleProposeTrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tradeReceiverId) return;

    emitGameAction('propose_trade', {
      receiverId: tradeReceiverId,
      senderCash: Number(tradeSenderCash),
      receiverCash: Number(tradeReceiverCash),
      senderProperties: tradeSenderProps,
      receiverProperties: tradeReceiverProps,
      senderCards: Number(tradeSenderCards),
      receiverCards: Number(tradeReceiverCards),
    });

    // Reset Builder
    setShowTradeBuilder(false);
    setTradeReceiverId('');
    setTradeSenderCash(0);
    setTradeReceiverCash(0);
    setTradeSenderProps([]);
    setTradeReceiverProps([]);
    setTradeSenderCards(0);
    setTradeReceiverCards(0);
  };

  const toggleSelectProp = (index: number, isSender: boolean) => {
    if (isSender) {
      setTradeSenderProps((prev) =>
        prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
      );
    } else {
      setTradeReceiverProps((prev) =>
        prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
      );
    }
  };

  if (!gameState || gameState.status === 'lobby') {
    return (
      <Lobby
        room={room}
        joinRoom={joinRoom}
        toggleReady={toggleReady}
        updateHouseRules={updateHouseRules}
        startGame={startGame}
        leaveRoom={leaveRoom}
        error={error}
        setError={setError}
      />
    );
  }

  const currentPlayer = gameState.players[gameState.turnPlayerIndex];
  const isMyTurn = currentPlayer && currentPlayer.id === localPlayerId;
  const landedSpace = BOARD_SPACES[currentPlayer?.position || 0];
  const landedProp = gameState.properties[currentPlayer?.position || 0];

  const mySelf = gameState.players.find((p) => p.id === localPlayerId);

  // Group properties by owner
  const myProperties = Object.values(gameState.properties).filter((p) => p.ownerId === localPlayerId);
  const otherPlayers = gameState.players.filter((p) => p.id !== localPlayerId && !p.isBankrupt);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Top Header */}
      <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/50 backdrop-blur px-6 flex items-center justify-between shadow-sm transition-colors">
        <div className="flex items-center space-x-3">
          <span className="text-xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
            BUSINESS GAME
          </span>
          <span className="text-xs bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-mono uppercase font-bold tracking-wider">
            Room: {gameState.roomId}
          </span>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl transition border border-slate-200 dark:border-slate-700 shadow-xs"
            title="Toggle Light/Dark Theme"
          >
            {theme === 'dark' ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-indigo-600" />}
          </button>
          <button
            onClick={() => setShowTradeBuilder(!showTradeBuilder)}
            className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-md shadow-indigo-600/10"
          >
            <RefreshCw size={14} />
            Trade Center
          </button>
          <div className="flex items-center space-x-2 text-xs text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-lg">
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-500 animate-pulse'}`}></span>
            <span>{isConnected ? 'Connected' : 'Offline'}</span>
          </div>
          <button
            onClick={leaveRoom}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition"
            title="Leave Game"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
        
        {/* Left Side: Actions, Properties & Modals Dashboard */}
        <div className="md:col-span-8 p-6 flex flex-col space-y-6 overflow-y-auto bg-slate-100/60 dark:bg-slate-900/10 border-r border-slate-200 dark:border-slate-800 transition-colors">
          
          {/* ==========================================
              REAL-TIME AUCTION HUD
              ========================================== */}
          {gameState.activeAuction && gameState.activeAuction.active && (
            <div className="bg-white dark:bg-amber-950/20 border-2 border-amber-500/40 p-6 rounded-3xl relative overflow-hidden shadow-xl dark:shadow-2xl">
              <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-amber-500"></div>
              <div className="flex justify-between items-start">
                <div>
                  <span className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
                    Property Auction
                  </span>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-slate-200 mt-2">
                    {BOARD_SPACES[gameState.activeAuction.propertyIndex].name}
                  </h2>
                  <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">Starting Price: $1 | Bid increment: +$1 minimum</p>
                </div>
                
                {/* Timer countdown */}
                <div className="bg-slate-50 dark:bg-slate-950 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-center min-w-20 shadow-xs">
                  <span className="text-[10px] font-bold text-slate-500 block uppercase">Time Left</span>
                  <span className={`text-2xl font-black font-mono ${gameState.activeAuction.timer <= 5 ? 'text-red-500 animate-pulse' : 'text-slate-900 dark:text-slate-200'}`}>
                    {gameState.activeAuction.timer}s
                  </span>
                </div>
              </div>

              {/* Bidding Stats */}
              <div className="grid grid-cols-2 gap-4 mt-6 bg-slate-50 dark:bg-slate-950/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-xs">
                <div>
                  <span className="text-xs text-slate-500 block">Highest Bid</span>
                  <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 font-mono">${gameState.activeAuction.highestBid}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Highest Bidder</span>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block mt-1">
                    {gameState.activeAuction.highestBidderId
                      ? gameState.players.find((p) => p.id === gameState.activeAuction!.highestBidderId)?.name
                      : 'No bids yet'}
                  </span>
                </div>
              </div>

              {/* Auction Controls */}
              {mySelf && !mySelf.isBankrupt && gameState.activeAuction.biddersLeft.includes(localPlayerId) ? (
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    onClick={() => emitGameAction('place_bid', { bidAmount: gameState.activeAuction!.highestBid + 10 })}
                    className="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 rounded-xl transition text-sm shadow-md"
                  >
                    Bid +$10
                  </button>
                  <button
                    onClick={() => emitGameAction('place_bid', { bidAmount: gameState.activeAuction!.highestBid + 50 })}
                    className="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 rounded-xl transition text-sm shadow-md"
                  >
                    Bid +$50
                  </button>
                  <button
                    onClick={() => emitGameAction('place_bid', { bidAmount: gameState.activeAuction!.highestBid + 100 })}
                    className="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 rounded-xl transition text-sm shadow-md"
                  >
                    Bid +$100
                  </button>
                  <button
                    onClick={() => emitGameAction('concede_auction')}
                    className="bg-slate-200 dark:bg-slate-850 hover:bg-slate-300 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-400 font-bold px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-800 transition text-sm"
                  >
                    Concede (Fold)
                  </button>
                </div>
              ) : (
                <div className="mt-6 text-center text-xs text-slate-500 py-3 bg-slate-100 dark:bg-slate-950/20 border border-slate-200 dark:border-slate-900 rounded-xl">
                  {mySelf?.isBankrupt ? 'You are Bankrupt.' : 'You have conceded/folded from this auction.'}
                </div>
              )}
            </div>
          )}

          {/* ==========================================
              ACTIVE TRADE OFFER DIALOG
              ========================================== */}
          {gameState.activeTrade && gameState.activeTrade.status === 'pending' && (
            <div className="bg-white dark:bg-slate-900/90 border-2 border-indigo-500/40 p-6 rounded-3xl relative overflow-hidden shadow-xl">
              <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-indigo-500"></div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-200 mb-4 flex items-center gap-2">
                <Scale size={20} className="text-indigo-600 dark:text-indigo-400" />
                Active Trade Offer
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Offered by Sender */}
                <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block mb-2">
                    Offered by {gameState.players.find((p) => p.id === gameState.activeTrade!.senderId)?.name}:
                  </span>
                  <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    <p>Cash: <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">${gameState.activeTrade.senderCash}</span></p>
                    <p>Jail Cards: <span className="font-bold font-mono">{gameState.activeTrade.senderCards}</span></p>
                    <div>
                      <span className="block font-semibold mt-2 mb-1">Properties Offered:</span>
                      {gameState.activeTrade.senderProperties.length === 0 ? (
                        <span className="text-slate-400 italic text-[11px]">None</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {gameState.activeTrade.senderProperties.map((pIdx) => (
                            <span key={pIdx} className="bg-white dark:bg-slate-900 px-2 py-0.5 rounded text-[10px] border border-slate-200 dark:border-slate-800">
                              {BOARD_SPACES[pIdx].name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Offered by Receiver */}
                <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-bold text-purple-600 dark:text-purple-400 block mb-2">
                    Requested from {gameState.players.find((p) => p.id === gameState.activeTrade!.receiverId)?.name}:
                  </span>
                  <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    <p>Cash: <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">${gameState.activeTrade.receiverCash}</span></p>
                    <p>Jail Cards: <span className="font-bold font-mono">{gameState.activeTrade.receiverCards}</span></p>
                    <div>
                      <span className="block font-semibold mt-2 mb-1">Properties Requested:</span>
                      {gameState.activeTrade.receiverProperties.length === 0 ? (
                        <span className="text-slate-400 italic text-[11px]">None</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {gameState.activeTrade.receiverProperties.map((pIdx) => (
                            <span key={pIdx} className="bg-white dark:bg-slate-900 px-2 py-0.5 rounded text-[10px] border border-slate-200 dark:border-slate-800">
                              {BOARD_SPACES[pIdx].name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Trade Resolution Buttons */}
              <div className="mt-6 flex justify-end space-x-3">
                {gameState.activeTrade.receiverId === localPlayerId ? (
                  <>
                    <button
                      onClick={() => emitGameAction('accept_trade')}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2 rounded-xl transition text-sm shadow-md"
                    >
                      Accept Trade
                    </button>
                    <button
                      onClick={() => emitGameAction('reject_trade')}
                      className="bg-red-600 hover:bg-red-500 text-white font-bold px-5 py-2 rounded-xl transition text-sm shadow-md"
                    >
                      Reject Trade
                    </button>
                  </>
                ) : gameState.activeTrade.senderId === localPlayerId ? (
                  <button
                    onClick={() => emitGameAction('cancel_trade')}
                    className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-400 font-bold px-5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 transition text-sm"
                  >
                    Cancel Offer
                  </button>
                ) : (
                  <span className="text-xs text-slate-500 italic py-2">Waiting for response...</span>
                )}
              </div>
            </div>
          )}

          {/* ==========================================
              TRADE BUILDER MODAL/TAB
              ========================================== */}
          {showTradeBuilder && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-xl dark:shadow-2xl relative">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-200 mb-4 flex items-center gap-2">
                <RefreshCw size={20} className="text-indigo-600 dark:text-indigo-400" />
                Construct Trade Offer
              </h2>

              <form onSubmit={handleProposeTrade} className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase mb-2">Trade Partner</label>
                  <select
                    value={tradeReceiverId}
                    onChange={(e) => setTradeReceiverId(e.target.value)}
                    required
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2.5 text-slate-900 dark:text-slate-200 text-sm focus:outline-none"
                  >
                    <option value="">Select player to trade with</option>
                    {otherPlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (${p.cash})
                      </option>
                    ))}
                  </select>
                </div>

                {tradeReceiverId && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Send assets */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider pb-1.5 border-b border-slate-200 dark:border-slate-800">
                        You Offer (Your Assets)
                      </h3>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Cash Offered</label>
                        <input
                          type="number"
                          max={mySelf?.cash || 0}
                          min={0}
                          value={tradeSenderCash}
                          onChange={(e) => setTradeSenderCash(Math.max(0, Number(e.target.value)))}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Jail Cards Offered</label>
                        <input
                          type="number"
                          max={mySelf?.getOutOfJailCards || 0}
                          min={0}
                          value={tradeSenderCards}
                          onChange={(e) => setTradeSenderCards(Math.max(0, Number(e.target.value)))}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-2">Properties to Offer</label>
                        <div className="max-h-40 overflow-y-auto space-y-1.5 bg-slate-50 dark:bg-slate-950 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                          {myProperties.length === 0 ? (
                            <span className="text-[10px] text-slate-400 italic block p-2">No unmortgaged properties available</span>
                          ) : (
                            myProperties.map((p) => (
                              <label key={p.spaceIndex} className="flex items-center space-x-2 text-xs text-slate-800 dark:text-slate-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={tradeSenderProps.includes(p.spaceIndex)}
                                  onChange={() => toggleSelectProp(p.spaceIndex, true)}
                                  className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-800 text-indigo-600"
                                />
                                <span>{BOARD_SPACES[p.spaceIndex].name}</span>
                              </label>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Receive assets */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider pb-1.5 border-b border-slate-200 dark:border-slate-800">
                        You Request (Their Assets)
                      </h3>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Cash Requested</label>
                        <input
                          type="number"
                          max={gameState.players.find((p) => p.id === tradeReceiverId)?.cash || 9999}
                          min={0}
                          value={tradeReceiverCash}
                          onChange={(e) => setTradeReceiverCash(Math.max(0, Number(e.target.value)))}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Jail Cards Requested</label>
                        <input
                          type="number"
                          max={gameState.players.find((p) => p.id === tradeReceiverId)?.getOutOfJailCards || 0}
                          min={0}
                          value={tradeReceiverCards}
                          onChange={(e) => setTradeReceiverCards(Math.max(0, Number(e.target.value)))}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-2">Properties to Request</label>
                        <div className="max-h-40 overflow-y-auto space-y-1.5 bg-slate-50 dark:bg-slate-950 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                          {Object.values(gameState.properties).filter((p) => p.ownerId === tradeReceiverId).length === 0 ? (
                            <span className="text-[10px] text-slate-400 italic block p-2">No properties available to request</span>
                          ) : (
                            Object.values(gameState.properties)
                              .filter((p) => p.ownerId === tradeReceiverId)
                              .map((p) => (
                                <label key={p.spaceIndex} className="flex items-center space-x-2 text-xs text-slate-800 dark:text-slate-300 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={tradeReceiverProps.includes(p.spaceIndex)}
                                    onChange={() => toggleSelectProp(p.spaceIndex, false)}
                                    className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-800 text-indigo-600"
                                  />
                                  <span>{BOARD_SPACES[p.spaceIndex].name}</span>
                                </label>
                              ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowTradeBuilder(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!tradeReceiverId}
                    className={`px-5 py-2 text-xs font-bold rounded-lg ${
                      tradeReceiverId
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Send Trade Proposal
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ==========================================
              CORE GAME ENGINE CONTROLS & BOARD
              ========================================== */}
          <div className="flex flex-col xl:flex-row gap-6 items-start justify-center">
            {/* 40-Space Board */}
            <div className="shrink-0 mx-auto xl:mx-0">
              <Board gameState={gameState} />
            </div>

            {/* Actions & Location Details */}
            <div className="flex-1 w-full space-y-6">
              
              {/* Active Turn Actions Card */}
              <div className={`p-6 rounded-3xl glass-panel-glow border text-center transition bg-white/90 dark:bg-slate-900/60 shadow-md ${
                isMyTurn ? 'border-indigo-500/40 active-turn-glow' : 'border-slate-200 dark:border-slate-800'
              }`}>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest block mb-1">
                  {isMyTurn ? 'Your Turn' : `${currentPlayer.name}'s Turn`}
                </span>
                <h2 className="text-xl font-black text-slate-900 dark:text-slate-200 flex items-center justify-center gap-2">
                  <User2 size={20} className="text-indigo-600 dark:text-indigo-400" />
                  {currentPlayer.name}
                </h2>
                
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 dark:bg-slate-950/80 rounded-full border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-600 dark:text-slate-400">
                  <span>Cash:</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold font-mono">${currentPlayer.cash}</span>
                </div>

                {/* Turn Action Buttons */}
                <div className="mt-6">
                  {isMyTurn ? (
                    <div className="space-y-4">
                      {gameState.turnState === 'waiting_for_roll' && (
                        <button
                          onClick={() => emitGameAction('roll_dice')}
                          className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-3.5 rounded-xl transition shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2"
                        >
                          <Dices size={18} />
                          Roll Dice
                        </button>
                      )}

                      {gameState.turnState === 'landed_unowned' && (
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            onClick={() => emitGameAction('buy_property')}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition text-sm shadow-md shadow-emerald-600/20"
                          >
                            Buy (${landedSpace.price})
                          </button>
                          <button
                            onClick={() => emitGameAction('decline_buy_property')}
                            className="bg-slate-200 dark:bg-slate-850 hover:bg-slate-300 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-350 font-bold py-3 rounded-xl border border-slate-300 dark:border-slate-800 transition text-sm"
                          >
                            Auction
                          </button>
                        </div>
                      )}

                      {gameState.turnState === 'landed_owned' && (
                        <button
                          onClick={() => emitGameAction('pay_rent')}
                          className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2 shadow-md shadow-amber-600/20"
                        >
                          <CreditCard size={16} />
                          Pay Rent (${getSpaceRentEstimate(currentPlayer.position)})
                        </button>
                      )}

                      {gameState.turnState === 'tax_payment_choice' && (
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            onClick={() => emitGameAction('pay_tax', { choice: 'flat' })}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition text-xs shadow-md"
                          >
                            $200 Flat Tax
                          </button>
                          <button
                            onClick={() => emitGameAction('pay_tax', { choice: 'percent' })}
                            className="bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl transition text-xs shadow-md"
                          >
                            10% Net Worth
                          </button>
                        </div>
                      )}

                      {gameState.turnState === 'jail_decision' && (
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            onClick={() => emitGameAction('jail_decision', { choice: 'roll' })}
                            className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 transition text-xs"
                          >
                            Roll
                          </button>
                          <button
                            onClick={() => emitGameAction('jail_decision', { choice: 'pay' })}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-lg transition text-xs shadow-md"
                          >
                            Pay $50
                          </button>
                          <button
                            onClick={() => emitGameAction('jail_decision', { choice: 'card' })}
                            disabled={currentPlayer.getOutOfJailCards === 0}
                            className="bg-purple-600 hover:bg-purple-500 text-white disabled:bg-slate-200 dark:disabled:bg-slate-900 disabled:text-slate-400 dark:disabled:text-slate-600 font-bold py-2.5 rounded-lg transition text-xs"
                          >
                            Card ({currentPlayer.getOutOfJailCards})
                          </button>
                        </div>
                      )}

                      {gameState.turnState === 'waiting_end_turn' && (
                        <button
                          onClick={() => emitGameAction('end_turn')}
                          className="w-full bg-slate-800 dark:bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-bold py-3 rounded-xl transition text-sm shadow-md"
                        >
                          End My Turn
                        </button>
                      )}

                      {gameState.turnState === 'bankrupt_pending' && (
                        <div className="space-y-2">
                          <div className="bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-200 text-[10px] px-3 py-2 rounded-xl leading-relaxed text-left">
                            Required cash debt: <span className="font-bold text-red-600 dark:text-red-400">${gameState.bankruptAmount}</span>. Sell houses or mortgage properties to satisfy debt.
                          </div>
                          <button
                            onClick={() => emitGameAction('declare_bankruptcy')}
                            className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-xl transition text-sm shadow-md shadow-red-600/20"
                          >
                            Declare Bankruptcy
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-4 text-xs text-slate-500 animate-pulse font-medium">
                      Waiting for {currentPlayer.name} to act... ({gameState.turnState})
                    </div>
                  )}
                </div>
              </div>

              {/* Board Landed Details Card */}
              <div className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-md">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Current Location</span>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">{landedSpace.name}</h3>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 uppercase font-mono px-2 py-0.5 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded mt-2 inline-block">
                      {landedSpace.type}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                    <Dices size={16} className="text-indigo-600 dark:text-indigo-400" />
                    <div className="flex gap-1 font-bold font-mono text-sm text-slate-800 dark:text-slate-300">
                      <span className="bg-white dark:bg-slate-900 w-6 h-6 flex items-center justify-center rounded border border-slate-200 dark:border-slate-800 shadow-xs">
                        {gameState.dice[0]}
                      </span>
                      <span className="bg-white dark:bg-slate-900 w-6 h-6 flex items-center justify-center rounded border border-slate-200 dark:border-slate-800 shadow-xs">
                        {gameState.dice[1]}
                      </span>
                    </div>
                  </div>
                </div>

                {['street', 'railroad', 'utility'].includes(landedSpace.type) && (
                  <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-850 rounded-xl p-3 mt-4 space-y-2">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">Deed Owner</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-300">
                        {landedProp?.ownerId
                          ? gameState.players.find((p) => p.id === landedProp.ownerId)?.name +
                            (landedProp.isMortgaged ? ' (Mortgaged)' : '')
                          : 'Unowned'}
                      </span>
                    </div>
                    {landedSpace.price && (
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500">Deed Value</span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400 font-mono">${landedSpace.price}</span>
                      </div>
                    )}
                    {landedProp?.ownerId && !landedProp.isMortgaged && (
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500">Rent Due</span>
                        <span className="font-bold text-amber-600 dark:text-amber-500 font-mono">
                          ${getSpaceRentEstimate(currentPlayer.position)}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* ==========================================
              PROPERTY PORTFOLIO HUD (BUILD & MORTGAGES)
              ========================================== */}
          <div className="bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-md">
            <div className="flex items-center space-x-2 mb-4">
              <Landmark className="text-indigo-600 dark:text-indigo-400" size={18} />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-200 uppercase tracking-wider">Your Property Deed Holdings</h3>
            </div>

            {myProperties.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-6 text-center bg-slate-50 dark:bg-slate-950/20 rounded-2xl border border-slate-200 dark:border-slate-850">
                You do not own any properties yet. Land on streets, railroads, or utilities and purchase them.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myProperties.map((p) => {
                  const space = BOARD_SPACES[p.spaceIndex];
                  return (
                    <div key={p.spaceIndex} className="p-4 bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-850 rounded-2xl flex flex-col justify-between shadow-xs">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <span
                            className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded text-white"
                            style={{
                              backgroundColor: (space.colorGroup as string) === 'street' || !space.colorGroup ? '#334155' : 'transparent',
                              borderLeft: space.colorGroup ? `4px solid ${
                                space.colorGroup === 'brown' ? '#78350f' :
                                space.colorGroup === 'light-blue' ? '#0284c7' :
                                space.colorGroup === 'pink' ? '#db2777' :
                                space.colorGroup === 'orange' ? '#ea580c' :
                                space.colorGroup === 'red' ? '#dc2626' :
                                space.colorGroup === 'yellow' ? '#ca8a04' :
                                space.colorGroup === 'green' ? '#059669' :
                                space.colorGroup === 'dark-blue' ? '#1d4ed8' : '#475569'
                              }` : 'none',
                              color: space.colorGroup ? '#1e293b' : '#ffffff',
                              paddingLeft: '6px'
                            }}
                          >
                            {space.colorGroup || 'Asset'}
                          </span>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-200 mt-1">{space.name}</h4>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-mono">
                            {p.hotel ? 'Upgrade: Hotel' : p.houses > 0 ? `Upgrades: ${p.houses} Houses` : 'No house builds'}
                          </span>
                        </div>
                        {p.isMortgaged && (
                          <span className="text-[9px] bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">
                            Mortgaged
                          </span>
                        )}
                      </div>

                      {/* Build & Mortgage Management Buttons */}
                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-200 dark:border-slate-900/60">
                        {space.type === 'street' && (
                          <>
                            <button
                              onClick={() => emitGameAction('build_house', { spaceIndex: p.spaceIndex })}
                              disabled={p.isMortgaged || p.hotel}
                              className="text-[10px] bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-200 dark:disabled:bg-slate-900 disabled:text-slate-400 dark:disabled:text-slate-600 text-white font-bold py-1.5 px-2.5 rounded-lg transition shadow-xs"
                            >
                              + House
                            </button>
                            <button
                              onClick={() => emitGameAction('sell_house', { spaceIndex: p.spaceIndex })}
                              disabled={p.houses === 0}
                              className="text-[10px] bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 disabled:bg-slate-100 dark:disabled:bg-slate-900 text-slate-800 dark:text-slate-300 disabled:text-slate-400 dark:disabled:text-slate-650 font-bold py-1.5 px-2.5 rounded-lg transition border border-slate-300 dark:border-slate-800"
                            >
                              - House
                            </button>
                          </>
                        )}
                        {p.isMortgaged ? (
                          <button
                            onClick={() => emitGameAction('unmortgage_property', { spaceIndex: p.spaceIndex })}
                            className="text-[10px] bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1.5 px-3 rounded-lg transition ml-auto shadow-xs"
                          >
                            Unmortgage
                          </button>
                        ) : (
                          <button
                            onClick={() => emitGameAction('mortgage_property', { spaceIndex: p.spaceIndex })}
                            disabled={p.houses > 0}
                            className="text-[10px] bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 disabled:bg-slate-100 dark:disabled:bg-slate-900 text-slate-800 dark:text-slate-300 disabled:text-slate-400 dark:disabled:text-slate-600 font-bold py-1.5 px-3 rounded-lg transition border border-slate-300 dark:border-slate-800 ml-auto"
                          >
                            Mortgage
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Chat & Log Panel */}
        <div className="md:col-span-4 flex flex-col bg-white/80 dark:bg-slate-900/30 overflow-hidden h-full border-l border-slate-200 dark:border-slate-800 shadow-sm">
          {/* Active Players Stats */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-transparent">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Players</h3>
            <div className="space-y-2">
              {gameState.players.map((p, idx) => {
                const isCurrentTurn = idx === gameState.turnPlayerIndex;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition ${
                      isCurrentTurn
                        ? 'bg-indigo-50 dark:bg-indigo-950/20 border-indigo-500/40 active-turn-glow'
                        : 'bg-white dark:bg-slate-950/40 border-slate-200 dark:border-slate-800/60 shadow-xs'
                    } ${p.isBankrupt ? 'opacity-40 line-through border-slate-300 dark:border-slate-900' : ''}`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <div
                        className="w-3.5 h-3.5 rounded-full border border-white/80 shadow-xs"
                        style={{ backgroundColor: p.color }}
                      ></div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1">
                        {p.name}
                        {p.isJailed && <span className="text-[9px] bg-amber-500/10 text-amber-600 dark:text-amber-500 border border-amber-500/20 px-1 rounded font-bold">Jail</span>}
                      </span>
                      <span className="text-slate-500 text-xs font-mono">({p.token})</span>
                    </div>
                    <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold text-sm">
                      {p.isBankrupt ? 'Bankrupt' : `$${p.cash}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Game Logs */}
          <div className="flex-1 p-4 overflow-y-auto flex flex-col justify-between min-h-0 border-b border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-transparent">
            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Activity Log</h3>
              <div className="space-y-2 font-mono text-xs text-slate-600 dark:text-slate-400">
                {gameState.log.slice(-15).map((logMsg, index) => (
                  <div key={index} className="p-2 bg-slate-50 dark:bg-slate-950/50 rounded-lg border border-slate-200 dark:border-slate-800/40 leading-relaxed shadow-2xs">
                    {logMsg}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Chat Window */}
          <div className="h-64 flex flex-col min-h-0 bg-slate-50/50 dark:bg-transparent">
            <div className="p-3 border-b border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-950/20 flex items-center space-x-2">
              <MessageSquare size={14} className="text-slate-500" />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Room Chat</span>
            </div>
            
            <div className="flex-1 p-3 overflow-y-auto space-y-2.5 min-h-0">
              {chat.length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-600 text-center mt-4">Send a message to start chat...</p>
              ) : (
                chat.map((msg, index) => {
                  const isSelf = msg.senderId === localPlayerId;
                  return (
                    <div key={index} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                      <div className="flex items-center space-x-1.5 mb-0.5">
                        <span className="text-[10px] font-bold text-slate-500">{msg.senderName}</span>
                        <span className="text-[8px] text-slate-400 dark:text-slate-600">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div
                        className={`px-3 py-1.5 rounded-2xl text-xs max-w-[85%] break-words ${
                          isSelf
                            ? 'bg-indigo-600 text-white rounded-tr-none shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700/60 rounded-tl-none shadow-2xs'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendChat} className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex gap-2">
              <input
                type="text"
                maxLength={200}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition shadow-xs"
              >
                <Send size={14} />
              </button>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
}

export default App;
