export interface Player {
  id: string;
  name: string;
  token: string;
  color: string;
  position: number; // 0-39
  cash: number;
  isJailed: boolean;
  jailTurns: number;
  getOutOfJailCards: number;
  isBankrupt: boolean;
}

export interface PropertyState {
  spaceIndex: number;
  ownerId: string | null;
  houses: number; // 0 to 4
  hotel: boolean;
  isMortgaged: boolean;
}

export interface AuctionState {
  active: boolean;
  propertyIndex: number;
  highestBid: number;
  highestBidderId: string | null;
  currentBidderIndex: number;
  biddersLeft: string[]; // List of playerIds remaining in auction
  timer: number;
}

export interface TradeOffer {
  id: string;
  senderId: string;
  receiverId: string;
  senderCash: number;
  receiverCash: number;
  senderProperties: number[]; // Space indexes
  receiverProperties: number[]; // Space indexes
  senderCards: number; // Count of Jail Cards
  receiverCards: number; // Count of Jail Cards
  status: 'pending' | 'accepted' | 'rejected';
}

export interface HouseRules {
  freeParkingJackpot: boolean; // Tax fees go to Free Parking, landing collects
  doubleGoMoney: boolean; // Landing exactly on GO collects $400
  noRentInJail: boolean; // Cannot collect rent while in jail
  unlimitedHousing: boolean; // Ignore bank house/hotel limits
}

export interface GameState {
  roomId: string;
  status: 'lobby' | 'playing' | 'ended';
  players: Player[];
  turnPlayerIndex: number;
  dice: [number, number];
  doublesCount: number;
  // State machine for what the active player is doing in their turn
  turnState:
    | 'waiting_for_roll'
    | 'rolled'
    | 'landed_unowned'
    | 'landed_owned'
    | 'auction'
    | 'tax_payment_choice'
    | 'jail_decision'
    | 'bankrupt_pending'
    | 'waiting_end_turn';
  properties: { [spaceIndex: number]: PropertyState };
  chanceDeck: number[];
  communityChestDeck: number[];
  chanceDeckIndex: number;
  communityChestDeckIndex: number;
  log: string[];
  houseRules: HouseRules;
  freeParkingPot: number;
  activeAuction: AuctionState | null;
  activeTrade: TradeOffer | null;
  bankruptDebtorId: string | null; // Player ID of creditor, or 'bank'
  bankruptAmount: number;
  winnerId: string | null;
  turnTimerRemaining: number | null;
  turnTimerLimit: number; // 0 for off, otherwise seconds
}

export interface Room {
  id: string;
  hostId: string;
  players: {
    id: string;
    name: string;
    token: string;
    color: string;
    isReady: boolean;
  }[];
  state: GameState | null;
}
