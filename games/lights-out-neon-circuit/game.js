const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('start-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const levelVal = document.getElementById('level-val');
const movesVal = document.getElementById('moves-val');
const bestVal = document.getElementById('best-val');
const muteBtn = document.getElementById('mute-btn');
const hintBtn = document.getElementById('hint-btn');
const resetBtn = document.getElementById('reset-btn');

let audioCtx = null;
let isMuted = false;

let gameState = 'START';
let grid = [];
let gridSize = 3;
let level = 1;
let moves = 0;
let bestMoves = localStorage.getItem('neon_circuit_best') || 0;
bestVal.textContent = bestMoves;

let solutionMoves = new Set();
let hintCell = null;
let levelClearBanner = '';

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playTone(freq, type, duration, gainVal = 0.1) {
  if (isMuted || !audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    console.error(e);
  }
}

const sounds = {
  click: () => playTone(440, 'sine', 0.1, 0.08),
  toggle: () => playTone(659.25, 'triangle', 0.15, 0.08),
  win: () => {
    if (isMuted || !audioCtx) return;
    setTimeout(() => playTone(523.25, 'sine', 0.1, 0.1), 0);
    setTimeout(() => playTone(659.25, 'sine', 0.1, 0.1), 100);
    setTimeout(() => playTone(783.99, 'sine', 0.2, 0.1), 200);
  },
  start: () => playTone(330, 'square', 0.2, 0.05)
};

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

if (hintBtn) {
  hintBtn.addEventListener('click', () => {
    if (gameState !== 'PLAYING' || levelClearBanner || solutionMoves.size === 0) return;
    const firstKey = solutionMoves.values().next().value;
    const [r, c] = firstKey.split(',').map(Number);
    hintCell = { r, c };
    sounds.click();
  });
}

if (resetBtn) {
  resetBtn.addEventListener('click', () => {
    if (gameState !== 'PLAYING' || levelClearBanner) return;
    sounds.click();
    initLevel(level);
  });
}

function getGridSizeForLevel(lvl) {
  if (lvl <= 3) return 3;
  if (lvl <= 6) return 4;
  return 5;
}

function recordToggleKey(r, c) {
  const key = `${r},${c}`;
  if (solutionMoves.has(key)) {
    solutionMoves.delete(key);
  } else {
    solutionMoves.add(key);
  }
}

function initLevel(lvl) {
  gridSize = getGridSizeForLevel(lvl);
  grid = [];
  solutionMoves.clear();
  hintCell = null;

  for (let r = 0; r < gridSize; r++) {
    grid[r] = [];
    for (let c = 0; c < gridSize; c++) {
      grid[r][c] = false;
    }
  }

  // Gentle difficulty curve: Level 1 = 1 move, Level 2 = 2 moves, Level 3 = 3 moves...
  const numShuffles = lvl <= 3 ? lvl : Math.min(gridSize + lvl, 9);
  for (let i = 0; i < numShuffles; i++) {
    const rr = Math.floor(Math.random() * gridSize);
    const rc = Math.floor(Math.random() * gridSize);
    toggleCellAndNeighbors(rr, rc, false);
  }

  if (checkWin()) {
    const rr = Math.floor(Math.random() * gridSize);
    const rc = Math.floor(Math.random() * gridSize);
    toggleCellAndNeighbors(rr, rc, false);
  }

  moves = 0;
  levelVal.textContent = level;
  movesVal.textContent = moves;
}

function toggleCellAndNeighbors(r, c, playSound = true) {
  const dirs = [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]];
  for (const d of dirs) {
    const nr = r + d[0];
    const nc = c + d[1];
    if (nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize) {
      grid[nr][nc] = !grid[nr][nc];
    }
  }
  recordToggleKey(r, c);
  if (hintCell && hintCell.r === r && hintCell.c === c) {
    hintCell = null;
  }
  if (playSound) {
    sounds.toggle();
  }
}

