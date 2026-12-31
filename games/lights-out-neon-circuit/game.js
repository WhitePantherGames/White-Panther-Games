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

let audioCtx = null;
let isMuted = false;

let gameState = 'START'; // START, PLAYING, GAMEOVER, WIN
let grid = [];
let gridSize = 3;
let level = 1;
let moves = 0;
let bestMoves = localStorage.getItem('neon_circuit_best') || 0;
bestVal.textContent = bestMoves;

// Sound Synthesizer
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

function getGridSizeForLevel(lvl) {
  if (lvl <= 2) return 3;
  if (lvl <= 5) return 4;
  return 5;
}

function initLevel(lvl) {
  gridSize = getGridSizeForLevel(lvl);
  grid = [];
  for (let r = 0; r < gridSize; r++) {
    grid[r] = [];
    for (let c = 0; c < gridSize; c++) {
      grid[r][c] = false;
    }
  }
  
  // Shuffle by making random valid moves
  let numShuffles = gridSize + Math.floor(lvl * 1.5);
  for (let i = 0; i < numShuffles; i++) {
    let rr = Math.floor(Math.random() * gridSize);
    let rc = Math.floor(Math.random() * gridSize);
    toggleCellAndNeighbors(rr, rc, false);
  }
  
  // Ensure it's not already solved
  if (checkWin()) {
    let rr = Math.floor(Math.random() * gridSize);
    let rc = Math.floor(Math.random() * gridSize);
    toggleCellAndNeighbors(rr, rc, false);
  }
  
  moves = 0;
  levelVal.textContent = level;
  movesVal.textContent = moves;
}

function toggleCellAndNeighbors(r, c, playSound = true) {
  const dirs = [[0,0], [0,1], [0,-1], [1,0], [-1,0]];
  for (let d of dirs) {
    let nr = r + d[0];
    let nc = c + d[1];
    if (nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize) {
      grid[nr][nc] = !grid[nr][nc];
    }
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
  initLevel(level);
  gameState = 'PLAYING';
  overlay.style.opacity = '0';
  overlay.style.pointerEvents = 'none';
}

startBtn.addEventListener('click', startGame);

// Input handling
function handleCanvasInteraction(clientX, clientY) {
  if (gameState !== 'PLAYING') return;
  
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
        level++;
        if (bestMoves === 0 || moves < bestMoves) {
          bestMoves = moves;
          localStorage.setItem('neon_circuit_best', bestMoves);
          bestVal.textContent = bestMoves;
        }
        setTimeout(() => {
          initLevel(level);
        }, 400);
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
}, {passive: false});

// Render Loop
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  if (gameState === 'START' || gameState === 'PLAYING' || gameState === 'WIN') {
    const cellSize = canvas.width / gridSize;
    const padding = 6;
    
    // Draw grid wires / connections
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        let x = c * cellSize + cellSize / 2;
        let y = r * cellSize + cellSize / 2;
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
    
    // Draw nodes
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        let x = c * cellSize + padding;
        let y = r * cellSize + padding;
        let size = cellSize - padding * 2;
        let radius = 8;
        
        let isOn = grid[r][c];
        
        ctx.save();
        ctx.beginPath();
        // Rounded rect for node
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
        
        // Inner glowing core symbol
        ctx.fillStyle = isOn ? '#ffffff' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size / 2, 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
      }
    }
  }
  
  requestAnimationFrame(draw);
}

requestAnimationFrame(draw);
