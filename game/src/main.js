/**
 * Pebblestorm Curling - Main Game Loop, AI Opponent & Deterministic Staging
 */

import { ICE_CONDITIONS, SHOT_TYPES, TEE_X, TEE_Y } from './config.js';
import { createMatch, initEnd, getCurrentTeam, throwStone, stepPhysics, nextEnd } from './world.js';
import { getPuzzle, evaluatePuzzle } from './shots.js';
import { drawGame, stylizedToWorldX } from './render.js';
import { attachInput } from './input.js';

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '1', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let iceIndex = 0;
let puzzleId = null;
let matchState = createMatch(seed, iceIndex, puzzleId);
let currentAim = { x: 38.0, y: 2.5 };
let currentPower = 0.5;
let currentSpin = 0.0;
let currentShotTypeKey = 'DRAW';
let sweeping = false;
let aiThinking = false;

const shotTypeKeys = Object.keys(SHOT_TYPES);
let shotTypeIndex = 0;

function updateUI() {
  // Canvas HUD reads directly from matchState, power, spin, shotTypeName
}

// Input Handlers with stylized world coordinate mapping
const input = attachInput(canvas, {
  onAimMove(x, y) {
    const f = Math.max(0, Math.min(1, x / 45.72));
    currentAim = { x: stylizedToWorldX(f), y };
  },
  onAimClick(x, y) {
    const f = Math.max(0, Math.min(1, x / 45.72));
    currentAim = { x: stylizedToWorldX(f), y };
  },
  onPowerDrag(p) {
    currentPower = p;
  },
  onPowerChange(p) {
    currentPower = p;
  },
  onSpinAdjust(delta) {
    currentSpin = Math.max(-1.0, Math.min(1.0, currentSpin + delta));
  },
  onThrow() {
    executeThrow();
  },
  onSweepStart() {
    sweeping = true;
  },
  onSweepEnd() {
    sweeping = false;
  },
  onSelectShotType(idx) {
    shotTypeIndex = idx % shotTypeKeys.length;
    currentShotTypeKey = shotTypeKeys[shotTypeIndex];
    const st = SHOT_TYPES[currentShotTypeKey];
    currentPower = (st.minPower + st.maxPower) / 2;
  },
  onRestart() {
    matchState = createMatch(seed, iceIndex, puzzleId);
  },
  onNextPuzzle() {
    if (matchState.isPuzzle) {
      puzzleId = (matchState.puzzleId % 24) + 1;
    } else {
      puzzleId = 1;
    }
    matchState = createMatch(seed, iceIndex, puzzleId);
  },
  onModeToggle() {
    if (matchState.isPuzzle) {
      puzzleId = null;
    } else {
      puzzleId = 1;
    }
    matchState = createMatch(seed, iceIndex, puzzleId);
  }
});

function executeThrow() {
  if (matchState.phase !== 'aiming') return;
  const team = getCurrentTeam(matchState);
  const success = throwStone(matchState, team, currentAim.x, currentAim.y, currentPower, currentSpin, currentShotTypeKey);
  if (success) {
    updateUI();
  }
}

// AI Turn Logic (Teal team in match play)
function processAI(dt) {
  if (matchState.phase !== 'aiming' || matchState.isPuzzle) return;
  const team = getCurrentTeam(matchState);
  if (team === 1 && !aiThinking) {
    aiThinking = true;
    setTimeout(() => {
      if (matchState.phase === 'aiming' && getCurrentTeam(matchState) === 1) {
        const errX = (Math.random() - 0.5) * 0.4;
        const errY = (Math.random() - 0.5) * 0.4;
        const aimX = TEE_X + errX;
        const aimY = TEE_Y + errY;
        const power = 0.38 + Math.random() * 0.1;
        const spin = (Math.random() - 0.5) * 0.8;
        throwStone(matchState, 1, aimX, aimY, power, spin, 'DRAW');
      }
      aiThinking = false;
    }, 1000);
  }
}