function checkWin() {
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (grid[r][c]) return false;
    }
  }
  return true;
}

function startGame() {
  initAudio();
  sounds.start();
  level = 1;
  levelClearBanner = '';
  initLevel(level);
  gameState = 'PLAYING';
  overlay.style.opacity = '0';
  overlay.style.pointerEvents = 'none';
}

startBtn.addEventListener('click', startGame);

function handleCanvasInteraction(clientX, clientY) {
  if (gameState !== 'PLAYING' || levelClearBanner) return;

  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  const x = (clientX - rect.left) * scaleX;
  const y = (clientY - rect.top) * scaleY;

  const cellSize = canvas.width / gridSize;
  const c = Math.floor(x / cellSize);
  const r = Math.floor(y / cellSize);

  if (r >= 0 && r < gridSize && c >= 0 && c < gridSize) {
    toggleCellAndNeighbors(r, c);
    moves++;
    movesVal.textContent = moves;

    if (checkWin()) {
      sounds.win();
      if (level >= 8) {
        gameState = 'WIN';
        overlayTitle.textContent = 'CIRCUIT MASTER!';
        overlayDesc.textContent = `You completed all circuits in ${moves} moves!`;
        startBtn.textContent = 'PLAY AGAIN';
        overlay.style.opacity = '1';
        overlay.style.pointerEvents = 'auto';
      } else {
        const clearedLevel = level;
        levelClearBanner = `LEVEL ${clearedLevel} CLEARED!`;
        if (bestMoves === 0 || moves < bestMoves) {
          bestMoves = moves;
          localStorage.setItem('neon_circuit_best', bestMoves);
          bestVal.textContent = bestMoves;
        }
        setTimeout(() => {
          levelClearBanner = '';
          level++;
          initLevel(level);
        }, 950);
      }
    }
  }
}

canvas.addEventListener('click', (e) => {
  handleCanvasInteraction(e.clientX, e.clientY);
});

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  if (e.changedTouches.length > 0) {
    const touch = e.changedTouches[0];
    handleCanvasInteraction(touch.clientX, touch.clientY);
  }
}, { passive: false });

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (gameState === 'START' || gameState === 'PLAYING' || gameState === 'WIN') {
    const cellSize = canvas.width / gridSize;
    const padding = 6;

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const x = c * cellSize + cellSize / 2;
        const y = r * cellSize + cellSize / 2;
        if (c < gridSize - 1) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + cellSize, y);
          ctx.stroke();
        }
        if (r < gridSize - 1) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + cellSize);
          ctx.stroke();
        }
      }
    }

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const x = c * cellSize + padding;
        const y = r * cellSize + padding;
        const size = cellSize - padding * 2;
        const radius = 8;
        const isOn = grid[r][c];

        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x, y, size, size, radius);
        } else {
          ctx.rect(x, y, size, size);
        }

        if (isOn) {
          ctx.fillStyle = '#22c55e';
          ctx.shadowColor = '#22c55e';
          ctx.shadowBlur = 15;
        } else {
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 5;
        }

        ctx.fill();
        if (!isOn) {
          ctx.stroke();
        }

        // Yellow Hint Ring if active
        if (hintCell && hintCell.r === r && hintCell.c === c) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 4;
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 14;
          ctx.stroke();
        }

        ctx.fillStyle = isOn ? '#ffffff' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size / 2, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    // Level Cleared Celebration Banner
    if (levelClearBanner) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(0, canvas.height / 2 - 36, canvas.width, 72);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, canvas.height / 2 - 36, canvas.width, 72);

      ctx.fillStyle = '#22c55e';
      ctx.shadowColor = '#22c55e';
      ctx.shadowBlur = 14;
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(levelClearBanner, canvas.width / 2, canvas.height / 2);
      ctx.restore();
    }
  }

  requestAnimationFrame(draw);
}

initLevel(1);
requestAnimationFrame(draw);
