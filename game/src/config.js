// Black Ledger: Curse of the Seventh Sea — shared constants.
// The canvas is a fixed 1280x720 stage; the sea in each chapter is a long charted
// strip of water the camera sails along.

export const VIEW = { width: 1280, height: 720 };
export const WATER_Y = 512;            // the waterline on screen (before wave bob)
export const STEP = 1 / 60;            // fixed simulation step, seconds
export const GRAVITY = 620;            // cannonball gravity, px/s^2

export const SEAS = [
  {
    name: 'I · The Sapphire Reach',
    width: 9200,
    portX: 1500,
    portName: 'Port Saffron',
    treasureX: 6100,
    enemies: 3,
    flagshipHp: 260,
    sky: ['#2e6f9e', '#7ec3e8', '#f7d774'],
    storm: 0,
  },
  {
    name: 'II · The Galebound Expanse',
    width: 10400,
    portX: 2600,
    portName: 'Port Saffron',
    treasureX: 7600,
    enemies: 4,
    flagshipHp: 380,
    sky: ['#274b6d', '#5f96bd', '#e8b96a'],
    storm: 0.45,
  },
  {
    name: 'III · The Drowned Crown',
    width: 11200,
    portX: 2100,
    portName: 'Port Saffron',
    treasureX: 5200,
    enemies: 4,
    flagshipHp: 520,
    sky: ['#1c2f4a', '#46648c', '#c96f4a'],
    storm: 0.7,
  },
];

export const CREW_ROLES = [
  { role: 'Captain', name: 'You · “Ledger” Marlowe' },
  { role: 'First Mate', name: 'Ines Vane' },
  { role: 'Master Gunner', name: 'Tomás Rook' },
  { role: 'Lookout', name: 'Pippa Lark' },
  { role: 'Cook & Sawbones', name: 'Old Fenna' },
  { role: 'Bosun', name: 'Harun Cole' },
];

export const CARGO_KINDS = [
  { id: 'rum', label: 'Barrels of Rum', price: 14 },
  { id: 'silk', label: 'Bolts of Silk', price: 26 },
  { id: 'spice', label: 'Sacks of Spice', price: 20 },
  { id: 'gold', label: 'Cursed Gold', price: 40 },
];
