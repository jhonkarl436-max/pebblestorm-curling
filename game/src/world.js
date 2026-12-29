/**
 * Pebblestorm Curling - World & Physics Engine
 * Living ice physics: friction lanes, sweeping, curl, elastic collisions, scoring.
 */

import { createRNG } from './random.js';
import { 
  SHEET_LENGTH, SHEET_WIDTH, HACK_X, HACK_Y, TEE_X, TEE_Y, 
  STONE_RADIUS, TOTAL_ENDS, STONES_PER_TEAM_PER_END, ICE_CONDITIONS, HOUSE_RINGS, SCORING_RULES 
} from './config.js';
import { getPuzzle } from './shots.js';

export function createMatch(seed = 123, iceIndex = 0, puzzleId = null) {
  const rng = createRNG(seed);
  const ice = ICE_CONDITIONS[iceIndex % ICE_CONDITIONS.length];

  const state = {
    seed,
    rng,
    iceCondition: ice,
    iceIndex,
    isPuzzle: puzzleId !== null,
    puzzleId,
    ends: TOTAL_ENDS,
    currentEnd: 1,
    scores: [0, 0],
    hammer: 1, // 0 means Team 0 has hammer, 1 means Team 1
    currentStoneIndex: 0, // 0 to 15 per end
    phase: 'aiming', // 'aiming', 'sliding', 'scoring', 'end_game', 'puzzle_result'
    stones: [], // all stones in current end
    slidingStoneId: null,
    frictionLanes: [], // {x, y, radius, intensity} carved grooves & swept lanes
    brushTrails: [], // {x, y, alpha, team}
    activePuzzle: puzzleId ? getPuzzle(puzzleId) : null,
    message: 'Aim your shot and select power & spin.'
  };

  initEnd(state);
  return state;
}

export function initEnd(state) {
  state.stones = [];
  state.frictionLanes = [];
  state.brushTrails = [];
  state.slidingStoneId = null;
  state.currentStoneIndex = 0;

  if (state.isPuzzle && state.activePuzzle) {
    // Load preset stones from puzzle
    state.activePuzzle.presetStones.forEach((ps, idx) => {
      state.stones.push({
        id: idx,
        team: ps.team,
        x: ps.x,
        y: ps.y,
        vx: ps.vx || 0,
        vy: ps.vy || 0,
        state: ps.state || 'stopped',
        spin: 0,
        thrown: true,
        inFGZ: ps.x >= SCORING_RULES.FGZ_MIN_X && ps.x <= SCORING_RULES.FGZ_MAX_X
      });
    });
    state.hammer = state.activePuzzle.hammer;
    state.phase = 'aiming';
    state.message = `Puzzle: ${state.activePuzzle.name} - ${state.activePuzzle.goalText}`;
  } else {
    state.phase = 'aiming';
    const teamTurn = getCurrentTeam(state);
    state.message = `End ${state.currentEnd}: ${teamTurn === 0 ? 'Amber' : 'Teal'}'s turn to throw.`;
  }
}

export function getCurrentTeam(state) {
  if (state.isPuzzle) {
    return state.activePuzzle.hammer === 0 ? 0 : 1;
  }
  // Alternating throws: Team with hammer throws last in the end
  // Standard curling: 8 stones per team. Let's alternate or team without hammer throws first.
  const throwSeq = state.currentStoneIndex;
  const nonHammer = 1 - state.hammer;
  const team = (throwSeq % 2 === 0) ? nonHammer : state.hammer;
  return team;
}

export function throwStone(state, team, aimX, aimY, power, spin, shotType) {
  if (state.phase !== 'aiming') return false;

  // Create sliding stone at hack
  const stoneId = state.stones.length;
  const startX = HACK_X;
  const startY = HACK_Y;

  // Compute initial velocity vector towards aim point
  const dx = aimX - startX;
  const dy = aimY - startY;
  const dist = Math.hypot(dx, dy) || 1;
  
  // Scale speed by power [0..1]
  const speed = power * 18.0; // max speed ~18 m/s
  const vx = (dx / dist) * speed;
  const vy = (dy / dist) * speed;

  const newStone = {
    id: stoneId,
    team,
    x: startX,
    y: startY,
    vx,
    vy,
    state: 'sliding',
    spin: spin || 0, // -1 (counter-clockwise / in-turn) to 1 (clockwise / out-turn)
    thrown: true,
    inFGZ: false
  };

  state.stones.push(newStone);
  state.slidingStoneId = stoneId;
  state.phase = 'sliding';
  state.message = `Stone sliding... Sweeping active!`;
  return true;
}

