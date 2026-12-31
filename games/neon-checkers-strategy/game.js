const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const turnDisplay = document.getElementById('turn-display');
const scoreDisplay = document.getElementById('score-display');
const bestDisplay = document.getElementById('best-display');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');

let audioCtx = null;
let isMuted = false;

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
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
    osc.start(now);
    osc.stop(now + 0.08);
  } else if (type === 'move') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.12);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.12);
  } else if (type === 'jump') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.06);
    osc.frequency.setValueAtTime(783.99, now + 0.12);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.2);
  } else if (type === 'win') {
    osc.type = 'sine';
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      const noteOsc = audioCtx.createOscillator();
      const noteGain = audioCtx.createGain();
      noteOsc.connect(noteGain);
      noteGain.connect(audioCtx.destination);
      noteOsc.frequency.value = freq;
      noteGain.gain.setValueAtTime(0.15, now + idx * 0.1);
      noteGain.gain.linearRampToValueAtTime(0.01, now + idx * 0.1 + 0.15);
      noteOsc.start(now + idx * 0.1);
      noteOsc.stop(now + idx * 0.1 + 0.15);
    });
  } else if (type === 'gameover') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.4);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
    osc.start(now);
    osc.stop(now + 0.4);
  }
}

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

const BOARD_SIZE = 8;
let tileSize = canvas.width / BOARD_SIZE;
let board = [];
let turn = 'W'; // 'W' = White (Player), 'R' = Red (AI)
let selectedPiece = null;
let validMoves = [];
let score = 0;
let bestScore = parseInt(localStorage.getItem('neon_checkers_best') || '0', 10);
let gameState = 'START'; // START, PLAYING, GAMEOVER

bestDisplay.textContent = bestScore;

function createInitialBoard() {
  let newBoard = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    newBoard[r] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) {
          newBoard[r][c] = { player: 'R', king: false };
        } else if (r > 4) {
          newBoard[r][c] = { player: 'W', king: false };
        } else {
          newBoard[r][c] = null;
        }
      } else {
        newBoard[r][c] = null;
      }
    }
  }
  return newBoard;
}

function startGame() {
  initAudio();
  board = createInitialBoard();
  turn = 'W';
  selectedPiece = null;
  validMoves = [];
  score = 0;
  scoreDisplay.textContent = score;
  gameState = 'PLAYING';
  overlay.style.display = 'none';
  playSound('select');
  loop();
}

startBtn.addEventListener('click', startGame);

function getValidMoves(r, c, currentBoard) {
  let piece = currentBoard[r][c];
  if (!piece) return [];

  let moves = [];
  let directions = [];

  if (piece.player === 'W' || piece.king) {
    directions.push([-1, -1], [-1, 1]);
  }
  if (piece.player === 'R' || piece.king) {
    directions.push([1, -1], [1, 1]);
  }

  let jumps = [];
  let steps = [];

  for (let [dr, dc] of directions) {
    let nr = r + dr;
    let nc = c + dc;
    if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
      if (currentBoard[nr][nc] === null) {
        steps.push({ r: nr, c: nc, jump: false });
      } else if (currentBoard[nr][nc].player !== piece.player) {
        let nnr = nr + dr;
        let nnc = nc + dc;
        if (nnr >= 0 && nnr < BOARD_SIZE && nnc >= 0 && nnc < BOARD_SIZE && currentBoard[nnr][nnc] === null) {
          jumps.push({ r: nnr, c: nnc, jump: true, captured: { r: nr, c: nc } });
        }
      }
    }
  }

  // Checkers rule: if jumps are available, mandatory jump is enforced for standard play (simplified here by prioritizing jumps if any exist across the board)
  return jumps.length > 0 ? jumps : steps;
}

function getAllValidMovesForPlayer(player, currentBoard) {
  let allMoves = [];
  let hasJumps = false;

  // First pass to check if any jumps exist
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (currentBoard[r][c] && currentBoard[r][c].player === player) {
        let moves = getValidMoves(r, c, currentBoard);
        let jumpMoves = moves.filter(m => m.jump);
        if (jumpMoves.length > 0) hasJumps = true;
      }
    }
  }

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (currentBoard[r][c] && currentBoard[r][c].player === player) {
        let moves = getValidMoves(r, c, currentBoard);
        if (hasJumps) {
          moves = moves.filter(m => m.jump);
        }
        if (moves.length > 0) {
          allMoves.push({ r, c, moves });
        }
      }
    }
  }
  return allMoves;
}

function checkGameOver() {
  let whiteMoves = getAllValidMovesForPlayer('W', board);
  let redMoves = getAllValidMovesForPlayer('R', board);

  let whitePieces = 0;
  let redPieces = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c]) {
        if (board[r][c].player === 'W') whitePieces++;
        else redPieces++;
      }
    }
  }

  if (whitePieces === 0 || whiteMoves.length === 0) {
    endGame('R');
    return true;
  }
  if (redPieces === 0 || redMoves.length === 0) {
    endGame('W');
    return true;
  }
  return false;
}

