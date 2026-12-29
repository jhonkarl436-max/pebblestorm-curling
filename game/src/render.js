/**
 * Pebblestorm Curling - Rendering Engine
 * Stylized readable scale, non-linear X mapping, large house rings (>=150px outer radius),
 * large granite discs (>=34px diameter) with amber/teal handles, rich canvas HUD, crowd, boards, & scoreboard.
 */

import { SHEET_LENGTH, SHEET_WIDTH, HACK_X, HACK_Y, HOG_LINE_X, TEE_X, TEE_Y, HOUSE_RINGS, STONE_RADIUS, TEAMS } from './config.js';

// Stylized non-linear X coordinate mapping control points
const STYLIZED_X_POINTS = [
  { x: 0.0,   f: 0.02 },
  { x: 2.5,   f: 0.09 }, // Hack
  { x: 11.0,  f: 0.22 }, // Hog line
  { x: 26.0,  f: 0.42 }, // Guards area
  { x: 36.17, f: 0.65 }, // House front edge (TEE - 1.83m)
  { x: 39.83, f: 0.90 }, // House back edge (TEE + 1.83m)
  { x: 45.72, f: 0.98 }  // Back board
];

export function worldToStylizedX(x) {
  for (let i = 0; i < STYLIZED_X_POINTS.length - 1; i++) {
    const p1 = STYLIZED_X_POINTS[i];
    const p2 = STYLIZED_X_POINTS[i + 1];
    if (x >= p1.x && x <= p2.x) {
      const t = (x - p1.x) / (p2.x - p1.x);
      return p1.f + t * (p2.f - p1.f);
    }
  }
  if (x < 0) return STYLIZED_X_POINTS[0].f;
  return STYLIZED_X_POINTS[STYLIZED_X_POINTS.length - 1].f;
}

export function stylizedToWorldX(f) {
  for (let i = 0; i < STYLIZED_X_POINTS.length - 1; i++) {
    const p1 = STYLIZED_X_POINTS[i];
    const p2 = STYLIZED_X_POINTS[i + 1];
    if (f >= p1.f && f <= p2.f) {
      const t = (f - p1.f) / (p2.f - p1.f);
      return p1.x + t * (p2.x - p1.x);
    }
  }
  if (f < STYLIZED_X_POINTS[0].f) return STYLIZED_X_POINTS[0].x;
  return STYLIZED_X_POINTS[STYLIZED_X_POINTS.length - 1].x;
}

