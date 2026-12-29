/**
 * Pebblestorm Curling - Input Handling (Mouse & Keyboard)
 * Supports mouse aim/power drag, A/D or arrow spin, space sweeping, shot types 1-4, throw, restart, puzzle, mode toggle.
 */

export function attachInput(canvas, handlers) {
  let mouseX = 0;
  let mouseY = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;

  // Convert client coordinates to curling sheet world coordinates (0 to 45.72, 0 to 5.0)
  function getSheetCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    
    // Canvas internal resolution vs display resolution mapping
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const canvasX = clientX * scaleX;
    const canvasY = clientY * scaleY;

    // Sheet area mapping (assume sheet occupies most of canvas with margins)
    const marginL = 80;
    const marginR = 80;
    const marginT = 100;
    const marginB = 80;
    
    const drawWidth = canvas.width - marginL - marginR;
    const drawHeight = canvas.height - marginT - marginB;

    const sheetX = ((canvasX - marginL) / drawWidth) * 45.72;
    const sheetY = ((canvasY - marginT) / drawHeight) * 5.0;

    return {
      x: Math.max(0, Math.min(45.72, sheetX)),
      y: Math.max(0, Math.min(5.0, sheetY))
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const coords = getSheetCoords(e);
    mouseX = coords.x;
    mouseY = coords.y;

    if (handlers.onAimMove) {
      handlers.onAimMove(mouseX, mouseY);
    }

    if (isDragging && handlers.onPowerDrag) {
      const dx = mouseX - dragStartX;
      const dy = mouseY - dragStartY;
      const dist = Math.hypot(dx, dy);
      const power = Math.min(1.0, Math.max(0.1, dist / 15.0));
      handlers.onPowerDrag(power);
    }
  });

  canvas.addEventListener('mousedown', (e) => {
    const coords = getSheetCoords(e);
    dragStartX = coords.x;
    dragStartY = coords.y;
    isDragging = true;
    if (handlers.onAimClick) {
      handlers.onAimClick(coords.x, coords.y);
    }
  });

  canvas.addEventListener('mouseup', () => {
    isDragging = false;
  });

  canvas.addEventListener('mouseleave', () => {
    isDragging = false;
  });

  // Touch support for mobile/tablets
  canvas.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0) {
      const touch = e.touches[0];
      const coords = getSheetCoords(touch);
      mouseX = coords.x;
      mouseY = coords.y;
      if (handlers.onAimMove) handlers.onAimMove(mouseX, mouseY);
    }
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;

    if (e.code === 'Space') {
      if (handlers.onSweepStart) handlers.onSweepStart();
      e.preventDefault();
    } else if (e.code === 'Enter' || e.code === 'KeyT') {
      if (handlers.onThrow) handlers.onThrow();
      e.preventDefault();
    } else if (e.code === 'KeyR') {
      if (handlers.onRestart) handlers.onRestart();
      e.preventDefault();
    } else if (e.code === 'KeyP') {
      if (handlers.onNextPuzzle) handlers.onNextPuzzle();
      e.preventDefault();
    } else if (e.code === 'KeyM') {
      if (handlers.onModeToggle) handlers.onModeToggle();
      e.preventDefault();
    } else if (e.code === 'Digit1' || e.code === 'Numpad1') {
      if (handlers.onSelectShotType) handlers.onSelectShotType(0); // Draw
    } else if (e.code === 'Digit2' || e.code === 'Numpad2') {
      if (handlers.onSelectShotType) handlers.onSelectShotType(1); // Takeout
    } else if (e.code === 'Digit3' || e.code === 'Numpad3') {
      if (handlers.onSelectShotType) handlers.onSelectShotType(2); // Guard
    } else if (e.code === 'Digit4' || e.code === 'Numpad4') {
      if (handlers.onSelectShotType) handlers.onSelectShotType(3); // Freeze
    } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
      if (handlers.onSpinAdjust) handlers.onSpinAdjust(-0.2);
    } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
      if (handlers.onSpinAdjust) handlers.onSpinAdjust(0.2);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      if (handlers.onSweepEnd) handlers.onSweepEnd();
      e.preventDefault();
    }
  });

  return {
    getAim() {
      return { x: mouseX, y: mouseY };
    }
  };
}