export function stepPhysics(state, dt, sweeping) {
  if (state.phase !== 'sliding') return;

  const slidingStone = state.stones.find(s => s.id === state.slidingStoneId && s.state === 'sliding');
  if (!slidingStone) {
    state.phase = 'scoring';
    evaluateEnd(state);
    return;
  }

  // Update sliding stone physics
  const ice = state.iceCondition;
  let friction = ice.baseFriction;

  // Check friction lanes (grooves and swept lanes reduce friction)
  state.frictionLanes.forEach(lane => {
    const d = Math.hypot(slidingStone.x - lane.x, slidingStone.y - lane.y);
    if (d < lane.radius) {
      friction *= (1.0 - lane.intensity * 0.4);
    }
  });

  if (sweeping) {
    friction *= 0.75; // sweeping reduces friction by 25%
    // Record brush trail
    state.brushTrails.push({
      x: slidingStone.x,
      y: slidingStone.y,
      alpha: 1.0,
      team: slidingStone.team
    });
    if (state.brushTrails.length > 200) state.brushTrails.shift();

    // Add swept lane to friction lanes
    state.frictionLanes.push({
      x: slidingStone.x,
      y: slidingStone.y,
      radius: 0.4,
      intensity: 0.8
    });
    if (state.frictionLanes.length > 100) state.frictionLanes.shift();
  }

  // Speed calculation
  const speed = Math.hypot(slidingStone.vx, slidingStone.vy);
  if (speed < 0.05) {
    // Stone stopped
    slidingStone.vx = 0;
    slidingStone.vy = 0;
    slidingStone.state = 'stopped';
    checkFGZ(slidingStone);

    // Carve permanent groove on ice
    state.frictionLanes.push({
      x: slidingStone.x,
      y: slidingStone.y,
      radius: 0.25,
      intensity: 0.5
    });

    state.slidingStoneId = null;
    if (state.isPuzzle) {
      state.phase = 'puzzle_result';
    } else {
      state.currentStoneIndex++;
      if (state.currentStoneIndex >= (state.isPuzzle ? 1 : TOTAL_STONES_PER_END * 2)) {
        state.phase = 'scoring';
        evaluateEnd(state);
      } else {
        state.phase = 'aiming';
        const nextTeam = getCurrentTeam(state);
        state.message = `Stone stopped. Next: ${nextTeam === 0 ? 'Amber' : 'Teal'}.`;
      }
    }
    return;
  }

  // Deceleration
  const decel = friction * 9.81;
  slidingStone.vx -= (slidingStone.vx / speed) * decel * dt;
  slidingStone.vy -= (slidingStone.vy / speed) * decel * dt;

  // Lateral curl acceleration (curling stone physics: spin causes lateral drift as speed drops)
  const curlForce = slidingStone.spin * ice.curlFactor * (1.0 - speed / 15.0) * 1.5;
  // Perpendicular vector to velocity
  const perpX = -slidingStone.vy / speed;
  const perpY = slidingStone.vx / speed;
  slidingStone.vx += perpX * curlForce * dt;
  slidingStone.vy += perpY * curlForce * dt;

  // Position update
  slidingStone.x += slidingStone.vx * dt;
  slidingStone.y += slidingStone.vy * dt;

  // Sheet boundary check (remove if out of bounds)
  if (slidingStone.x < 0 || slidingStone.x > SHEET_LENGTH || slidingStone.y < 0 || slidingStone.y > SHEET_WIDTH) {
    slidingStone.state = 'removed';
    state.slidingStoneId = null;
    state.phase = state.isPuzzle ? 'puzzle_result' : 'aiming';
    state.message = 'Stone went out of bounds!';
    if (!state.isPuzzle) {
      state.currentStoneIndex++;
      if (state.currentStoneIndex >= TOTAL_STONES_PER_END * 2) {
        state.phase = 'scoring';
        evaluateEnd(state);
      }
    }
    return;
  }

  // Stone-to-stone collisions (elastic collisions with mass 19.1 kg)
  state.stones.forEach(other => {
    if (other.id === slidingStone.id || other.state !== 'stopped' && other.state !== 'sliding') return;

    const dx = other.x - slidingStone.x;
    const dy = other.y - slidingStone.y;
    const dist = Math.hypot(dx, dy);
    const minDist = STONE_RADIUS * 2;

    if (dist < minDist) {
      // Collision response (elastic circle collision)
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);

      // Separate overlapping stones
      const overlap = minDist - dist;
      slidingStone.x -= nx * overlap * 0.5;
      slidingStone.y -= ny * overlap * 0.5;
      other.x += nx * overlap * 0.5;
      other.y += ny * overlap * 0.5;

      // Relative velocity
      const rvx = other.vx - slidingStone.vx;
      const rvy = other.vy - slidingStone.vy;
      const velAlongNormal = rvx * nx + rvy * ny;

      if (velAlongNormal < 0) {
        const restitution = 0.85; // slightly inelastic
        const impulse = -(1 + restitution) * velAlongNormal / 2;

        slidingStone.vx -= impulse * nx;
        slidingStone.vy -= impulse * ny;
        other.vx += impulse * nx;
        other.vy += impulse * ny;

        if (other.state === 'stopped') {
          other.state = 'sliding';
        }
      }
    }
  });

  // Free Guard Zone rule check
  checkFGZ(slidingStone);
}

