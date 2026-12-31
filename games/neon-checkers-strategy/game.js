const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('best-score');
const statusBar = document.getElementById('status-bar');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const muteBtn = document.getElementById('mute-btn');

let audioCtx = null;
let isMuted = false;
let score = parseInt(localStorage.getItem('neon_checkers_wins') || '0', 10);
let bestScore = parseInt(localStorage.getItem('neon_checkers_best') || '0', 10);

scoreEl.textContent = score;
bestScoreEl.textContent = bestScore;

// Game State
const BOARD_SIZE = 8;
let TILE_SIZE = canvas.width / BOARD_SIZE;
let board = [];
let turn = 'player'; // 'player' (cyan) or 'ai' (pink)
let selectedPiece = null;
let validMoves = [];
let gameState = 'start'; // 'start', 'playing', 'gameover'

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playSound(type) {
  if (isMuted || !audioCtx) return;
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  const now = audioCtx.currentTime;
  
  if (type === 'select') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.1);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (type === 'move') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.15);
    osc.start(now);
    osc.stop(now + 0.15);
  } else if (type === 'jump') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.2);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.2);
  } else if (type === 'win') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.setValueAtTime(659.25, now + 0.15); // E5
    osc.frequency.setValueAtTime(783.99, now + 0.3); // G5
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.5);
    osc.start(now);
    osc.stop(now + 0.5);
  } else if (type === 'lose') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.linearRampToValueAtTime(120, now + 0.4);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.4);
    osc.start(now);
    osc.stop(now + 0.4);
  }
}

function initBoard() {
  board = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    board[r] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) {
          board[r][c] = { player: 'ai', king: false };
        } else if (r > 4) {
          board[r][c] = { player: 'player', king: false };
        } else {
          board[r][c] = null;
        }
      } else {
        board[r][c] = null;
      }
    }
  }
}

function startGame() {
  initAudio();
  initBoard();
  turn = 'player';
  selectedPiece = null;
  validMoves = [];
  gameState = 'playing';
  overlay.classList.add('hidden');
  statusBar.textContent = "Your Turn (Cyan)";
  statusBar.style.color = "var(--accent-cyan)";
  draw();
}

function countPieces(player) {
  let count = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] && board[r][c].player === player) count++;
    }
  }
  return count;
}

function getValidMoves(r, c) {
  const piece = board[r][c];
  if (!piece) return [];
  
  let moves = [];
  let directions = [];
  
  if (piece.player === 'player' || piece.king) {
    directions.push([-1, -1], [-1, 1]);
  }
  if (piece.player === 'ai' || piece.king) {
    directions.push([1, -1], [1, 1]);
  }
  
  for (let [dr, dc] of directions) {
    let nr = r + dr;
    let nc = c + dc;
    if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
      if (!board[nr][nc]) {
        moves.push({ r: nr, c: nc, type: 'step' });
      } else if (board[nr][nc].player !== piece.player) {
        let nnr = nr + dr;
        let nnc = nc + dc;
        if (nnr >= 0 && nnr < BOARD_SIZE && nnc >= 0 && nnc < BOARD_SIZE && !board[nnr][nnc]) {
          moves.push({ r: nnr, c: nc, type: 'jump', jumpedR: nr, jumpedC: nc });
        }
      }
    }
  }
  return moves;
}

function hasAnyValidMoves(player) {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] && board[r][c].player === player) {
        if (getValidMoves(r, c).length > 0) return true;
      }
    }
  }
  return false;
}

function checkGameOver() {
  let pCount = countPieces('player');
  let aCount = countPieces('ai');
  
  if (pCount === 0 || !hasAnyValidMoves('player')) {
    endGame('ai');
    return true;
  }
  if (aCount === 0 || !hasAnyValidMoves('ai')) {
    endGame('player');
    return true;
  }
  return false;
}

function endGame(winner) {
  gameState = 'gameover';
  overlay.classList.remove('hidden');
  const modal = overlay.querySelector('.modal');
  
  if (winner === 'player') {
    playSound('win');
    score++;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('neon_checkers_best', bestScore);
    }
    localStorage.setItem('neon_checkers_wins', score);
    scoreEl.textContent = score;
    bestScoreEl.textContent = bestScore;
    modal.querySelector('h2').textContent = "Victory!";
    modal.querySelector('p').textContent = "You completely dominated the cyber grid.";
    statusBar.textContent = "Victory!";
  } else {
    playSound('lose');
    modal.querySelector('h2').textContent = "Defeat";
    modal.querySelector('p').textContent = "The AI outsmarted your defenses. Try again!";
    statusBar.textContent = "Defeat";
  }
  startBtn.textContent = "Play Again";
}

