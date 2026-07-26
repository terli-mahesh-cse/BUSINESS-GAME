export interface Player {
  id: string;
  name: string;
  token: string;
  color: string;
  position: number;
  cash: number;
  isJailed: boolean;
  jailTurns: number;
  getOutOfJailCards: number;
  isBankrupt: boolean;
}

export interface PropertyState {
  spaceIndex: number;
  ownerId: string | null;
  houses: number;
  hotel: boolean;
  isMortgaged: boolean;
}

export interface AuctionState {
  active: boolean;
  propertyIndex: number;
  highestBid: number;
  highestBidderId: string | null;
  currentBidderIndex: number;
  biddersLeft: string[];
  timer: number;
}

export interface TradeOffer {
  id: string;
  senderId: string;
  receiverId: string;
  senderCash: number;
  receiverCash: number;
  senderProperties: number[];
  receiverProperties: number[];
  senderCards: number;
  receiverCards: number;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface HouseRules {
  freeParkingJackpot: boolean;
  doubleGoMoney: boolean;
  noRentInJail: boolean;
  unlimitedHousing: boolean;
}

export interface GameState {
  roomId: string;
  status: 'lobby' | 'playing' | 'ended';
  players: Player[];
  turnPlayerIndex: number;
  dice: [number, number];
  doublesCount: number;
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
  bankruptDebtorId: string | null;
  bankruptAmount: number;
  winnerId: string | null;
  turnTimerRemaining: number | null;
  turnTimerLimit: number;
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
