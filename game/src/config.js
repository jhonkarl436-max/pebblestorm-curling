/**
 * Pebblestorm Curling Configuration & Constants
 */

export const SHEET_LENGTH = 45.72; // meters (approx standard curling sheet length)
export const SHEET_WIDTH = 5.0;    // meters
export const HACK_X = 2.5;         // meters from left
export const HACK_Y = 2.5;         // center of width
export const HOG_LINE_X = 11.0;    // hog line (distance from hack)
export const TEE_X = 38.0;         // tee line X coordinate
export const TEE_Y = 2.5;          // tee line Y coordinate (center)

export const HOUSE_RINGS = [
  { name: 'button', radius: 0.15, color: '#ffffff' },
  { name: 'inner', radius: 0.61, color: '#ef4444' },
  { name: 'middle', radius: 1.22, color: '#ffffff' },
  { name: 'outer', radius: 1.83, color: '#3b82f6' }
];

export const STONE_RADIUS = 0.15;  // meters (~30cm diameter)
export const STONE_MASS = 19.1;    // kg (standard curling stone weight)

export const TOTAL_ENDS = 8;
export const STONES_PER_TEAM_PER_END = 8;
export const TOTAL_STONES_PER_END = 16;

export const ICE_CONDITIONS = [
  { id: 'pristine', name: 'Pristine Pebble', baseFriction: 0.018, curlFactor: 1.0, pebbleDensity: 1.0 },
  { id: 'frosty', name: 'Frosty Glass', baseFriction: 0.012, curlFactor: 1.4, pebbleDensity: 0.7 },
  { id: 'slush', name: 'Melt Slush', baseFriction: 0.035, curlFactor: 0.6, pebbleDensity: 1.4 },
  { id: 'chopped', name: 'Chopped Up', baseFriction: 0.025, curlFactor: 1.2, pebbleDensity: 0.8 },
  { id: 'polished', name: 'Polished Speed', baseFriction: 0.009, curlFactor: 1.6, pebbleDensity: 0.5 },
  { id: 'heavy_frost', name: 'Heavy Frost', baseFriction: 0.030, curlFactor: 0.9, pebbleDensity: 1.3 }
];

export const SHOT_TYPES = {
  DRAW: { id: 'draw', name: 'Draw', minPower: 0.25, maxPower: 0.55, description: 'Slide into the house' },
  TAKEOUT: { id: 'takeout', name: 'Takeout', minPower: 0.65, maxPower: 1.0, description: 'High speed strike to remove opponent stones' },
  GUARD: { id: 'guard', name: 'Guard', minPower: 0.20, maxPower: 0.40, description: 'Park stone in Free Guard Zone' },
  FREEZE: { id: 'freeze', name: 'Freeze', minPower: 0.30, maxPower: 0.50, description: 'Soft tap resting directly against target' }
};

export const TEAMS = [
  { id: 0, name: 'Amber', color: '#f59e0b', darkColor: '#b45309' },
  { id: 1, name: 'Teal', color: '#06b6d4', darkColor: '#0e7490' }
];

export const SCORING_RULES = {
  FGZ_STONES_PROTECTED: 5, // first 5 stones of an end in Free Guard Zone cannot be takeout if they touch FGZ
  FGZ_MIN_X: 11.0,         // hog line
  FGZ_MAX_X: 38.0          // tee line
};