function checkFGZ(stone) {
  if (stone.x >= SCORING_RULES.FGZ_MIN_X && stone.x <= SCORING_RULES.FGZ_MAX_X) {
    if (stone.y > 0.5 && stone.y < 4.5) { // inside sheet width excluding extreme edges
      stone.inFGZ = true;
    }
  }
}

export function evaluateEnd(state) {
  if (state.isPuzzle) {
    state.phase = 'puzzle_result';
    return;
  }

  const activeStones = state.stones.filter(s => s.state === 'stopped');
  let bestTeam0Dist = Infinity;
  let bestTeam1Dist = Infinity;

  activeStones.forEach(s => {
    const dist = Math.hypot(s.x - TEE_X, s.y - TEE_Y);
    // Check if within outer house ring (1.83m)
    if (dist <= HOUSE_RINGS[3].radius) {
      if (s.team === 0 && dist < bestTeam0Dist) bestTeam0Dist = dist;
      if (s.team === 1 && dist < bestTeam1Dist) bestTeam1Dist = dist;
    }
  });

  let scoringTeam = -1;
  let points = 0;

  if (bestTeam0Dist < bestTeam1Dist) {
    scoringTeam = 0;
    points = activeStones.filter(s => s.team === 0 && Math.hypot(s.x - TEE_X, s.y - TEE_Y) < bestTeam1Dist).length;
  } else if (bestTeam1Dist < bestTeam0Dist) {
    scoringTeam = 1;
    points = activeStones.filter(s => s.team === 1 && Math.hypot(s.x - TEE_X, s.y - TEE_Y) < bestTeam0Dist).length;
  }

  if (scoringTeam !== -1) {
    state.scores[scoringTeam] += points;
    state.hammer = 1 - scoringTeam; // non-scoring team gets hammer next end
    state.message = `End ${state.currentEnd} over! Team ${scoringTeam === 0 ? 'Amber' : 'Teal'} scores ${points}.`;
  } else {
    state.message = `End ${state.currentEnd} blanked (0-0). Hammer stays with ${state.hammer === 0 ? 'Amber' : 'Teal'}.`;
  }

  state.phase = 'scoring_wait';
}

export function nextEnd(state) {
  if (state.isPuzzle) return;
  state.currentEnd++;
  if (state.currentEnd > state.ends) {
    state.phase = 'end_game';
    const winner = state.scores[0] > state.scores[1] ? 'Amber' : (state.scores[1] > state.scores[0] ? 'Teal' : 'Tie');
    state.message = `Match Finished! Winner: ${winner} (${state.scores[0]} - ${state.scores[1]})`;
  } else {
    initEnd(state);
  }
}