// Deterministic Staging for ?shot=start|play|end&seed=1
function runStaging(shotName) {
  if (shotName === 'start') {
    matchState = createMatch(seed, 0, null);
    matchState.currentEnd = 1;
    matchState.hammer = 0;
    matchState.scores = [0, 0];
    matchState.stones.push({ id: 0, team: 1, x: 22.0, y: 2.5, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 1, team: 0, x: 28.0, y: 2.2, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 2, team: 0, x: 38.0, y: 2.5, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 3, team: 1, x: 37.8, y: 2.3, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.phase = 'aiming';
    matchState.message = 'End 1: Aim preview with trajectory & guards placed.';
    currentAim = { x: 38.0, y: 2.5 };
    currentPower = 0.45;
    currentSpin = 0.5;
  } else if (shotName === 'play') {
    matchState = createMatch(seed, 0, null);
    matchState.currentEnd = 3;
    matchState.hammer = 1;
    matchState.scores = [2, 1];
    // Crowded house (8 stones in/around rings)
    matchState.stones.push({ id: 0, team: 0, x: 38.0, y: 2.5, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 1, team: 1, x: 37.8, y: 2.3, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 2, team: 0, x: 36.5, y: 3.1, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 3, team: 1, x: 38.6, y: 2.1, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 4, team: 0, x: 37.2, y: 2.0, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 5, team: 1, x: 38.3, y: 2.9, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 6, team: 0, x: 36.0, y: 2.5, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 7, team: 1, x: 39.0, y: 2.5, vx: 0, vy: 0, state: 'stopped', thrown: true });
    // 2 Guards
    matchState.stones.push({ id: 8, team: 0, x: 22.0, y: 2.2, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 9, team: 1, x: 26.5, y: 2.8, vx: 0, vy: 0, state: 'stopped', thrown: true });
    // Sliding stone mid-sheet
    matchState.stones.push({ id: 10, team: 1, x: 31.0, y: 2.5, vx: -5.0, vy: 0.1, state: 'sliding', thrown: true });
    matchState.slidingStoneId = 10;
    matchState.phase = 'sliding';
    matchState.brushTrails.push({ x: 32.0, y: 2.5, alpha: 1.0, team: 1 });
    matchState.brushTrails.push({ x: 31.5, y: 2.4, alpha: 1.0, team: 1 });
    matchState.frictionLanes.push({ x: 31.5, y: 2.5, radius: 0.5, intensity: 0.9 });
    matchState.message = 'End 3/8: Hammer Teal. Sliding stone, sweepers & brush trail.';
    currentAim = { x: 38.0, y: 2.5 };
    currentPower = 0.5;
    currentSpin = 0.3;
    sweeping = true;
  } else if (shotName === 'end') {
    matchState = createMatch(seed, 0, null);
    matchState.currentEnd = 8;
    matchState.hammer = 0;
    matchState.scores = [7, 6];
    matchState.endScores = [
      [1, 0], [0, 2], [2, 0], [0, 1], [1, 0], [2, 0], [0, 3], [1, 0]
    ];
    matchState.stones.push({ id: 0, team: 0, x: 38.0, y: 2.5, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 1, team: 1, x: 38.1, y: 2.4, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 2, team: 0, x: 37.5, y: 2.8, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 3, team: 1, x: 38.6, y: 2.2, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 4, team: 0, x: 39.0, y: 2.5, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 5, team: 1, x: 37.2, y: 2.6, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 6, team: 0, x: 36.8, y: 2.2, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.stones.push({ id: 7, team: 1, x: 38.4, y: 2.8, vx: 0, vy: 0, state: 'stopped', thrown: true });
    matchState.phase = 'end_game';
    matchState.message = 'Match Finished! Winner: Amber (7 - 6). Final End Crowded House.';
  }

  let painted = 0;
  function paintStaged() {
    drawGame(ctx, matchState, { scale: 1, x: 0, y: 0 }, currentAim, currentPower, currentSpin, SHOT_TYPES[currentShotTypeKey].name, sweeping, shotName);
    painted++;
    if (painted < 2) {
      requestAnimationFrame(paintStaged);
    } else {
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paintStaged);
}

// Main Game Loop
let lastTime = performance.now();
function gameLoop(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (matchState.phase === 'sliding') {
    stepPhysics(matchState, dt, sweeping);
    if (matchState.phase === 'scoring') {
      setTimeout(() => {
        if (matchState.isPuzzle) {
          const res = evaluatePuzzle(matchState, matchState.activePuzzle);
          matchState.message = res.success ? 'Puzzle Completed Successfully!' : 'Puzzle Failed. Try again (R).';
          matchState.phase = 'puzzle_result';
        } else {
          nextEnd(matchState);
        }
      }, 1500);
    }
  } else if (matchState.phase === 'aiming') {
    processAI(dt);
  }

  drawGame(ctx, matchState, { scale: 1, x: 0, y: 0 }, currentAim, currentPower, currentSpin, SHOT_TYPES[currentShotTypeKey].name, sweeping, null);
  requestAnimationFrame(gameLoop);
}

// Initialization
if (shotParam) {
  runStaging(shotParam);
} else {
  requestAnimationFrame(gameLoop);
}