function endGame(winner) {
  gameState = 'GAMEOVER';
  overlay.style.display = 'flex';
  if (winner === 'W') {
    overlayTitle.textContent = 'VICTORY!';
    overlayTitle.className = 'neon-title neon-green';
    overlayDesc.textContent = `You dominated the board! Final Score: ${score}`;
    playSound('win');
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('neon_checkers_best', bestScore);
      bestDisplay.textContent = bestScore;
    }
  } else {
    overlayTitle.textContent = 'DEFEAT';
    overlayTitle.className = 'neon-title neon-pink';
    overlayDesc.textContent = 'The AI outsmarted your strategy!';
    playSound('gameover');
  }
  startBtn.textContent = 'PLAY AGAIN';
}

canvas.addEventListener('click', (e) => {
  if (gameState !== 'PLAYING' || turn !== 'W') return;

  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const c = Math.floor(x / tileSize);
  const r = Math.floor(y / tileSize);

  if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return;

  // Check if clicking valid move destination
  let clickedMove = validMoves.find(m => m.r === r && m.c === c);
  if (clickedMove) {
    executeMove(selectedPiece.r, selectedPiece.c, clickedMove);
    selectedPiece = null;
    validMoves = [];

    if (!checkGameOver()) {
      turn = 'R';
      turnDisplay.textContent = 'AI...';
      turnDisplay.className = 'neon-pink';
      setTimeout(aiTurn, 600);
    }
    return;
  }

  // Select piece
  if (board[r][c] && board[r][c].player === 'W') {
    let allPlayerMoves = getAllValidMovesForPlayer('W', board);
    let hasValid = allPlayerMoves.some(m => m.r === r && m.c === c);
    if (hasValid) {
      selectedPiece = { r, c };
      let pieceMovesMap = allPlayerMoves.find(m => m.r === r && m.c === c);
      validMoves = pieceMovesMap ? pieceMovesMap.moves : [];
      playSound('select');
    } else {
      selectedPiece = null;
      validMoves = [];
    }
  } else {
    selectedPiece = null;
    validMoves = [];
  }
});

function executeMove(fromR, fromC, move) {
  let piece = board[fromR][fromC];
  board[move.r][move.c] = piece;
  board[fromR][fromC] = null;

  if (move.jump) {
    board[move.captured.r][move.captured.c] = null;
    score += 20;
    playSound('jump');
  } else {
    score += 5;
    playSound('move');
  }

  // King promotion
  if (piece.player === 'W' && move.r === 0) {
    piece.king = true;
    score += 50;
  }
  if (piece.player === 'R' && move.r === BOARD_SIZE - 1) {
    piece.king = true;
  }

  scoreDisplay.textContent = score;
}

function aiTurn() {
  if (gameState !== 'PLAYING') return;

  let aiMoves = getAllValidMovesForPlayer('R', board);
  if (aiMoves.length === 0) {
    checkGameOver();
    return;
  }

  // AI Logic: Prefer jumps, then random valid move
  let allJumps = [];
  aiMoves.forEach(item => {
    item.moves.forEach(m => {
      if (m.jump) allJumps.push({ r: item.r, c: item.c, move: m });
    });
  });

  let chosenMove;
  if (allJumps.length > 0) {
    let randJump = allJumps[Math.floor(Math.random() * allJumps.length)];
    executeMove(randJump.r, randJump.c, randJump.move);
  } else {
    let randPiece = aiMoves[Math.floor(Math.random() * aiMoves.length)];
    let randMove = randPiece.moves[Math.floor(Math.random() * randPiece.moves.length)];
    executeMove(randPiece.r, randPiece.c, randMove);
  }

  if (!checkGameOver()) {
    turn = 'W';
    turnDisplay.textContent = 'White';
    turnDisplay.className = 'neon-cyan';
  }
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw board squares
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if ((r + c) % 2 === 0) {
        ctx.fillStyle = '#0f172a';
      } else {
        ctx.fillStyle = '#1e293b';
      } 
      ctx.fillRect(c * tileSize, r * tileSize, tileSize, tileSize);

      // Subtle grid accent
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(c * tileSize, r * tileSize, tileSize, tileSize);
    }
  }

  // Highlight selected piece
  if (selectedPiece) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fillRect(selectedPiece.c * tileSize, selectedPiece.r * tileSize, tileSize, tileSize);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(selectedPiece.c * tileSize, selectedPiece.r * tileSize, tileSize, tileSize);
  }

  // Highlight valid moves
  validMoves.forEach(m => {
    ctx.fillStyle = 'rgba(34, 197, 94, 0.4)';
    ctx.beginPath();
    ctx.arc((m.c + 0.5) * tileSize, (m.r + 0.5) * tileSize, tileSize * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Draw pieces
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      let piece = board[r][c];
      if (piece) {
        let cx = (c + 0.5) * tileSize;
        let cy = (r + 0.5) * tileSize;
        let radius = tileSize * 0.38;

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        if (piece.player === 'W') {
          ctx.fillStyle = '#e2e8f0';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 10;
        } else {
          ctx.fillStyle = '#f43f5e';
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 10;
        }
        ctx.fill();
        ctx.shadowBlur = 0; // reset shadow

        // Inner core
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = piece.player === 'W' ? '#38bdf8' : '#9f1239';
        ctx.fill();

        // King crown symbol
        if (piece.king) {
          ctx.fillStyle = '#facc15';
          ctx.font = `${tileSize * 0.4}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('👑', cx, cy);
        }
      }
    }
  }
}

function loop() {
  render();
  if (gameState === 'PLAYING') {
    requestAnimationFrame(loop);
  }
}

// Initial render preview
board = createInitialBoard();
render();
