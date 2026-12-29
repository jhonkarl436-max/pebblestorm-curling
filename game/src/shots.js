/**
 * Pebblestorm Curling - 24 Tactical Puzzles & Evaluation
 */

import { TEE_X, TEE_Y, HOUSE_RINGS } from './config.js';

const PUZZLE_TEMPLATES = [
  { name: "Guarded Button Draw", goal: "Draw around the guard into the button.", hammer: 0, stones: [{t:1, x:33, y:2.5, s:'stopped'}, {t:1, x:36, y:2.0, s:'stopped'}]},
  { name: "Double Takeout", goal: "Clear both opponent stones out of the house.", hammer: 1, stones: [{t:0, x:37, y:2.5, s:'stopped'}, {t:0, x:38.5, y:2.8, s:'stopped'}]},
  { name: "Corner Guard Bypass", goal: "Curl around the corner guard into the 4-foot ring.", hammer: 0, stones: [{t:1, x:20, y:1.2, s:'stopped'}]},
  { name: "Freezing Point", goal: "Freeze your stone directly against the opponent shot rock.", hammer: 1, stones: [{t:0, x:38, y:2.5, s:'stopped'}]},
  { name: "Center Guard Protection", goal: "Place a center guard defending the house.", hammer: 0, stones: [{t:1, x:37.5, y:2.5, s:'stopped'}]},
  { name: "Promotion Takeout", goal: "Hit your own stone to promote it into the opponent and score.", hammer: 1, stones: [{t:0, x:35, y:2.5, s:'stopped'}, {t:1, x:38, y:2.5, s:'stopped'}]},
  { name: "Draw to the Four-Foot", goal: "Land precisely in the red four-foot ring.", hammer: 0, stones: []},
  { name: "In-Spread Double", goal: "Squeeze through the port between two guards for a double.", hammer: 1, stones: [{t:1, x:28, y:2.2, s:'stopped'}, {t:1, x:28, y:2.8, s:'stopped'}]},
  { name: "Tap-Back Precision", goal: "Tap the enemy stone deeper into the house.", hammer: 0, stones: [{t:1, x:36.5, y:2.5, s:'stopped'}]},
  { name: "Raise Draw", goal: "Raise your short guard into the house.", hammer: 1, stones: [{t:0, x:25, y:2.5, s:'stopped'}, {t:1, x:38, y:2.5, s:'stopped'}]},
  { name: "Clustering Panic", goal: "Navigate the heavy clutter in the house to score.", hammer: 0, stones: [{t:1, x:37, y:2.2, s:'stopped'}, {t:1, x:38, y:2.8, s:'stopped'}, {t:0, x:39, y:2.5, s:'stopped'}]},
  { name: "The Peel Shot", goal: "Peel the opposing guard completely off the sheet.", hammer: 1, stones: [{t:0, x:22, y:2.5, s:'stopped'}]},
  { name: "Sweeper's Delight", goal: "Heavy curl draw across the sheet into the house.", hammer: 0, stones: []},
  { name: "Split the House", goal: "Place two stones on opposite sides of the button.", hammer: 1, stones: [{t:0, x:38, y:2.0, s:'stopped'}]},
  { name: "Biter Tap", goal: "Tap the biter stone resting on the outer ring.", hammer: 0, stones: [{t:1, x:39.5, y:2.5, s:'stopped'}]},
  { name: "Wick and Roll", goal: "Wick off the side guard to roll into the 4-foot.", hammer: 1, stones: [{t:1, x:33, y:1.8, s:'stopped'}]},
  { name: "Deep House Draw", goal: "Draw to the back 12-foot ring.", hammer: 0, stones: [{t:1, x:39, y:2.5, s:'stopped'}]},
  { name: "Blank End Squeeze", goal: "Remove opponent stone and exit the house clean.", hammer: 1, stones: [{t:1, x:38, y:2.5, s:'stopped'}]},
  { name: "Hero Shot", goal: "Triple takeout for the match win!", hammer: 1, stones: [{t:0, x:37.5, y:2.5, s:'stopped'}, {t:0, x:38.5, y:2.2, s:'stopped'}, {t:0, x:38.5, y:2.8, s:'stopped'}]},
  { name: "Wedge Guard", goal: "Place a guard blocking the direct path to tee.", hammer: 0, stones: [{t:1, x:37, y:2.5, s:'stopped'}]},
  { name: "Counter Freeze", goal: "Freeze against the newly placed opponent guard.", hammer: 1, stones: [{t:0, x:33, y:2.5, s:'stopped'}]},
  { name: "Open Hit", goal: "Simple open takeout to score 2.", hammer: 1, stones: [{t:0, x:38, y:2.5, s:'stopped'}]},
  { name: "Lateral Curl Master", goal: "Utilize heavy spin and ice friction to curl around obstacles.", hammer: 0, stones: [{t:1, x:32, y:3.2, s:'stopped'}]},
  { name: "The Championship End", goal: "Draw to the button under pressure to win.", hammer: 1, stones: [{t:1, x:38, y:2.5, s:'stopped'}, {t:0, x:39, y:2.5, s:'stopped'}]}
];

export const PUZZLES = PUZZLE_TEMPLATES.map((p, idx) => {
  return {
    id: idx + 1,
    name: p.name,
    goalText: p.goal,
    hammer: p.hammer,
    presetStones: p.stones.map((s, sIdx) => ({
      id: sIdx,
      team: s.t,
      x: s.x,
      y: s.y,
      vx: 0,
      vy: 0,
      state: s.s,
      spin: 0,
      thrown: true
    })),
    targetCriteria: {
      type: 'closest_or_clear',
      requiredTeam: p.hammer === 0 ? 0 : 1
    }
  };
});

export function getPuzzle(id) {
  return PUZZLES.find(p => p.id === id) || PUZZLES[0];
}

export function evaluatePuzzle(state, puzzle) {
  // Check if all stones have stopped moving
  const movingStones = state.stones.filter(s => s.state === 'sliding' && (Math.abs(s.vx) > 0.001 || Math.abs(s.vy) > 0.001));
  if (movingStones.length > 0) return { finished: false, success: false };

  // Evaluate final stone positions relative to tee (TEE_X, TEE_Y)
  const activeStones = state.stones.filter(s => s.state === 'stopped');
  if (activeStones.length === 0) return { finished: true, success: false };

  // Find distances to tee
  let bestTeam0Dist = Infinity;
  let bestTeam1Dist = Infinity;

  activeStones.forEach(s => {
    const dist = Math.hypot(s.x - TEE_X, s.y - TEE_Y);
    if (s.team === 0) {
      if (dist < bestTeam0Dist) bestTeam0Dist = dist;
    } else {
      if (dist < bestTeam1Dist) bestTeam1Dist = dist;
    }
  });

  const playerTeam = puzzle.hammer === 0 ? 0 : 1;
  const opponentTeam = 1 - playerTeam;

  const playerBest = playerTeam === 0 ? bestTeam0Dist : bestTeam1Dist;
  const oppBest = playerTeam === 0 ? bestTeam1Dist : bestTeam0Dist;

  // Success criteria: player stone is closer to tee than opponent best, or inside house (< 1.83m)
  const success = playerBest < oppBest && playerBest <= HOUSE_RINGS[3].radius;

  return {
    finished: true,
    success,
    playerBest,
    oppBest
  };
}
