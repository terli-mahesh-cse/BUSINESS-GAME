import React from 'react';
import { GameState, Player } from '../types/game';
import { BOARD_SPACES, BoardSpace } from '../game/board';
import {
  ArrowUpRight,
  Lock,
  Car,
  ShieldAlert,
  Train,
  Zap,
  Droplet,
  HelpCircle,
  Package,
  Banknote,
  Gem,
  Home,
  Building2
} from 'lucide-react';

interface BoardProps {
  gameState: GameState;
  onSpaceClick?: (spaceIndex: number) => void;
}

export function getBoardCoordinates(index: number): { row: number; col: number } {
  if (index === 20) return { row: 1, col: 1 };
  if (index === 30) return { row: 1, col: 11 };
  if (index === 10) return { row: 11, col: 1 };
  if (index === 0) return { row: 11, col: 11 };

  if (index > 20 && index < 30) {
    return { row: 1, col: index - 19 };
  }
  if (index > 0 && index < 10) {
    return { row: 11, col: 11 - index };
  }
  if (index > 10 && index < 20) {
    return { row: 21 - index, col: 1 };
  }
  if (index > 30 && index < 40) {
    return { row: index - 29, col: 11 };
  }
  return { row: 1, col: 1 };
}

export const Board: React.FC<BoardProps> = ({ gameState, onSpaceClick }) => {
  const getPlayersOnSpace = (spaceIndex: number): Player[] => {
    return gameState.players.filter((p) => p.position === spaceIndex && !p.isBankrupt);
  };

  const getSpaceColorHex = (colorGroup?: string): string => {
    switch (colorGroup) {
      case 'brown': return '#92400e'; // Amber 800
      case 'light-blue': return '#0284c7'; // Sky 600
      case 'pink': return '#db2777'; // Pink 600
      case 'orange': return '#ea580c'; // Orange 600
      case 'red': return '#dc2626'; // Red 600
      case 'yellow': return '#ca8a04'; // Yellow 600
      case 'green': return '#059669'; // Emerald 600
      case 'dark-blue': return '#1d4ed8'; // Blue 700
      default: return '#64748b';
    }
  };

  // Render appropriate Lucide-React icon for non-street spaces with light/dark contrast
  const renderSpaceIcon = (space: BoardSpace) => {
    switch (space.type) {
      case 'go':
        return <ArrowUpRight className="text-red-600 dark:text-red-500 stroke-[3]" size={22} />;
      case 'jail':
        return <Lock className="text-amber-600 dark:text-amber-400" size={18} />;
      case 'free-parking':
        return <Car className="text-emerald-600 dark:text-emerald-400" size={18} />;
      case 'go-to-jail':
        return <ShieldAlert className="text-red-600 dark:text-red-400 animate-pulse" size={20} />;
      case 'railroad':
        return <Train className="text-slate-700 dark:text-slate-300" size={15} />;
      case 'utility':
        if (space.index === 12) {
          return <Zap className="text-amber-600 dark:text-amber-400 fill-amber-500/20" size={15} />;
        }
        return <Droplet className="text-sky-600 dark:text-sky-400 fill-sky-500/20" size={15} />;
      case 'chance':
        return <HelpCircle className="text-orange-600 dark:text-orange-400" size={16} />;
      case 'community-chest':
        return <Package className="text-amber-600 dark:text-amber-400" size={16} />;
      case 'tax':
        if (space.index === 4) {
          return <Banknote className="text-emerald-600 dark:text-emerald-400" size={15} />;
        }
        return <Gem className="text-purple-600 dark:text-purple-400" size={15} />;
      default:
        return null;
    }
  };

  // Compute color bar orientation based on which side of the board the tile lives
  const renderColorBar = (space: BoardSpace) => {
    if (space.type !== 'street' || !space.colorGroup) return null;
    const color = getSpaceColorHex(space.colorGroup);
    const idx = space.index;

    // Bottom Edge (spaces 1-9): Bar is at TOP of space
    if (idx > 0 && idx < 10) {
      return (
        <div
          className="absolute top-0 left-0 right-0 h-2.5 rounded-t-sm shadow-sm"
          style={{ backgroundColor: color }}
        />
      );
    }
    // Left Edge (spaces 11-19): Bar is at RIGHT of space
    if (idx > 10 && idx < 20) {
      return (
        <div
          className="absolute top-0 bottom-0 right-0 w-2.5 rounded-r-sm shadow-sm"
          style={{ backgroundColor: color }}
        />
      );
    }
    // Top Edge (spaces 21-29): Bar is at BOTTOM of space
    if (idx > 20 && idx < 30) {
      return (
        <div
          className="absolute bottom-0 left-0 right-0 h-2.5 rounded-b-sm shadow-sm"
          style={{ backgroundColor: color }}
        />
      );
    }
    // Right Edge (spaces 31-39): Bar is at LEFT of space
    if (idx > 30 && idx < 40) {
      return (
        <div
          className="absolute top-0 bottom-0 left-0 w-2.5 rounded-l-sm shadow-sm"
          style={{ backgroundColor: color }}
        />
      );
    }
    return null;
  };

  return (
    <div className="w-full max-w-[650px] aspect-square bg-white dark:bg-slate-950 p-2.5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl dark:shadow-2xl relative select-none transition-colors">
      
      {/* 11x11 Grid Layout */}
      <div className="w-full h-full grid grid-cols-11 grid-rows-11 gap-0.5 bg-slate-250 dark:bg-slate-900 rounded-2xl overflow-hidden relative">
        
        {BOARD_SPACES.map((space) => {
          const coords = getBoardCoordinates(space.index);
          const propState = gameState.properties[space.index];
          const playersOnSpace = getPlayersOnSpace(space.index);
          const isCorner = [0, 10, 20, 30].includes(space.index);
          
          let ownerColor = 'transparent';
          if (propState && propState.ownerId) {
            const owner = gameState.players.find((p) => p.id === propState.ownerId);
            if (owner) ownerColor = owner.color;
          }

          return (
            <div
              key={space.index}
              onClick={() => onSpaceClick && onSpaceClick(space.index)}
              style={{
                gridRow: coords.row,
                gridColumn: coords.col,
                borderColor: ownerColor !== 'transparent' ? ownerColor : undefined,
                boxShadow: ownerColor !== 'transparent' ? `0 0 0 1.5px ${ownerColor}, inset 0 0 12px ${ownerColor}40` : undefined,
              }}
              className={`relative flex flex-col justify-between items-center p-1 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900/80 border ${
                ownerColor !== 'transparent' ? 'border-2' : 'border-slate-200/80 dark:border-slate-800/40'
              } transition cursor-pointer overflow-hidden ${
                isCorner ? 'bg-slate-50 dark:bg-slate-900/90' : ''
              }`}
            >
              {/* Edge-Oriented Solid Color Header */}
              {renderColorBar(space)}

              {/* Top / Center Space Visual Content */}
              <div className="flex-1 flex flex-col items-center justify-center text-center p-0.5 w-full min-h-0 relative z-10 my-auto">
                
                {/* Special Icon */}
                {renderSpaceIcon(space) && (
                  <div className="mb-0.5 shrink-0 flex items-center justify-center">
                    {renderSpaceIcon(space)}
                  </div>
                )}

                {/* Space Title */}
                <span
                  style={{ fontSize: isCorner ? '8.5px' : '6.5px' }}
                  className={`block leading-tight text-slate-900 dark:text-slate-300 font-bold tracking-tight max-w-[50px] ${
                    isCorner ? 'text-indigo-600 dark:text-indigo-300 font-black uppercase' : ''
                  }`}
                >
                  {space.name
                    .replace(' Avenue', '')
                    .replace(' Place', '')
                    .replace(' Railroad', '')
                    .replace('In Jail / ', '')}
                </span>

                {/* Price tag */}
                {!isCorner && space.price && !propState?.ownerId && (
                  <span className="text-[6px] font-bold text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                    ${space.price}
                  </span>
                )}
              </div>

              {/* Houses / Hotels Visual Indicators */}
              {propState && (propState.houses > 0 || propState.hotel) && (
                <div className="absolute top-1 right-1 flex items-center space-x-0.5 bg-white/95 dark:bg-slate-950/90 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-800 z-20 shadow-sm" title={propState.hotel ? 'Hotel' : `${propState.houses} Houses`}>
                  {propState.hotel ? (
                    <Building2 size={8} className="text-red-600 dark:text-red-500 fill-red-500/30" />
                  ) : (
                    Array.from({ length: propState.houses }).map((_, hIdx) => (
                      <Home key={hIdx} size={6} className="text-emerald-600 dark:text-emerald-400 fill-emerald-500/40" />
                    ))
                  )}
                </div>
              )}

              {/* Mortgaged Flag overlay */}
              {propState?.isMortgaged && (
                <div className="absolute inset-0 bg-red-950/20 backdrop-blur-[0.5px] flex items-center justify-center z-20">
                  <span className="text-[5.5px] bg-red-950 border border-red-500/40 text-red-300 font-extrabold px-1 rounded-sm rotate-12 shadow">
                    MORTGAGED
                  </span>
                </div>
              )}

              {/* Player tokens cluster */}
              {playersOnSpace.length > 0 && (
                <div className="absolute bottom-1 left-0 right-0 flex justify-center items-center flex-wrap gap-0.5 px-0.5 z-30">
                  {playersOnSpace.map((player) => (
                    <div
                      key={player.id}
                      style={{
                        backgroundColor: player.color,
                        boxShadow: `0 0 6px ${player.color}`,
                      }}
                      className="w-3.5 h-3.5 rounded-full border border-white flex items-center justify-center text-[7px] font-black text-white transform hover:scale-125 transition shadow-sm"
                      title={`${player.name} (${player.token})`}
                    >
                      {player.name.substring(0, 2).toUpperCase()}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Center Board Area */}
        <div className="col-start-2 col-end-11 row-start-2 row-end-11 bg-white/90 dark:bg-slate-950 p-4 flex flex-col justify-between items-center relative overflow-hidden transition-colors border border-slate-200/60 dark:border-slate-900">
          <div className="absolute inset-0 opacity-5 bg-[linear-gradient(to_right,#334155_1px,transparent_1px),gradient(to_bottom,#334155_1px,transparent_1px)] bg-[size:12px_20px]"></div>
          
          <div className="text-center mt-4 relative z-10">
            <h1 className="text-3xl font-black tracking-widest bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 dark:from-indigo-400 dark:via-purple-400 dark:to-pink-500 bg-clip-text text-transparent">
              BUSINESS
            </h1>
            <p className="text-[7.5px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mt-0.5">Real-Time Board Game</p>
          </div>

          {gameState.houseRules.freeParkingJackpot && (
            <div className="bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-500/20 rounded-xl px-3.5 py-1.5 text-center relative z-10 shadow-sm">
              <span className="text-[7px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">Free Parking Pot</span>
              <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">${gameState.freeParkingPot}</span>
            </div>
          )}

          <div className="mb-4 text-center relative z-10 max-w-[190px]">
            <p className="text-[8px] text-slate-600 dark:text-slate-400 leading-normal italic">
              Roll dice, acquire color-group monopolies, construct hotels, collect rent, trade assets, and bankrupt your opponents.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};