function makeMove(fromR, fromC, move) {
  let piece = board[fromR][fromC];
  board[fromR][fromC] = null;
  board[move.r][move.c] = piece;
  
  if (move.type === 'jump') {
    board[move.jumpedR][move.jumpedC] = null;
    playSound('jump');
  } else {
    playSound('move');
  }
  
  // King promotion
  if (piece.player === 'player' && move.r === 0) piece.king = true;
  if (piece.player === 'ai' && move.r === BOARD_SIZE - 1) piece.king = true;
  
  selectedPiece = null;
  validMoves = [];
  
  if (!checkGameOver()) {
    turn = turn === 'player' ? 'ai' : 'player';
    if (turn === 'ai') {
      statusBar.textContent = "AI Thinking...";
      statusBar.style.color = "var(--accent-pink)";
      setTimeout(aiTurn, 600);
    } else {
      statusBar.textContent = "Your Turn (Cyan)";
      statusBar.style.color = "var(--accent-cyan)";
    }
  }
}

function aiTurn() {
  if (gameState !== 'playing') return;
  
  let allMoves = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] && board[r][c].player === 'ai') {
        let moves = getValidMoves(r, c);
        for (let m of moves) {
          allMoves.push({ fromR: r, fromC: c, move: m });
        }
      }
    }
  }
  
  if (allMoves.length === 0) {
    checkGameOver();
    return;
  }
  
  // Prioritize jumps
  let jumpMoves = allMoves.filter(m => m.move.type === 'jump');
  let chosen;
  if (jumpMoves.length > 0) {
    chosen = jumpMoves[Math.floor(Math.random() * jumpMoves.length)];
  } else {
    chosen = allMoves[Math.floor(Math.random() * allMoves.length)];
  }
  
  makeMove(chosen.fromR, chosen.fromC, chosen.move);
  draw();
}

function getCanvasCoord(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.clientX || (e.touches && e.touches[0].clientX);
  const clientY = e.clientY || (e.touches && e.touches[0].clientY);
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const c = Math.floor(x / TILE_SIZE);
  const r = Math.floor(y / TILE_SIZE);
  return { r, c };
}

canvas.addEventListener('click', (e) => {
  if (gameState !== 'playing' || turn !== 'player') return;
  
  const { r, c } = getCanvasCoord(e);
  if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return;
  
  // Check if clicking a valid move target
  let clickedMove = validMoves.find(m => m.r === r && m.c === c);
  if (clickedMove && selectedPiece) {
    makeMove(selectedPiece.r, selectedPiece.c, clickedMove);
    draw();
    return;
  }
  
  // Select piece
  if (board[r][c] && board[r][c].player === 'player') {
    selectedPiece = { r, c };
    validMoves = getValidMoves(r, c);
    playSound('select');
    draw();
  } else {
    selectedPiece = null;
    validMoves = [];
    draw();
  }
});

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;
      
      // Draw Tile
      if ((r + c) % 2 === 0) {
        ctx.fillStyle = '#0f172a';
      } else {
        ctx.fillStyle = '#1e293b';
      }
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      
      // Highlight selected piece
      if (selectedPiece && selectedPiece.r === r && selectedPiece.c === c) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }
    }
  }
  
  // Highlight valid moves
  for (let vm of validMoves) {
    const x = vm.c * TILE_SIZE;
    const y = vm.r * TILE_SIZE;
    ctx.fillStyle = 'rgba(34, 197, 94, 0.4)';
    ctx.beginPath();
    ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, TILE_SIZE / 4, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // Draw pieces
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const piece = board[r][c];
      if (piece) {
        const x = c * TILE_SIZE + TILE_SIZE / 2;
        const y = r * TILE_SIZE + TILE_SIZE / 2;
        const radius = TILE_SIZE * 0.38;
        
        ctx.save();
        ctx.shadowBlur = 10;
        if (piece.player === 'player') {
          ctx.shadowColor = '#38bdf8';
          ctx.fillStyle = '#0284c7';
          ctx.strokeStyle = '#38bdf8';
        } else {
          ctx.shadowColor = '#ec4899';
          ctx.fillStyle = '#be185d';
          ctx.strokeStyle = '#ec4899';
        }
        
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        if (piece.king) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = `${TILE_SIZE * 0.4}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★', x, y);
        }
        ctx.restore();
      }
    }
  }
}

startBtn.addEventListener('click', startGame);
resetBtn.addEventListener('click', startGame);

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

window.addEventListener('resize', () => {
  // Responsive sizing if needed
  draw();
});

// Initial draw preview
initBoard();
draw();