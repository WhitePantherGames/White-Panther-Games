const difficulties = {
  easy: { width: 8, height: 8, mines: 10, name: 'EASY' },
  medium: { width: 12, height: 12, mines: 20, name: 'MEDIUM' },
  hard: { width: 16, height: 16, mines: 40, name: 'HARD' }
};

let currentDiff = 'easy';
let config = difficulties[currentDiff];

let board = [];
let gameOver = false;
let gameWon = false;
let firstClick = true;
let flagsCount = 0;
let timerVal = 0;
let timerInterval = null;
let mobileMode = 'dig'; // 'dig' or 'flag'
let isMuted = false;
let audioCtx = null;

// DOM Elements
const gridEl = document.getElementById('grid');
const minesCountEl = document.getElementById('mines-count');
const timerEl = document.getElementById('timer');
const modeDisplayEl = document.getElementById('mode-display');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const diffBtns = document.querySelectorAll('.diff-btn');
const modeToggleBtn = document.getElementById('mode-toggle-btn');
const restartBtn = document.getElementById('restart-btn');

// Audio Setup
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playSound(type) {
  if (isMuted) return;
  initAudio();
  if (!audioCtx) return;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  const now = audioCtx.currentTime;

  if (type === 'click') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.05);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.05);
    osc.start(now);
    osc.stop(now + 0.05);
  } else if (type === 'flag') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.setValueAtTime(900, now + 0.05);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (type === 'hit') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.3);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === 'win') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.setValueAtTime(450, now + 0.1);
    osc.frequency.setValueAtTime(600, now + 0.2);
    osc.frequency.setValueAtTime(900, now + 0.3);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.5);
    osc.start(now);
    osc.stop(now + 0.5);
  }
}

// Init Game State
function initGame() {
  config = difficulties[currentDiff];
  board = [];
  gameOver = false;
  gameWon = false;
  firstClick = true;
  flagsCount = 0;
  timerVal = 0;
  clearInterval(timerInterval);
  timerEl.textContent = '000';
  updateMinesDisplay();
  modeDisplayEl.textContent = config.name;

  gridEl.style.gridTemplateColumns = `repeat(${config.width}, 1fr)`;
  gridEl.innerHTML = '';

  for (let r = 0; r < config.height; r++) {
    const row = [];
    for (let c = 0; c < config.width; c++) {
      const cellData = {
        r,
        c,
        mine: false,
        revealed: false,
        flagged: false,
        neighborMines: 0,
        element: null
      };

      const cellEl = document.createElement('div');
      cellEl.className = 'cell';
      cellEl.dataset.r = r;
      cellEl.dataset.c = c;

      // Desktop Listeners
      cellEl.addEventListener('click', (e) => handleCellClick(r, c));
      cellEl.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        handleCellRightClick(r, c);
      });

      cellData.element = cellEl;
      gridEl.appendChild(cellEl);
      row.push(cellData);
    }
    board.push(row);
  }

  overlay.style.display = 'none';
}

function placeMines(excludeR, excludeC) {
  let placed = 0;
  while (placed < config.mines) {
    const r = Math.floor(Math.random() * config.height);
    const c = Math.floor(Math.random() * config.width);

    // Don't place on first click or immediate neighbors for safety
    if (Math.abs(r - excludeR) <= 1 && Math.abs(c - excludeC) <= 1) continue;

    if (!board[r][c].mine) {
      board[r][c].mine = true;
      placed++;
    }
  }

  // Calculate neighbors
  for (let r = 0; r < config.height; r++) {
    for (let c = 0; c < config.width; c++) {
      if (!board[r][c].mine) {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < config.height && nc >= 0 && nc < config.width) {
              if (board[nr][nc].mine) count++;
            }
          }
        }
        board[r][c].neighborMines = count;
      }
    }
  }
}

function startTimer() {
  timerInterval = setInterval(() => {
    if (timerVal < 999) {
      timerVal++;
      timerEl.textContent = String(timerVal).padStart(3, '0');
    }
  }, 1000);
}