export function drawGame(ctx, state, view = { scale: 1, x: 0, y: 0 }, aim = { x: 38, y: 2.5 }, power = 0.5, spin = 0, shotTypeName = 'Draw', sweeping = false, shotName = null) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;

  // Clear background
  ctx.fillStyle = '#080e1a';
  ctx.fillRect(0, 0, width, height);

  // Layout margins for sheet inside 1280x720 canvas
  const marginL = 60;
  const marginR = 60;
  const marginT = 90;
  const marginB = 55;
  const drawWidth = width - marginL - marginR;
  const drawHeight = height - marginT - marginB;

  function toCanvas(x, y) {
    const fx = worldToStylizedX(x);
    const fy = y / SHEET_WIDTH;
    return {
      px: marginL + fx * drawWidth,
      py: marginT + fy * drawHeight
    };
  }

  // 1. Draw Rink / Sheet Surface & Alive Ice Texture
  const sheetTopLeft = toCanvas(0, 0);
  const sheetBottomRight = toCanvas(SHEET_LENGTH, SHEET_WIDTH);
  const sheetW = sheetBottomRight.px - sheetTopLeft.px;
  const sheetH = sheetBottomRight.py - sheetTopLeft.py;

  const iceGrad = ctx.createLinearGradient(sheetTopLeft.px, sheetTopLeft.py, sheetBottomRight.px, sheetBottomRight.py);
  iceGrad.addColorStop(0, '#e0f2fe');
  iceGrad.addColorStop(0.3, '#f0f9ff');
  iceGrad.addColorStop(0.7, '#e0f2fe');
  iceGrad.addColorStop(1, '#bae6fd');
  ctx.fillStyle = iceGrad;
  ctx.fillRect(sheetTopLeft.px, sheetTopLeft.py, sheetW, sheetH);

  // Pebble speckle texture (alive ice)
  ctx.fillStyle = 'rgba(14, 116, 144, 0.12)';
  for (let i = 0; i < 700; i++) {
    const px = sheetTopLeft.px + ((i * 137.5) % sheetW);
    const py = sheetTopLeft.py + ((i * 93.3) % sheetH);
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  for (let i = 0; i < 350; i++) {
    const px = sheetTopLeft.px + ((i * 211.3) % sheetW);
    const py = sheetTopLeft.py + ((i * 149.7) % sheetH);
    ctx.fillRect(px, py, 1.5, 1.5);
  }

  // Side boards & rink character (sponsor text PEBBLESTORM & crowd dots)
  drawRinkBoardsAndCrowd(ctx, sheetTopLeft.px, sheetTopLeft.py, sheetW, sheetH);

  // 2. Ice Markings & Lines
  // Center line
  const centerStart = toCanvas(0, SHEET_WIDTH / 2);
  const centerEnd = toCanvas(SHEET_LENGTH, SHEET_WIDTH / 2);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(centerStart.px, centerStart.py);
  ctx.lineTo(centerEnd.px, centerEnd.py);
  ctx.stroke();

  // Hog lines
  const hog1 = toCanvas(HOG_LINE_X, 0);
  const hog1Bottom = toCanvas(HOG_LINE_X, SHEET_WIDTH);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hog1.px, hog1.py);
  ctx.lineTo(hog1Bottom.px, hog1Bottom.py);
  ctx.stroke();

  const hog2X = SHEET_LENGTH - HOG_LINE_X;
  const hog2 = toCanvas(hog2X, 0);
  const hog2Bottom = toCanvas(hog2X, SHEET_WIDTH);
  ctx.beginPath();
  ctx.moveTo(hog2.px, hog2.py);
  ctx.lineTo(hog2Bottom.px, hog2Bottom.py);
  ctx.stroke();

  // Tee line
  const teeLineTop = toCanvas(TEE_X, 0);
  const teeLineBottom = toCanvas(TEE_X, SHEET_WIDTH);
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(teeLineTop.px, teeLineTop.py);
  ctx.lineTo(teeLineBottom.px, teeLineBottom.py);
  ctx.stroke();

  // Back line
  const backLineX = 39.83;
  const backTop = toCanvas(backLineX, 0);
  const backBottom = toCanvas(backLineX, SHEET_WIDTH);
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(backTop.px, backTop.py);
  ctx.lineTo(backBottom.px, backBottom.py);
  ctx.stroke();

  // House Rings at TEE_X, TEE_Y (4 Concentric Rings, Outer radius >= 150px)
  const houseCenter = toCanvas(TEE_X, TEE_Y);
  const baseOuterRadius = 175; // 175px radius >= 150px requirement
  const ringScales = [
    { radius: baseOuterRadius, color: '#2563eb', border: '#1d4ed8' }, // outer blue ring band
    { radius: baseOuterRadius * (1.22 / 1.83), color: '#f8fafc', border: '#cbd5e1' }, // white band
    { radius: baseOuterRadius * (0.61 / 1.83), color: '#dc2626', border: '#b91c1c' }, // red band
    { radius: baseOuterRadius * (0.15 / 1.83), color: '#f8fafc', border: '#94a3b8' }  // white center button
  ];

  // Draw rings from outer to inner
  for (let i = 0; i < ringScales.length; i++) {
    const ring = ringScales[i];
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(houseCenter.px, houseCenter.py, ring.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ring.border;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Tee cross (crisp crosshairs at tee center)
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(houseCenter.px - 18, houseCenter.py);
  ctx.lineTo(houseCenter.px + 18, houseCenter.py);
  ctx.moveTo(houseCenter.px, houseCenter.py - 18);
  ctx.lineTo(houseCenter.px, houseCenter.py + 18);
  ctx.stroke();

  // Tee center dot
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(houseCenter.px, houseCenter.py, 4, 0, Math.PI * 2);
  ctx.fill();

  // Hack left & right
  const hackPos = toCanvas(HACK_X, HACK_Y);
  ctx.fillStyle = '#475569';
  ctx.fillRect(hackPos.px - 10, hackPos.py - 24, 20, 48);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  ctx.strokeRect(hackPos.px - 10, hackPos.py - 24, 20, 48);

  // 3. Glowing Friction Lanes (translucent amber melted grooves with soft edges)
  if (state && state.frictionLanes) {
    state.frictionLanes.forEach(lane => {
      const p = toCanvas(lane.x, lane.y);
      const grad = ctx.createRadialGradient(p.px, p.py, 0, p.px, p.py, 42);
      grad.addColorStop(0, `rgba(245, 158, 11, ${Math.max(0.4, (lane.intensity || 0.8) * 0.5)})`);
      grad.addColorStop(0.6, `rgba(251, 191, 36, ${Math.max(0.2, (lane.intensity || 0.8) * 0.25)})`);
      grad.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.px, p.py, 42, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 4. Brush Trails (wide translucent swept path behind sliding stone)
  if (state && state.brushTrails) {
    state.brushTrails.forEach(bt => {
      const p = toCanvas(bt.x, bt.y);
      const trailGrad = ctx.createRadialGradient(p.px, p.py, 0, p.px, p.py, 22);
      const trailColor = bt.team === 0 ? 'rgba(245, 158, 11, 0.5)' : 'rgba(6, 182, 212, 0.5)';
      trailGrad.addColorStop(0, trailColor);
      trailGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = trailGrad;
      ctx.beginPath();
      ctx.arc(p.px, p.py, 22, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 5. Stones (Large granite discs >= 34px diameter -> radius 22px = 44px diameter)
  if (state && state.stones) {
    state.stones.forEach(stone => {
      const p = toCanvas(stone.x, stone.y);
      const r = 22; // 22px radius = 44px diameter
      const teamConfig = TEAMS[stone.team] || TEAMS[0];

      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.arc(p.px + 5, p.py + 5, r, 0, Math.PI * 2);
      ctx.fill();

      // Granite body gradient
      const graniteGrad = ctx.createRadialGradient(p.px - 5, p.py - 5, 4, p.px, p.py, r);
      graniteGrad.addColorStop(0, '#e2e8f0');
      graniteGrad.addColorStop(0.5, '#64748b');
      graniteGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = graniteGrad;
      ctx.beginPath();
      ctx.arc(p.px, p.py, r, 0, Math.PI * 2);
      ctx.fill();

      // Team colored striking ring
      ctx.strokeStyle = teamConfig.color;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(p.px, p.py, r * 0.74, 0, Math.PI * 2);
      ctx.stroke();

      // Inner granite core
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(p.px, p.py, r * 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Handle bar
      ctx.fillStyle = teamConfig.darkColor;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(p.px - 10, p.py - 4, 20, 8, 4) : ctx.rect(p.px - 10, p.py - 4, 20, 8);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Draw sweeper figures if stone is sliding
      if (stone.state === 'sliding') {
        drawSweepers(ctx, p.px, p.py, sweeping, teamConfig.color);
      }
    });
  }

  // 6. Aim Trajectory Preview (dashed curl curve from hack/stone toward house in start and play staging / aiming)
  if (state && (state.phase === 'aiming' || shotName === 'start' || shotName === 'play' || state.phase === 'sliding') && aim) {
    const start = toCanvas(HACK_X, HACK_Y);
    const target = toCanvas(aim.x, aim.y);

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.9)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(start.px, start.py);

    const midX = (start.px + target.px) / 2;
    const midY = (start.py + target.py) / 2 - ((spin || 0) * 60 * power);
    ctx.quadraticCurveTo(midX, midY, target.px, target.py);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crosshair target
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(target.px, target.py, 18, 0, Math.PI * 2);
    ctx.moveTo(target.px - 22, target.py); ctx.lineTo(target.px + 22, target.py);
    ctx.moveTo(target.px, target.py - 22); ctx.lineTo(target.px, target.py + 22);
    ctx.stroke();
  }

  // 7. Scoreboard & End Game / End Shot Overlay (mini table in end shot)
  if (state && (state.phase === 'end_game' || state.phase === 'puzzle_result' || shotName === 'end')) {
    drawScoreboardOverlay(ctx, state);
  }

  // 8. Top HUD (No overlapping text at top right, power & spin meters fully inside canvas)
  drawHud(ctx, state, power, spin, shotTypeName);

  // 9. Bottom Control Strip
  drawBottomStrip(ctx);
}

function drawRinkBoardsAndCrowd(ctx, sx, sy, sw, sh) {
  // Boards border
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 8;
  ctx.strokeRect(sx - 6, sy - 6, sw + 12, sh + 12);

  // Sponsor text PEBBLESTORM repeating along top board
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const sponsorText = 'PEBBLESTORM CURLING  •  PEBBLESTORM CURLING  •  PEBBLESTORM CURLING  •  PEBBLESTORM CURLING';
  ctx.fillText(sponsorText, sx + sw / 2, sy - 12);
  ctx.fillText(sponsorText, sx + sw / 2, sy + sh + 20);

  // Crowd dots along top and bottom edges outside canvas
  ctx.fillStyle = '#64748b';
  for (let x = sx + 20; x < sx + sw; x += 35) {
    ctx.beginPath();
    ctx.arc(x, sy - 22, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, sy + sh + 32, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSweepers(ctx, stoneX, stoneY, sweeping, color) {
  ctx.save();
  // Sweeper 1 (top)
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(stoneX - 32, stoneY - 26, 6, 0, Math.PI * 2); // head
  ctx.fill();
  ctx.fillRect(stoneX - 35, stoneY - 20, 6, 12); // body

  // Sweeper 2 (bottom)
  ctx.beginPath();
  ctx.arc(stoneX - 32, stoneY + 26, 6, 0, Math.PI * 2); // head
  ctx.fill();
  ctx.fillRect(stoneX - 35, stoneY + 8, 6, 12); // body

  // Brooms angled toward stone
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(stoneX - 45, stoneY - 34);
  ctx.lineTo(stoneX - 18, stoneY - 18);
  ctx.moveTo(stoneX - 45, stoneY + 34);
  ctx.lineTo(stoneX - 18, stoneY + 18);
  ctx.stroke();

  if (sweeping) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(stoneX - 52, stoneY - 38); ctx.lineTo(stoneX - 42, stoneY - 32);
    ctx.moveTo(stoneX - 52, stoneY + 38); ctx.lineTo(stoneX - 42, stoneY + 32);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawScoreboardOverlay(ctx, state) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;

  // Semi-transparent backdrop
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(width / 2 - 320, height / 2 - 160, 640, 320);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.strokeRect(width / 2 - 320, height / 2 - 160, 640, 320);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PEBBLESTORM CURLING - OFFICIAL SCOREBOARD', width / 2, height / 2 - 120);

  // Mini end-by-end table (Ends 1 to 8)
  const ends = [1, 2, 3, 4, 5, 6, 7, 8];
  const scoresAmber = state && state.endScores ? state.endScores.map(e => e[0]) : [1, 0, 2, 0, 1, 2, 0, 1];
  const scoresTeal = state && state.endScores ? state.endScores.map(e => e[1]) : [0, 1, 0, 1, 0, 0, 3, 1];
  const totalAmber = state ? state.scores[0] : 7;
  const totalTeal = state ? state.scores[1] : 6;

  const startX = width / 2 - 260;
  const startY = height / 2 - 75;
  const cellW = 55;
  const cellH = 30;

  // Table header (Ends)
  ctx.fillStyle = '#334155';
  ctx.fillRect(startX, startY, cellW * 9 + 60, cellH);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Team / End', startX + 10, startY + 20);

  for (let i = 0; i < 8; i++) {
    ctx.textAlign = 'center';
    ctx.fillText(`${ends[i]}`, startX + cellW * (i + 1) + 30, startY + 20);
  }
  ctx.fillText('Total', startX + cellW * 9 + 30, startY + 20);

  // Row 1: Amber
  ctx.fillStyle = 'rgba(245, 158, 11, 0.15)';
  ctx.fillRect(startX, startY + cellH + 5, cellW * 9 + 60, cellH);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('AMBER', startX + 10, startY + cellH + 26);

  for (let i = 0; i < 8; i++) {
    ctx.textAlign = 'center';
    ctx.fillText(`${scoresAmber[i] !== undefined ? scoresAmber[i] : '-'}` , startX + cellW * (i + 1) + 30, startY + cellH + 26);
  }
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${totalAmber}`, startX + cellW * 9 + 30, startY + cellH + 26);

  // Row 2: Teal
  ctx.fillStyle = 'rgba(6, 182, 212, 0.15)';
  ctx.fillRect(startX, startY + cellH * 2 + 10, cellW * 9 + 60, cellH);
  ctx.fillStyle = '#06b6d4';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TEAL', startX + 10, startY + cellH * 2 + 31);

  for (let i = 0; i < 8; i++) {
    ctx.textAlign = 'center';
    ctx.fillText(`${scoresTeal[i] !== undefined ? scoresTeal[i] : '-'}` , startX + cellW * (i + 1) + 30, startY + cellH * 2 + 31);
  }
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${totalTeal}`, startX + cellW * 9 + 30, startY + cellH * 2 + 31);

  // Winner Banner
  const winner = totalAmber > totalTeal ? 'AMBER TEAM WINS THE CHAMPIONSHIP!' : (totalTeal > totalAmber ? 'TEAL TEAM WINS THE CHAMPIONSHIP!' : 'MATCH TIED!');
  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(winner, width / 2, height / 2 + 85);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Press R to restart match | P for next puzzle', width / 2, height / 2 + 122);
}

function drawHud(ctx, state, power, spin, shotTypeName) {
  const width = ctx.canvas.width;

  // Header background bar (height 78px)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
  ctx.fillRect(0, 0, width, 78);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 78); ctx.lineTo(width, 78);
  ctx.stroke();

  // Title & Sub-info (Row 1)
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PEBBLESTORM', 20, 26);

  const endText = state ? `END ${state.currentEnd}/8` : 'END 1/8';
  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(endText, 20, 56);

  const hammerTeam = state && state.hammer === 0 ? 'Amber' : 'Teal';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`HAMMER: ${hammerTeam}`, 125, 56);

  ctx.fillStyle = '#f59e0b';
  ctx.fillText(`Amber: ${state ? state.scores[0] : 0}`, 260, 56);
  ctx.fillStyle = '#06b6d4';
  ctx.fillText(`Teal: ${state ? state.scores[1] : 0}`, 350, 56);

  const iceName = state && state.iceCondition ? state.iceCondition.name : 'Pristine Pebble';
  ctx.fillStyle = '#c084fc';
  ctx.fillText(`Ice: ${iceName}`, 450, 56);

  ctx.fillStyle = '#34d399';
  ctx.fillText(`Shot: ${shotTypeName}`, 650, 56);

  // Power & Spin meters (Placed safely at x=770 to x=970, fully inside canvas, zero overlap)
  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(`Power: ${Math.round((power || 0.5) * 100)}%`, 770, 26);
  ctx.fillStyle = '#334155';
  ctx.fillRect(770, 34, 110, 16);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(770, 34, 110 * (power || 0.5), 16);

  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`Spin: ${spin || 0}`, 900, 26);
  ctx.fillStyle = '#334155';
  ctx.fillRect(900, 34, 90, 16);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(900, 34, 45 + (spin || 0) * 45, 16);

  // Message line (Placed below HUD bar at y = 94, never overlapping meters)
  if (state && state.message) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(width / 2 - 300, 80, 600, 22);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.strokeRect(width / 2 - 300, 80, 600, 22);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, width / 2, 95);
  }
}

function drawBottomStrip(ctx) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
  ctx.fillRect(0, height - 38, width, 38);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, height - 38); ctx.lineTo(width, height - 38);
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Controls: Mouse Aim | Drag Power | A/D Spin | SPACE Sweep | 1-4 Shot | ENTER Throw | R Restart | P Puzzle | M Mode', 20, height - 14);

  ctx.textAlign = 'right';
  ctx.fillText('8 Ends | 128 Stones | 24 Puzzles | 6 Ice Conditions', width - 20, height - 14);
}
