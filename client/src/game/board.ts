export type SpaceType =
  | 'go'
  | 'street'
  | 'chance'
  | 'community-chest'
  | 'tax'
  | 'railroad'
  | 'utility'
  | 'jail'
  | 'free-parking'
  | 'go-to-jail';

export type ColorGroup =
  | 'brown'
  | 'light-blue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'dark-blue'
  | 'railroad'
  | 'utility';

export interface BoardSpace {
  index: number;
  name: string;
  type: SpaceType;
  price?: number;
  rent?: number[];
  mortgageValue?: number;
  houseCost?: number;
  colorGroup?: ColorGroup;
}

export interface Card {
  id: number;
  text: string;
  type: string;
  value?: number;
  repairHouse?: number;
  repairHotel?: number;
}

export const BOARD_SPACES: BoardSpace[] = [
  { index: 0, name: 'GO', type: 'go' },
  {
    index: 1,
    name: 'Mediterranean Avenue',
    type: 'street',
    price: 60,
    rent: [2, 10, 30, 90, 160, 250],
    mortgageValue: 30,
    houseCost: 50,
    colorGroup: 'brown',
  },
  { index: 2, name: 'Community Chest', type: 'community-chest' },
  {
    index: 3,
    name: 'Baltic Avenue',
    type: 'street',
    price: 60,
    rent: [4, 20, 60, 180, 320, 450],
    mortgageValue: 30,
    houseCost: 50,
    colorGroup: 'brown',
  },
  { index: 4, name: 'Income Tax', type: 'tax', price: 200 },
  { index: 5, name: 'Reading Railroad', type: 'railroad', price: 200, mortgageValue: 100, colorGroup: 'railroad' },
  {
    index: 6,
    name: 'Oriental Avenue',
    type: 'street',
    price: 100,
    rent: [6, 30, 90, 270, 400, 550],
    mortgageValue: 50,
    houseCost: 50,
    colorGroup: 'light-blue',
  },
  { index: 7, name: 'Chance', type: 'chance' },
  {
    index: 8,
    name: 'Vermont Avenue',
    type: 'street',
    price: 100,
    rent: [6, 30, 90, 270, 400, 550],
    mortgageValue: 50,
    houseCost: 50,
    colorGroup: 'light-blue',
  },
  {
    index: 9,
    name: 'Connecticut Avenue',
    type: 'street',
    price: 120,
    rent: [8, 40, 100, 300, 450, 600],
    mortgageValue: 60,
    houseCost: 50,
    colorGroup: 'light-blue',
  },
  { index: 10, name: 'In Jail / Just Visiting', type: 'jail' },
  {
    index: 11,
    name: 'St. Charles Place',
    type: 'street',
    price: 140,
    rent: [10, 50, 150, 450, 625, 750],
    mortgageValue: 70,
    houseCost: 100,
    colorGroup: 'pink',
  },
  { index: 12, name: 'Electric Company', type: 'utility', price: 150, mortgageValue: 75, colorGroup: 'utility' },
  {
    index: 13,
    name: 'States Avenue',
    type: 'street',
    price: 140,
    rent: [10, 50, 150, 450, 625, 750],
    mortgageValue: 70,
    houseCost: 100,
    colorGroup: 'pink',
  },
  {
    index: 14,
    name: 'Virginia Avenue',
    type: 'street',
    price: 160,
    rent: [12, 60, 180, 500, 700, 900],
    mortgageValue: 80,
    houseCost: 100,
    colorGroup: 'pink',
  },
  { index: 15, name: 'Pennsylvania Railroad', type: 'railroad', price: 200, mortgageValue: 100, colorGroup: 'railroad' },
  {
    index: 16,
    name: 'St. James Place',
    type: 'street',
    price: 180,
    rent: [14, 70, 200, 550, 750, 950],
    mortgageValue: 90,
    houseCost: 100,
    colorGroup: 'orange',
  },
  { index: 17, name: 'Community Chest', type: 'community-chest' },
  {
    index: 18,
    name: 'Tennessee Avenue',
    type: 'street',
    price: 180,
    rent: [14, 70, 200, 550, 750, 950],
    mortgageValue: 90,
    houseCost: 100,
    colorGroup: 'orange',
  },
  {
    index: 19,
    name: 'New York Avenue',
    type: 'street',
    price: 200,
    rent: [16, 80, 220, 600, 800, 1000],
    mortgageValue: 100,
    houseCost: 100,
    colorGroup: 'orange',
  },
  { index: 20, name: 'Free Parking', type: 'free-parking' },
  {
    index: 21,
    name: 'Kentucky Avenue',
    type: 'street',
    price: 220,
    rent: [18, 90, 250, 700, 875, 1050],
    mortgageValue: 110,
    houseCost: 150,
    colorGroup: 'red',
  },
  { index: 22, name: 'Chance', type: 'chance' },
  {
    index: 23,
    name: 'Indiana Avenue',
    type: 'street',
    price: 220,
    rent: [18, 90, 250, 700, 875, 1050],
    mortgageValue: 110,
    houseCost: 150,
    colorGroup: 'red',
  },
  {
    index: 24,
    name: 'Illinois Avenue',
    type: 'street',
    price: 240,
    rent: [20, 100, 300, 750, 925, 1100],
    mortgageValue: 120,
    houseCost: 150,
    colorGroup: 'red',
  },
  { index: 25, name: 'B. & O. Railroad', type: 'railroad', price: 200, mortgageValue: 100, colorGroup: 'railroad' },
  {
    index: 26,
    name: 'Atlantic Avenue',
    type: 'street',
    price: 260,
    rent: [22, 110, 330, 800, 975, 1150],
    mortgageValue: 130,
    houseCost: 150,
    colorGroup: 'yellow',
  },
  {
    index: 27,
    name: 'Ventnor Avenue',
    type: 'street',
    price: 260,
    rent: [22, 110, 330, 800, 975, 1150],
    mortgageValue: 130,
    houseCost: 150,
    colorGroup: 'yellow',
  },
  { index: 28, name: 'Water Works', type: 'utility', price: 150, mortgageValue: 75, colorGroup: 'utility' },
  {
    index: 29,
    name: 'Marvin Gardens',
    type: 'street',
    price: 280,
    rent: [24, 120, 360, 850, 1025, 1200],
    mortgageValue: 140,
    houseCost: 150,
    colorGroup: 'yellow',
  },
  { index: 30, name: 'Go To Jail', type: 'go-to-jail' },
  {
    index: 31,
    name: 'Pacific Avenue',
    type: 'street',
    price: 300,
    rent: [26, 130, 390, 900, 1100, 1275],
    mortgageValue: 150,
    houseCost: 200,
    colorGroup: 'green',
  },
  {
    index: 32,
    name: 'North Carolina Avenue',
    type: 'street',
    price: 300,
    rent: [26, 130, 390, 900, 1100, 1275],
    mortgageValue: 150,
    houseCost: 200,
    colorGroup: 'green',
  },
  { index: 33, name: 'Community Chest', type: 'community-chest' },
  {
    index: 34,
    name: 'Pennsylvania Avenue',
    type: 'street',
    price: 320,
    rent: [28, 150, 450, 1000, 1200, 1400],
    mortgageValue: 160,
    houseCost: 200,
    colorGroup: 'green',
  },
  { index: 35, name: 'Short Line Railroad', type: 'railroad', price: 200, mortgageValue: 100, colorGroup: 'railroad' },
  { index: 36, name: 'Chance', type: 'chance' },
  {
    index: 37,
    name: 'Park Place',
    type: 'street',
    price: 350,
    rent: [35, 175, 500, 1100, 1300, 1500],
    mortgageValue: 175,
    houseCost: 200,
    colorGroup: 'dark-blue',
  },
  { index: 38, name: 'Luxury Tax', type: 'tax', price: 100 },
  {
    index: 39,
    name: 'Boardwalk',
    type: 'street',
    price: 400,
    rent: [50, 200, 600, 1400, 1700, 2000],
    mortgageValue: 200,
    houseCost: 200,
    colorGroup: 'dark-blue',
  },
];
