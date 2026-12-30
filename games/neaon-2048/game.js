const STATE_KEY = "wpg_neon_2048_state_v1";
const BEST_KEY = "wpg_neon_2048_best_v1";

let board = [];
let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let prevSnapshot = null;
let wonShown = false;

function emptyBoard() {
  return Array.from({ length: 4 }, () => Array(4).fill(0));
}

function addRandomTile(b) {
  const empty = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (b[r][c] === 0) empty.push({ r, c });
    }
  }
  if (empty.length === 0) return;
  const pick = empty[Math.floor(Math.random() * empty.length)];
  b[pick.r][pick.c] = Math.random() < 0.9 ? 2 : 4;
}

function saveState() {
  localStorage.setItem(STATE_KEY, JSON.stringify({ board, score, wonShown }));
  if (score > best) {
    best = score;
    localStorage.setItem(BEST_KEY, String(best));
  }
}

function initGame(forceNew = false) {
  const saved = !forceNew ? JSON.parse(localStorage.getItem(STATE_KEY) || "null") : null;
  if (saved && Array.isArray(saved.board)) {
    board = saved.board;
    score = saved.score || 0;
    wonShown = Boolean(saved.wonShown);
  } else {
    board = emptyBoard();
    score = 0;
    wonShown = false;
    addRandomTile(board);
    addRandomTile(board);
    saveState();
  }
  prevSnapshot = null;
  document.getElementById("overlay").classList.add("hidden");
  render();
}

function slideRowLeft(row) {
  const nums = row.filter(v => v !== 0);
  let gained = 0;
  for (let i = 0; i < nums.length - 1; i++) {
    if (nums[i] === nums[i + 1]) {
      nums[i] *= 2;
      gained += nums[i];
      nums.splice(i + 1, 1);
    }
  }
  while (nums.length < 4) nums.push(0);
  return { row: nums, gained };
}

function rotateClockwise(b) {
  const next = emptyBoard();
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      next[c][3 - r] = b[r][c];
    }
  }
  return next;
}

function move(dir) {
  // 0 = LEFT, 1 = DOWN, 2 = RIGHT, 3 = UP
  const rotations = { LEFT: 0, DOWN: 1, RIGHT: 2, UP: 3 }[dir];
  if (rotations === undefined) return;

  const snapBoard = board.map(r => [...r]);
  const snapScore = score;

  let work = board.map(r => [...r]);
  for (let i = 0; i < rotations; i++) work = rotateClockwise(work);

  let moved = false;
  let totalGain = 0;
  for (let r = 0; r < 4; r++) {
    const { row, gained } = slideRowLeft(work[r]);
    if (row.some((v, idx) => v !== work[r][idx])) moved = true;
    work[r] = row;
    totalGain += gained;
  }

  for (let i = 0; i < (4 - rotations) % 4; i++) work = rotateClockwise(work);

  if (!moved) return;

  prevSnapshot = { board: snapBoard, score: snapScore };
  board = work;
  score += totalGain;
  addRandomTile(board);
  saveState();
  render();

  if (!wonShown && board.some(r => r.includes(2048))) {
    wonShown = true;
    saveState();
    showOverlay("🎉 You Reached 2048!", `Score: ${score} — Keep going or start fresh?`, "Keep Playing ▶", () => {
      document.getElementById("overlay").classList.add("hidden");
    });
    return;
  }

  if (!hasMovesLeft()) {
    showOverlay("💥 No Moves Left!", `Final Score: ${score} • Best: ${best}`, "Play Again 🔄", () => initGame(true));
  }
}

function hasMovesLeft() {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] === 0) return true;
      if (c < 3 && board[r][c] === board[r][c + 1]) return true;
      if (r < 3 && board[r][c] === board[r + 1][c]) return true;
    }
  }
  return false;
}

function showOverlay(title, sub, btnLabel, action) {
  document.getElementById("ov-title").textContent = title;
  document.getElementById("ov-sub").textContent = sub;
  const btn = document.getElementById("retry-btn");
  btn.textContent = btnLabel;
  btn.onclick = action;
  document.getElementById("overlay").classList.remove("hidden");
}

function render() {
  document.getElementById("score-val").textContent = score;
  document.getElementById("best-val").textContent = best;
  document.getElementById("undo-btn").disabled = !prevSnapshot;

  const grid = document.getElementById("grid");
  grid.innerHTML = board.flat().map(val => {
    const cls = val === 0 ? "cell" : val <= 2048 ? `cell v-${val}` : "cell v-high";
    return `<div class="${cls}">${val || ""}</div>`;
  }).join("");
}

document.getElementById("undo-btn").addEventListener("click", () => {
  if (!prevSnapshot) return;
  board = prevSnapshot.board;
  score = prevSnapshot.score;
  prevSnapshot = null;
  saveState();
  render();
});

document.getElementById("new-btn").addEventListener("click", () => initGame(true));

document.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") move("LEFT");
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") move("RIGHT");
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") move("UP");
  if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") move("DOWN");
});

let touchX = 0;
let touchY = 0;
const swipeArea = document.getElementById("swipe-area");
swipeArea.addEventListener("touchstart", (e) => {
  if (e.touches[0]) {
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }
}, { passive: true });
swipeArea.addEventListener("touchend", (e) => {
  if (!e.changedTouches[0]) return;
  const dx = e.changedTouches[0].clientX - touchX;
  const dy = e.changedTouches[0].clientY - touchY;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "RIGHT" : "LEFT");
  else move(dy > 0 ? "DOWN" : "UP");
}, { passive: true });

initGame(false);

