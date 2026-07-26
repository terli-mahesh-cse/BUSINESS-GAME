import { Room, GameState, Player, PropertyState, TradeOffer, AuctionState } from '../types/game';
import { BOARD_SPACES, CHANCE_CARDS, COMMUNITY_CHEST_CARDS, BoardSpace, Card } from './board';

function shuffle(array: number[]): number[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class GameEngine {
  static initializeGame(room: Room): GameState {
    const players: Player[] = room.players.map((p) => ({
      id: p.id,
      name: p.name,
      token: p.token,
      color: p.color,
      position: 0,
      cash: 1500,
      isJailed: false,
      jailTurns: 0,
      getOutOfJailCards: 0,
      isBankrupt: false,
    }));

    const properties: { [spaceIndex: number]: PropertyState } = {};
    BOARD_SPACES.forEach((space) => {
      if (
        space.type === 'street' ||
        space.type === 'railroad' ||
        space.type === 'utility'
      ) {
        properties[space.index] = {
          spaceIndex: space.index,
          ownerId: null,
          houses: 0,
          hotel: false,
          isMortgaged: false,
        };
      }
    });

    const chanceIndices = shuffle(CHANCE_CARDS.map((_, index) => index));
    const chestIndices = shuffle(COMMUNITY_CHEST_CARDS.map((_, index) => index));

    const activePlayerName = players[0]?.name || 'Unknown';

    const state: GameState = {
      roomId: room.id,
      status: 'playing',
      players,
      turnPlayerIndex: 0,
      dice: [1, 1],
      doublesCount: 0,
      turnState: 'waiting_for_roll',
      properties,
      chanceDeck: chanceIndices,
      communityChestDeck: chestIndices,
      chanceDeckIndex: 0,
      communityChestDeckIndex: 0,
      log: [`Game started! It's ${activePlayerName}'s turn.`],
      houseRules: {
        freeParkingJackpot: false,
        doubleGoMoney: false,
        noRentInJail: false,
        unlimitedHousing: false,
        ...room.state?.houseRules,
      },
      freeParkingPot: 0,
      activeAuction: null,
      activeTrade: null,
      bankruptDebtorId: null,
      bankruptAmount: 0,
      winnerId: null,
      turnTimerRemaining: null,
      turnTimerLimit: 0,
    };

    return state;
  }

  static adjustCash(state: GameState, player: Player, amount: number, debtorId: string | 'bank') {
    if (player.cash + amount >= 0) {
      player.cash += amount;
      if (amount < 0 && debtorId === 'bank' && state.houseRules.freeParkingJackpot) {
        state.freeParkingPot += Math.abs(amount);
      }
      return true;
    } else {
      state.bankruptDebtorId = debtorId;
      state.bankruptAmount = -(player.cash + amount);
      player.cash = 0;
      state.turnState = 'bankrupt_pending';
      state.log.push(
        `${player.name} owes $${state.bankruptAmount} to ${
          debtorId === 'bank' ? 'the bank' : state.players.find((p) => p.id === debtorId)?.name
        } and must raise cash.`
      );
      return false;
    }
  }

  static calculateNetWorth(state: GameState, player: Player): number {
    let worth = player.cash;
    Object.values(state.properties).forEach((prop) => {
      if (prop.ownerId === player.id) {
        const space = BOARD_SPACES[prop.spaceIndex];
        if (space.price) {
          worth += prop.isMortgaged ? space.price / 2 : space.price;
        }
        if (prop.houses > 0 && space.houseCost) {
          worth += prop.houses * space.houseCost;
        }
      }
    });
    worth += player.getOutOfJailCards * 50;
    return worth;
  }

  static hasMonopoly(state: GameState, ownerId: string, group: string): boolean {
    const groupSpaces = BOARD_SPACES.filter((s) => s.colorGroup === group);
    return groupSpaces.every((s) => {
      const prop = state.properties[s.index];
      return prop && prop.ownerId === ownerId && !prop.isMortgaged;
    });
  }

  static calculateRent(state: GameState, spaceIndex: number, utilityRollOverride?: number): number {
    const prop = state.properties[spaceIndex];
    if (!prop || prop.isMortgaged) return 0;

    const space = BOARD_SPACES[spaceIndex];
    const ownerId = prop.ownerId;
    if (!ownerId) return 0;

    const owner = state.players.find((p) => p.id === ownerId);
    if (!owner || owner.isBankrupt) return 0;

    if (owner.isJailed && state.houseRules.noRentInJail) {
      return 0;
    }

    if (space.type === 'street') {
      if (prop.houses > 0) {
        return space.rent ? space.rent[prop.houses] : 0;
      }
      if (space.colorGroup && this.hasMonopoly(state, ownerId, space.colorGroup)) {
        return space.rent ? space.rent[0] * 2 : 0;
      }
      return space.rent ? space.rent[0] : 0;
    }

    if (space.type === 'railroad') {
      const ownedRailroads = BOARD_SPACES.filter(
        (s) => s.type === 'railroad' && state.properties[s.index]?.ownerId === ownerId
      ).length;
      return 25 * Math.pow(2, ownedRailroads - 1);
    }

    if (space.type === 'utility') {
      const ownedUtilities = BOARD_SPACES.filter(
        (s) => s.type === 'utility' && state.properties[s.index]?.ownerId === ownerId
      ).length;
      const diceRollSum = utilityRollOverride || (state.dice[0] + state.dice[1]);
      const multiplier = ownedUtilities === 2 ? 10 : 4;
      return diceRollSum * multiplier;
    }

    return 0;
  }

  static rollAndMove(state: GameState, player: Player) {
    const die1 = Math.floor(Math.random() * 6) + 1;
    const die2 = Math.floor(Math.random() * 6) + 1;
    state.dice = [die1, die2];
    const diceSum = die1 + die2;
    const isDoubles = die1 === die2;

    state.log.push(`${player.name} rolled ${die1} and ${die2} (Total: ${diceSum}).`);

    if (player.isJailed) {
      if (isDoubles) {
        player.isJailed = false;
        player.jailTurns = 0;
        state.log.push(`${player.name} rolled doubles and escaped Jail!`);
        state.doublesCount = 0;
        this.movePlayerTokens(state, player, diceSum);
      } else {
        player.jailTurns++;
        state.log.push(`${player.name} failed to roll doubles (Turn ${player.jailTurns} in Jail).`);
        if (player.jailTurns >= 3) {
          state.log.push(`${player.name} was forced to pay $50 to exit Jail after 3 failed roll attempts.`);
          const paid = this.adjustCash(state, player, -50, 'bank');
          if (paid) {
            player.isJailed = false;
            player.jailTurns = 0;
            state.doublesCount = 0;
            this.movePlayerTokens(state, player, diceSum);
          }
        } else {
          state.turnState = 'waiting_end_turn';
        }
      }
      return;
    }

    if (isDoubles) {
      state.doublesCount++;
      state.log.push(`${player.name} rolled doubles! (Doubles Count: ${state.doublesCount})`);
      if (state.doublesCount === 3) {
        state.log.push(`${player.name} rolled 3 consecutive doubles and is sent directly to Jail!`);
        this.sendToJail(state, player);
        return;
      }
    } else {
      state.doublesCount = 0;
    }

    this.movePlayerTokens(state, player, diceSum);
  }

  static movePlayerTokens(state: GameState, player: Player, steps: number) {
    const oldPosition = player.position;
    player.position = (player.position + steps) % 40;
    state.log.push(`${player.name} moved from ${BOARD_SPACES[oldPosition].name} to ${BOARD_SPACES[player.position].name}.`);

    if (player.position < oldPosition) {
      state.log.push(`${player.name} passed GO and collected $200.`);
      player.cash += 200;
    }

    this.resolveLandedSpace(state, player);
  }

  static resolveLandedSpace(state: GameState, player: Player, forceRentMultiplier: number = 1) {
    const space = BOARD_SPACES[player.position];
    const prop = state.properties[player.position];

    switch (space.type) {
      case 'go':
        if (state.houseRules.doubleGoMoney) {
          state.log.push(`${player.name} landed exactly on GO and collected an extra $200 ($400 total).`);
          player.cash += 200;
        }
        state.turnState = 'waiting_end_turn';
        break;

      case 'street':
      case 'railroad':
      case 'utility':
        if (!prop.ownerId) {
          state.turnState = 'landed_unowned';
        } else if (prop.ownerId === player.id) {
          state.log.push(`${player.name} landed on their own property: ${space.name}.`);
          state.turnState = 'waiting_end_turn';
        } else {
          if (prop.isMortgaged) {
            state.log.push(`${space.name} is mortgaged. No rent collected.`);
            state.turnState = 'waiting_end_turn';
          } else {
            const baseRent = this.calculateRent(state, player.position);
            const finalRent = baseRent * forceRentMultiplier;
            const ownerName = state.players.find((p) => p.id === prop.ownerId)?.name || 'Owner';
            state.log.push(
              `${player.name} landed on ${space.name} owned by ${ownerName}. Rent due: $${finalRent}.`
            );
            state.turnState = 'landed_owned';
          }
        }
        break;

      case 'chance':
        this.drawCard(state, player, 'chance');
        break;

      case 'community-chest':
        this.drawCard(state, player, 'community-chest');
        break;

      case 'tax':
        if (space.index === 4) {
          state.turnState = 'tax_payment_choice';
        } else {
          state.log.push(`${player.name} paid $100 Luxury Tax.`);
          this.adjustCash(state, player, -100, 'bank');
          if (state.turnState !== 'bankrupt_pending') {
            state.turnState = 'waiting_end_turn';
          }
        }
        break;

      case 'jail':
        state.log.push(`${player.name} is Just Visiting jail.`);
        state.turnState = 'waiting_end_turn';
        break;

      case 'free-parking':
        if (state.houseRules.freeParkingJackpot && state.freeParkingPot > 0) {
          state.log.push(
            `${player.name} landed on Free Parking and swept the jackpot of $${state.freeParkingPot}!`
          );
          player.cash += state.freeParkingPot;
          state.freeParkingPot = 0;
        } else {
          state.log.push(`${player.name} landed on Free Parking. Nothing happens.`);
        }
        state.turnState = 'waiting_end_turn';
        break;

      case 'go-to-jail':
        state.log.push(`${player.name} landed on Go To Jail!`);
        this.sendToJail(state, player);
        break;

      default:
        state.turnState = 'waiting_end_turn';
    }
  }

  static sendToJail(state: GameState, player: Player) {
    player.position = 10;
    player.isJailed = true;
    player.jailTurns = 0;
    state.doublesCount = 0;
    state.log.push(`${player.name} was sent directly to Jail.`);
    state.turnState = 'waiting_end_turn';
  }

  static drawCard(state: GameState, player: Player, type: 'chance' | 'community-chest') {
    const isChance = type === 'chance';
    const deck = isChance ? state.chanceDeck : state.communityChestDeck;
    const deckIndex = isChance ? state.chanceDeckIndex : state.communityChestDeckIndex;
    const cards = isChance ? CHANCE_CARDS : COMMUNITY_CHEST_CARDS;

    const cardIndex = deck[deckIndex];
    const card = cards[cardIndex];

    state.log.push(`${player.name} drew a ${type.replace('-', ' ')} card: "${card.text}"`);

    const nextIndex = (deckIndex + 1) % deck.length;
    if (isChance) {
      state.chanceDeckIndex = nextIndex;
    } else {
      state.communityChestDeckIndex = nextIndex;
    }

    this.resolveCard(state, player, card);
  }

  static resolveCard(state: GameState, player: Player, card: Card) {
    switch (card.type) {
      case 'move_to_space':
        if (card.value !== undefined) {
          const target = card.value;
          const oldPos = player.position;
          player.position = target;
          
          state.log.push(`${player.name} was moved to ${BOARD_SPACES[target].name}.`);
          if (target === 0 || (target < oldPos && target !== 10)) {
            state.log.push(`${player.name} passed GO and collected $200.`);
            player.cash += 200;
          }
          this.resolveLandedSpace(state, player);
        }
        break;

      case 'move_nearest_utility': {
        const uTarget = player.position > 12 && player.position < 28 ? 28 : 12;
        const oldPos = player.position;
        player.position = uTarget;
        state.log.push(`${player.name} moved to nearest Utility (${BOARD_SPACES[uTarget].name}).`);
        
        if (uTarget < oldPos) {
          state.log.push(`${player.name} passed GO and collected $200.`);
          player.cash += 200;
        }

        const prop = state.properties[uTarget];
        if (!prop.ownerId) {
          state.turnState = 'landed_unowned';
        } else if (prop.ownerId === player.id) {
          state.turnState = 'waiting_end_turn';
        } else {
          const roll1 = Math.floor(Math.random() * 6) + 1;
          const roll2 = Math.floor(Math.random() * 6) + 1;
          const diceSum = roll1 + roll2;
          const rentDue = diceSum * 10;
          const owner = state.players.find(p => p.id === prop.ownerId);

          state.log.push(
            `Utility is owned by ${owner?.name}. Throwing dice to resolve rent: rolled ${roll1}+${roll2}=${diceSum}. Rent is $${rentDue}.`
          );
          
          state.bankruptDebtorId = prop.ownerId;
          state.bankruptAmount = rentDue;
          state.turnState = 'landed_owned';
        }
        break;
      }

      case 'move_nearest_railroad': {
        const rPos = player.position;
        let rTarget = 5;
        if (rPos > 5 && rPos <= 15) rTarget = 15;
        else if (rPos > 15 && rPos <= 25) rTarget = 25;
        else if (rPos > 25 && rPos <= 35) rTarget = 35;
        else rTarget = 5;

        const oldPos = player.position;
        player.position = rTarget;
        state.log.push(`${player.name} moved to nearest Railroad (${BOARD_SPACES[rTarget].name}).`);
        
        if (rTarget < oldPos) {
          state.log.push(`${player.name} passed GO and collected $200.`);
          player.cash += 200;
        }

        const prop = state.properties[rTarget];
        if (!prop.ownerId) {
          state.turnState = 'landed_unowned';
        } else if (prop.ownerId === player.id) {
          state.turnState = 'waiting_end_turn';
        } else {
          this.resolveLandedSpace(state, player, 2);
        }
        break;
      }

      case 'collect_money':
        if (card.value !== undefined) {
          player.cash += card.value;
          state.log.push(`${player.name} received $${card.value}.`);
          state.turnState = 'waiting_end_turn';
        }
        break;

      case 'pay_money':
        if (card.value !== undefined) {
          this.adjustCash(state, player, -card.value, 'bank');
          if (state.turnState !== 'bankrupt_pending') {
            state.turnState = 'waiting_end_turn';
          }
        }
        break;

      case 'get_out_of_jail_free':
        player.getOutOfJailCards++;
        state.log.push(`${player.name} received a Get Out of Jail Free card.`);
        state.turnState = 'waiting_end_turn';
        break;

      case 'go_to_jail':
        this.sendToJail(state, player);
        break;

      case 'repairs': {
        const costHouse = card.repairHouse || 0;
        const costHotel = card.repairHotel || 0;
        let totalCost = 0;
        let housesCount = 0;
        let hotelsCount = 0;

        Object.values(state.properties).forEach((prop) => {
          if (prop.ownerId === player.id) {
            if (prop.hotel) {
              hotelsCount++;
            } else {
              housesCount += prop.houses;
            }
          }
        });

        totalCost = (housesCount * costHouse) + (hotelsCount * costHotel);
        state.log.push(
          `${player.name} assessed repairs on properties: ${housesCount} houses ($${costHouse} each) and ${hotelsCount} hotels ($${costHotel} each). Total: $${totalCost}.`
        );
        this.adjustCash(state, player, -totalCost, 'bank');
        if (state.turnState !== 'bankrupt_pending') {
          state.turnState = 'waiting_end_turn';
        }
        break;
      }

      case 'pay_each_player':
        if (card.value !== undefined) {
          const val = card.value;
          let totalDue = 0;
          state.players.forEach((p) => {
            if (p.id !== player.id && !p.isBankrupt) {
              totalDue += val;
            }
          });

          const paid = this.adjustCash(state, player, -totalDue, 'bank');
          
          if (paid) {
            state.players.forEach((p) => {
              if (p.id !== player.id && !p.isBankrupt) {
                p.cash += val;
                state.log.push(`${player.name} paid $${val} to ${p.name}.`);
              }
            });
            state.turnState = 'waiting_end_turn';
          }
        }
        break;

      case 'collect_from_each_player':
        if (card.value !== undefined) {
          const val = card.value;
          state.players.forEach((p) => {
            if (p.id !== player.id && !p.isBankrupt) {
              state.log.push(`${p.name} paid $${val} to ${player.name} for birthday fine.`);
              this.adjustCash(state, p, -val, player.id);
            }
          });
          state.turnState = 'waiting_end_turn';
        }
        break;

      case 'go_back_spaces':
        if (card.value !== undefined) {
          const val = card.value;
          player.position = (player.position - val + 40) % 40;
          state.log.push(`${player.name} moved back ${val} spaces to ${BOARD_SPACES[player.position].name}.`);
          this.resolveLandedSpace(state, player);
        }
        break;

      default:
        state.turnState = 'waiting_end_turn';
    }
  }

  /**
   * Counts current houses and hotels active in the game bank
   */
  static countHousingTotals(state: GameState): { houses: number; hotels: number } {
    let houses = 0;
    let hotels = 0;
    Object.values(state.properties).forEach((p) => {
      if (p.hotel) {
        hotels++;
      } else {
        houses += p.houses;
      }
    });
    return { houses, hotels };
  }

  /**
   * Process in-game actions.
   */
  static handleAction(state: GameState, playerId: string, action: { type: string; [key: string]: any }): GameState {
    const activePlayer = state.players[state.turnPlayerIndex];
    const isTurn = activePlayer && activePlayer.id === playerId;

    // Filter properties owned by player
    const getPlayerProperties = (pid: string) => {
      return Object.values(state.properties).filter((p) => p.ownerId === pid);
    };

    switch (action.type) {
      case 'roll_dice':
        if (isTurn && state.turnState === 'waiting_for_roll') {
          this.rollAndMove(state, activePlayer);
        }
        break;

      case 'buy_property':
        if (isTurn && state.turnState === 'landed_unowned') {
          const propIndex = activePlayer.position;
          const space = BOARD_SPACES[propIndex];
          const prop = state.properties[propIndex];
          if (space.price && activePlayer.cash >= space.price) {
            activePlayer.cash -= space.price;
            prop.ownerId = activePlayer.id;
            state.log.push(`${activePlayer.name} purchased ${space.name} for $${space.price}.`);
            state.turnState = 'waiting_end_turn';
          }
        }
        break;

      case 'decline_buy_property':
        if (isTurn && state.turnState === 'landed_unowned') {
          const propIndex = activePlayer.position;
          state.log.push(`${activePlayer.name} declined to buy ${BOARD_SPACES[propIndex].name}. An auction has started!`);
          
          const bidders = state.players.filter((p) => !p.isBankrupt).map((p) => p.id);
          state.activeAuction = {
            active: true,
            propertyIndex: propIndex,
            highestBid: 0,
            highestBidderId: null,
            currentBidderIndex: 0,
            biddersLeft: bidders,
            timer: 15, // seconds for real-time bid timer
          };
          state.turnState = 'auction';
        }
        break;

      case 'pay_rent':
        if (isTurn && state.turnState === 'landed_owned') {
          const spaceIndex = activePlayer.position;
          const prop = state.properties[spaceIndex];
          if (prop && prop.ownerId) {
            // Check if utility roll override was set (Chance Card nearest utility)
            let rent = 0;
            if (state.bankruptAmount > 0 && state.bankruptDebtorId === prop.ownerId) {
              // override is already stored (birthday/birthday card or utility throw)
              rent = state.bankruptAmount;
            } else {
              rent = this.calculateRent(state, spaceIndex);
            }

            const owner = state.players.find((p) => p.id === prop.ownerId);
            if (owner) {
              const paid = this.adjustCash(state, activePlayer, -rent, owner.id);
              if (paid) {
                owner.cash += rent;
                state.log.push(`${activePlayer.name} paid $${rent} rent to ${owner.name}.`);
                state.turnState = 'waiting_end_turn';
                state.bankruptAmount = 0;
                state.bankruptDebtorId = null;
              }
            }
          }
        }
        break;

      case 'pay_tax':
        if (isTurn && state.turnState === 'tax_payment_choice') {
          const choice = action.choice;
          if (choice === 'flat') {
            state.log.push(`${activePlayer.name} paid $200 flat Income Tax.`);
            this.adjustCash(state, activePlayer, -200, 'bank');
          } else {
            const nw = this.calculateNetWorth(state, activePlayer);
            const tax = Math.floor(nw * 0.10);
            state.log.push(
              `${activePlayer.name} paid 10% of Net Worth ($${nw}) as Income Tax: $${tax}.`
            );
            this.adjustCash(state, activePlayer, -tax, 'bank');
          }

          if ((state.turnState as string) !== 'bankrupt_pending') {
            state.turnState = 'waiting_end_turn';
          }
        }
        break;

      case 'jail_decision':
        if (isTurn && state.turnState === 'jail_decision') {
          const choice = action.choice;
          if (choice === 'pay') {
            const paid = this.adjustCash(state, activePlayer, -50, 'bank');
            if (paid) {
              activePlayer.isJailed = false;
              activePlayer.jailTurns = 0;
              state.doublesCount = 0;
              state.turnState = 'waiting_for_roll';
              state.log.push(`${activePlayer.name} paid $50 fine to get out of Jail.`);
            }
          } else if (choice === 'card') {
            if (activePlayer.getOutOfJailCards > 0) {
              activePlayer.getOutOfJailCards--;
              activePlayer.isJailed = false;
              activePlayer.jailTurns = 0;
              state.doublesCount = 0;
              state.turnState = 'waiting_for_roll';
              state.log.push(`${activePlayer.name} used a Get Out of Jail Free card.`);
            }
          } else if (choice === 'roll') {
            this.rollAndMove(state, activePlayer);
          }
        }
        break;

      case 'end_turn':
        if (isTurn && state.turnState === 'waiting_end_turn') {
          if (state.doublesCount > 0 && !activePlayer.isJailed) {
            state.turnState = 'waiting_for_roll';
            state.log.push(`${activePlayer.name} rolls again due to doubles.`);
          } else {
            state.doublesCount = 0;
            let nextIndex = state.turnPlayerIndex;
            do {
              nextIndex = (nextIndex + 1) % state.players.length;
            } while (state.players[nextIndex].isBankrupt && nextIndex !== state.turnPlayerIndex);

            state.turnPlayerIndex = nextIndex;
            const nextPlayer = state.players[nextIndex];
            state.turnState = nextPlayer.isJailed ? 'jail_decision' : 'waiting_for_roll';
            state.log.push(`Turn ended. It's now ${nextPlayer.name}'s turn!`);
          }
        }
        break;

      // ==========================================
      // STAGE 4: AUCTIONS ACTIONS
      // ==========================================
      case 'place_bid':
        if (state.activeAuction && state.activeAuction.active) {
          const auction = state.activeAuction;
          const bidder = state.players.find((p) => p.id === playerId);
          const bid = parseInt(action.bidAmount);

          if (bidder && !bidder.isBankrupt && auction.biddersLeft.includes(playerId)) {
            if (bid > auction.highestBid && bidder.cash >= bid) {
              auction.highestBid = bid;
              auction.highestBidderId = playerId;
              auction.timer = 15; // reset timer to 15 seconds on a new bid
              state.log.push(`${bidder.name} bid $${bid} on ${BOARD_SPACES[auction.propertyIndex].name}!`);
            }
          }
        }
        break;

      case 'concede_auction':
        if (state.activeAuction && state.activeAuction.active) {
          const auction = state.activeAuction;
          const bidder = state.players.find((p) => p.id === playerId);
          if (bidder) {
            auction.biddersLeft = auction.biddersLeft.filter((id) => id !== playerId);
            state.log.push(`${bidder.name} folded from the auction.`);

            // If only 1 bidder left and someone has bid, auto-resolve auction
            if (auction.biddersLeft.length === 1 && auction.highestBidderId) {
              auction.timer = 0; // trigger immediate resolution next server loop
            } else if (auction.biddersLeft.length === 0) {
              auction.timer = 0; // immediate end
            }
          }
        }
        break;

      // ==========================================
      // STAGE 4: TRADING ACTIONS
      // ==========================================
      case 'propose_trade': {
        const targetPlayer = state.players.find((p) => p.id === action.receiverId);
        if (targetPlayer && !targetPlayer.isBankrupt && playerId !== action.receiverId) {
          const offer: TradeOffer = {
            id: 'trade_' + Math.random().toString(36).substring(2, 9),
            senderId: playerId,
            receiverId: action.receiverId,
            senderCash: action.senderCash,
            receiverCash: action.receiverCash,
            senderProperties: action.senderProperties,
            receiverProperties: action.receiverProperties,
            senderCards: action.senderCards,
            receiverCards: action.receiverCards,
            status: 'pending',
          };
          state.activeTrade = offer;
          const senderName = state.players.find(p => p.id === playerId)?.name;
          state.log.push(`${senderName} proposed a trade to ${targetPlayer.name}.`);
        }
        break;
      }

      case 'accept_trade':
        if (state.activeTrade && state.activeTrade.status === 'pending' && state.activeTrade.receiverId === playerId) {
          const trade = state.activeTrade;
          const sender = state.players.find((p) => p.id === trade.senderId);
          const receiver = state.players.find((p) => p.id === trade.receiverId);

          if (sender && receiver && !sender.isBankrupt && !receiver.isBankrupt) {
            // Validate cash solvency
            if (sender.cash < trade.senderCash || receiver.cash < trade.receiverCash) {
              state.log.push('Trade failed: Insufficient cash funds.');
              state.activeTrade = null;
              break;
            }

            // Validate card counts
            if (sender.getOutOfJailCards < trade.senderCards || receiver.getOutOfJailCards < trade.receiverCards) {
              state.log.push('Trade failed: Insufficient Get Out of Jail Free cards.');
              state.activeTrade = null;
              break;
            }

            // Validate property ownership
            const senderOwnsAll = trade.senderProperties.every((idx) => state.properties[idx]?.ownerId === sender.id);
            const receiverOwnsAll = trade.receiverProperties.every((idx) => state.properties[idx]?.ownerId === receiver.id);

            if (!senderOwnsAll || !receiverOwnsAll) {
              state.log.push('Trade failed: Property ownership changed before trade accept.');
              state.activeTrade = null;
              break;
            }

            // execute cash transfers
            sender.cash -= trade.senderCash;
            sender.cash += trade.receiverCash;
            receiver.cash -= trade.receiverCash;
            receiver.cash += trade.senderCash;

            // execute cards transfers
            sender.getOutOfJailCards -= trade.senderCards;
            sender.getOutOfJailCards += trade.receiverCards;
            receiver.getOutOfJailCards -= trade.receiverCards;
            receiver.getOutOfJailCards += trade.senderCards;

            // execute property transfers & charge 10% interest for mortgaged properties
            let mortgageInterestTaxSender = 0;
            let mortgageInterestTaxReceiver = 0;

            trade.senderProperties.forEach((idx) => {
              const prop = state.properties[idx];
              prop.ownerId = receiver.id;
              // Reset houses/hotels if any (should already be 0 to mortgage/trade, but enforce)
              prop.houses = 0;
              prop.hotel = false;

              if (prop.isMortgaged) {
                const space = BOARD_SPACES[idx];
                if (space.price) {
                  // Receiver must pay 10% mortgage value as tax immediately
                  mortgageInterestTaxReceiver += Math.floor((space.price / 2) * 0.10);
                }
              }
            });

            trade.receiverProperties.forEach((idx) => {
              const prop = state.properties[idx];
              prop.ownerId = sender.id;
              prop.houses = 0;
              prop.hotel = false;

              if (prop.isMortgaged) {
                const space = BOARD_SPACES[idx];
                if (space.price) {
                  // Sender must pay 10% mortgage value as tax immediately
                  mortgageInterestTaxSender += Math.floor((space.price / 2) * 0.10);
                }
              }
            });

            state.log.push(`Trade accepted between ${sender.name} and ${receiver.name}!`);

            // Deduct mortgage interest taxes immediately
            if (mortgageInterestTaxSender > 0) {
              state.log.push(`${sender.name} charged 10% interest tax ($${mortgageInterestTaxSender}) to keep received property mortgaged.`);
              this.adjustCash(state, sender, -mortgageInterestTaxSender, 'bank');
            }
            if (mortgageInterestTaxReceiver > 0) {
              state.log.push(`${receiver.name} charged 10% interest tax ($${mortgageInterestTaxReceiver}) to keep received property mortgaged.`);
              this.adjustCash(state, receiver, -mortgageInterestTaxReceiver, 'bank');
            }

            state.activeTrade = null;
          }
        }
        break;

      case 'reject_trade':
        if (state.activeTrade && state.activeTrade.receiverId === playerId) {
          state.log.push(`${state.players.find(p => p.id === playerId)?.name} rejected the trade offer.`);
          state.activeTrade = null;
        }
        break;

      case 'cancel_trade':
        if (state.activeTrade && state.activeTrade.senderId === playerId) {
          state.log.push(`${state.players.find(p => p.id === playerId)?.name} cancelled the trade offer.`);
          state.activeTrade = null;
        }
        break;

      // ==========================================
      // STAGE 4: HOUSING ACTIONS (BUILD & SELL)
      // ==========================================
      case 'build_house': {
        const buildIdx = parseInt(action.spaceIndex);
        const buildProp = state.properties[buildIdx];
        const space = BOARD_SPACES[buildIdx];

        if (buildProp && buildProp.ownerId === playerId && space.houseCost) {
          const cost = space.houseCost;
          const owner = state.players.find((p) => p.id === playerId);

          if (!owner || owner.cash < cost) {
            state.log.push(`Cannot build on ${space.name}: Insufficient cash.`);
            break;
          }

          // Check color monopoly and no mortgaged items in group
          if (!space.colorGroup || !this.hasMonopoly(state, playerId, space.colorGroup)) {
            state.log.push(`Cannot build on ${space.name}: You must own the complete unmortgaged color monopoly.`);
            break;
          }

          // Check housing pool scarcity limits
          if (!state.houseRules.unlimitedHousing) {
            const totals = this.countHousingTotals(state);
            const isHotelUpgrade = buildProp.houses === 4;
            
            if (isHotelUpgrade && totals.hotels >= 12) {
              state.log.push('Cannot build: Bank hotel shortage (12 hotel limit).');
              break;
            } else if (!isHotelUpgrade && totals.houses >= 32) {
              state.log.push('Cannot build: Bank house shortage (32 house limit).');
              break;
            }
          }

          // Even build check (Max difference of 1 house)
          const siblings = BOARD_SPACES.filter((s) => s.colorGroup === space.colorGroup);
          const siblingProps = siblings.map((s) => state.properties[s.index]);
          const currentHouses = buildProp.houses;

          if (currentHouses >= 5) {
            state.log.push('Cannot build: Already reached max upgrades (Hotel).');
            break;
          }

          // Verify player is building evenly: currentHouses cannot exceed houses of any sibling by more than 1
          const canBuildEvenly = siblingProps.every((sp) => currentHouses <= sp.houses);
          
          if (!canBuildEvenly) {
            state.log.push(`Cannot build on ${space.name}: You must build evenly across properties.`);
            break;
          }

          // Apply build changes
          owner.cash -= cost;
          if (buildProp.houses === 4) {
            buildProp.houses = 5; // hotel representation
            buildProp.hotel = true;
            state.log.push(`${owner.name} upgraded ${space.name} to a Hotel for $${cost}.`);
          } else {
            buildProp.houses++;
            state.log.push(`${owner.name} built a house on ${space.name} for $${cost}.`);
          }
        }
        break;
      }

      case 'sell_house': {
        const sellIdx = parseInt(action.spaceIndex);
        const sellProp = state.properties[sellIdx];
        const space = BOARD_SPACES[sellIdx];

        if (sellProp && sellProp.ownerId === playerId && space.houseCost) {
          const refund = Math.floor(space.houseCost / 2);
          const owner = state.players.find((p) => p.id === playerId);

          if (!owner || sellProp.houses === 0) {
            break;
          }

          // Even sell check: sellProp.houses must be >= houses of any sibling (must sell from properties with most houses first)
          const siblings = BOARD_SPACES.filter((s) => s.colorGroup === space.colorGroup);
          const siblingProps = siblings.map((s) => state.properties[s.index]);
          const currentHouses = sellProp.houses;

          const canSellEvenly = siblingProps.every((sp) => currentHouses >= sp.houses);
          if (!canSellEvenly) {
            state.log.push(`Cannot sell house from ${space.name}: You must sell houses evenly.`);
            break;
          }

          // Apply changes
          owner.cash += refund;
          if (sellProp.hotel) {
            sellProp.houses = 4;
            sellProp.hotel = false;
            state.log.push(`${owner.name} sold Hotel on ${space.name} for $${refund} (returned to 4 houses).`);
          } else {
            sellProp.houses--;
            state.log.push(`${owner.name} sold 1 house on ${space.name} for $${refund}.`);
          }
        }
        break;
      }

      // ==========================================
      // STAGE 4: MORTGAGING ACTIONS
      // ==========================================
      case 'mortgage_property': {
        const mIndex = parseInt(action.spaceIndex);
        const mProp = state.properties[mIndex];
        const space = BOARD_SPACES[mIndex];

        if (mProp && mProp.ownerId === playerId && !mProp.isMortgaged) {
          // Check for houses on group
          const group = space.colorGroup;
          const groupProps = group ? BOARD_SPACES.filter((s) => s.colorGroup === group).map((s) => state.properties[s.index]) : [];
          const hasHouses = groupProps.some((p) => p.houses > 0);

          if (hasHouses) {
            state.log.push(`Cannot mortgage ${space.name}: You must sell all houses on the color group first.`);
            break;
          }

          const mortgageVal = space.price ? Math.floor(space.price / 2) : 0;
          mProp.isMortgaged = true;
          const owner = state.players.find((p) => p.id === playerId);
          if (owner) {
            owner.cash += mortgageVal;
            state.log.push(`${owner.name} mortgaged ${space.name} and received $${mortgageVal}.`);
          }
        }
        break;
      }

      case 'unmortgage_property': {
        const uIndex = parseInt(action.spaceIndex);
        const uProp = state.properties[uIndex];
        const space = BOARD_SPACES[uIndex];

        if (uProp && uProp.ownerId === playerId && uProp.isMortgaged) {
          const mortgageVal = space.price ? Math.floor(space.price / 2) : 0;
          const unmortgageCost = Math.floor(mortgageVal * 1.10); // 10% interest tax
          const owner = state.players.find((p) => p.id === playerId);

          if (owner) {
            if (owner.cash >= unmortgageCost) {
              owner.cash -= unmortgageCost;
              uProp.isMortgaged = false;
              state.log.push(`${owner.name} unmortgaged ${space.name} for $${unmortgageCost} ($${mortgageVal} + 10% fee).`);
            } else {
              state.log.push(`Cannot unmortgage ${space.name}: Insufficient cash.`);
            }
          }
        }
        break;
      }

      // ==========================================
      // STAGE 4: BANKRUPTCY ACTIONS
      // ==========================================
      case 'declare_bankruptcy': {
        const debtorId = state.bankruptDebtorId;
        const bankruptPlayer = state.players.find((p) => p.id === playerId);

        if (bankruptPlayer && !bankruptPlayer.isBankrupt && state.turnState === 'bankrupt_pending') {
          bankruptPlayer.isBankrupt = true;
          state.log.push(`💥 ${bankruptPlayer.name} has declared BANKRUPTCY!`);

          if (debtorId && debtorId !== 'bank') {
            const creditor = state.players.find((p) => p.id === debtorId);
            if (creditor) {
              // 1. Transfer remaining cash
              const transferredCash = bankruptPlayer.cash;
              creditor.cash += transferredCash;
              bankruptPlayer.cash = 0;

              // 2. Transfer Get Out of Jail Free cards
              creditor.getOutOfJailCards += bankruptPlayer.getOutOfJailCards;
              bankruptPlayer.getOutOfJailCards = 0;

              // 3. Transfer properties
              let totalInterestTax = 0;
              Object.values(state.properties).forEach((prop) => {
                if (prop.ownerId === bankruptPlayer.id) {
                  prop.ownerId = creditor.id;
                  
                  if (prop.isMortgaged) {
                    const space = BOARD_SPACES[prop.spaceIndex];
                    if (space.price) {
                      totalInterestTax += Math.floor((space.price / 2) * 0.10);
                    }
                  }
                }
              });

              state.log.push(
                `All assets of ${bankruptPlayer.name} transferred to creditor ${creditor.name}.`
              );

              if (totalInterestTax > 0) {
                state.log.push(
                  `${creditor.name} must pay 10% interest tax ($${totalInterestTax}) on mortgaged properties received.`
                );
                this.adjustCash(state, creditor, -totalInterestTax, 'bank');
              }
            }
          } else {
            // Bank Bankruptcy: return all properties to bank and launch auto-auctions in sequence
            state.log.push(`All properties of ${bankruptPlayer.name} returned to the Bank.`);
            
            const returnedSpaces: number[] = [];
            Object.values(state.properties).forEach((prop) => {
              if (prop.ownerId === bankruptPlayer.id) {
                prop.ownerId = null;
                prop.houses = 0;
                prop.hotel = false;
                prop.isMortgaged = false;
                returnedSpaces.push(prop.spaceIndex);
              }
            });

            // If they returned properties, trigger auction on the first one immediately
            if (returnedSpaces.length > 0) {
              const firstSpaceIdx = returnedSpaces[0];
              const activeBidders = state.players.filter((p) => !p.isBankrupt && p.id !== bankruptPlayer.id).map(p => p.id);
              
              state.log.push(`Bank starts immediate auction on returned property: ${BOARD_SPACES[firstSpaceIdx].name}.`);
              state.activeAuction = {
                active: true,
                propertyIndex: firstSpaceIdx,
                highestBid: 0,
                highestBidderId: null,
                currentBidderIndex: 0,
                biddersLeft: activeBidders,
                timer: 15,
              };
              state.turnState = 'auction';
            }
          }

          // Check if game is over
          const solventPlayers = state.players.filter((p) => !p.isBankrupt);
          if (solventPlayers.length === 1) {
            state.winnerId = solventPlayers[0].id;
            state.status = 'ended';
            state.turnState = 'waiting_end_turn';
            state.log.push(`🏆 GAME OVER! ${solventPlayers[0].name} wins the game!`);
          } else {
            // If bankruptcy happened during their active turn, end turn automatically
            if (isTurn) {
              state.doublesCount = 0;
              let nextIndex = state.turnPlayerIndex;
              do {
                nextIndex = (nextIndex + 1) % state.players.length;
              } while (state.players[nextIndex].isBankrupt && nextIndex !== state.turnPlayerIndex);

              state.turnPlayerIndex = nextIndex;
              const nextPlayer = state.players[nextIndex];
              state.turnState = nextPlayer.isJailed ? 'jail_decision' : 'waiting_for_roll';
              state.log.push(`It's now ${nextPlayer.name}'s turn!`);
            } else {
              // Bankruptcy happened out-of-turn (e.g. from rent or tax choice)
              // Restore state to normal turn flow for the current active player
              if (state.turnState === 'bankrupt_pending') {
                state.turnState = 'waiting_end_turn';
              }
            }
          }
        }
        break;
      }
    }

    return state;
  }
}