function handleCellClick(r, c) {
  if (gameOver || gameWon) return;
  const cell = board[r][c];

  if (mobileMode === 'flag') {
    handleCellRightClick(r, c);
    return;
  }

  if (cell.flagged || cell.revealed) return;

  if (firstClick) {
    initAudio();
    placeMines(r, c);
    startTimer();
    firstClick = false;
  }

  if (cell.mine) {
    revealMines();
    triggerGameOver(false);
    return;
  }

  revealCell(r, c);
  playSound('click');
  checkWinCondition();
}

function handleCellRightClick(r, c) {
  if (gameOver || gameWon) return;
  const cell = board[r][c];
  if (cell.revealed) return;

  if (firstClick && mobileMode === 'flag') {
    // Allow flagging even before first click starts timer safely
    firstClick = false;
    placeMines(r, c);
    startTimer();
  }

  cell.flagged = !cell.flagged;
  if (cell.flagged) {
    flagsCount++;
    cell.element.classList.add('flagged');
    cell.element.textContent = '🚩';
    playSound('flag');
  } else {
    flagsCount--;
    cell.element.classList.remove('flagged');
    cell.element.textContent = '';
    playSound('click');
  }
  updateMinesDisplay();
  checkWinCondition();
}

function revealCell(r, c) {
  const cell = board[r][c];
  if (cell.revealed || cell.flagged) return;

  cell.revealed = true;
  cell.element.classList.add('revealed');
  cell.element.textContent = '';

  if (cell.neighborMines > 0) {
    cell.element.textContent = cell.neighborMines;
    cell.element.setAttribute('data-val', cell.neighborMines);
  } else {
    // Flood fill
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < config.height && nc >= 0 && nc < config.width) {
          if (!board[nr][nc].revealed) {
            revealCell(nr, nc);
          }
        }
      }
    }
  }
}

function revealMines() {
  for (let r = 0; r < config.height; r++) {
    for (let c = 0; c < config.width; c++) {
      const cell = board[r][c];
      if (cell.mine) {
        cell.element.classList.add('mine');
        cell.element.textContent = '💣';
      } else if (cell.flagged && !cell.mine) {
        cell.element.textContent = '❌';
      }
    }
  }
}

function updateMinesDisplay() {
  const remaining = config.mines - flagsCount;
  minesCountEl.textContent = String(remaining);
}

function checkWinCondition() {
  let won = true;
  for (let r = 0; r < config.height; r++) {
    for (let c = 0; c < config.width; c++) {
      const cell = board[r][c];
      if (!cell.mine && !cell.revealed) {
        won = false;
        break;
      }
    }
    if (!won) break;
  }

  if (won) {
    triggerGameOver(true);
  }
}

function triggerGameOver(won) {
  gameOver = !won;
  gameWon = won;
  clearInterval(timerInterval);

  if (won) {
    playSound('win');
    overlayTitle.textContent = 'SYSTEM SECURED!';
    overlayDesc.textContent = `All malware successfully purged in ${timerVal}s.`;
  } else {
    playSound('hit');
    overlayTitle.textContent = 'SYSTEM BREACHED';
    overlayDesc.textContent = 'Malware detonated. Grid compromised.';
  }

  startBtn.textContent = 'RESTART SYSTEM';
  overlay.style.display = 'flex';
}

// Event Listeners
// Event Listeners
diffBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    diffBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentDiff = btn.dataset.diff;
    initGame();
  });
});

// Set initial active diff button safely
document.querySelector(`.diff-btn[data-diff="${currentDiff}"]`)?.classList.add('active');

startBtn?.addEventListener('click', () => {
  initGame();
});

restartBtn?.addEventListener('click', () => {
  initGame();
});

modeToggleBtn?.addEventListener('click', () => {
  if (mobileMode === 'dig') {
    mobileMode = 'flag';
    modeToggleBtn.textContent = 'MODE: FLAG 🚩';
    modeToggleBtn.style.borderColor = 'var(--danger)';
    modeToggleBtn.style.color = 'var(--danger)';
  } else {
    mobileMode = 'dig';
    modeToggleBtn.textContent = 'MODE: DIG ⛏️';
    modeToggleBtn.style.borderColor = 'var(--accent)';
    modeToggleBtn.style.color = 'var(--accent)';
  }
  playSound('click');
});

muteBtn?.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

// Build the initial 8x8 grid on load
initGame();
