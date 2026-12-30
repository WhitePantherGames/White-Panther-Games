const canvas = document.getElementById("snakeCanvas");
const ctx = canvas.getContext("2d");
const BEST_KEY = "wpg_neon_snake_best_v1";

const GRID = 20;
const CELL = canvas.width / GRID;

let snake = [];
let dir = { x: 1, y: 0 };
let nextDir = { x: 1, y: 0 };
let food = { x: 14, y: 10, bonus: false };
let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let turbo = false;
let running = false;
let loopTimer = null;

function updateHud() {
  document.getElementById("score-val").textContent = score;
  document.getElementById("best-val").textContent = best;
}

function spawnFood() {
  while (true) {
    const fx = Math.floor(Math.random() * GRID);
    const fy = Math.floor(Math.random() * GRID);
    if (!snake.some(s => s.x === fx && s.y === fy)) {
      food = { x: fx, y: fy, bonus: Math.random() < 0.25 };
      return;
    }
  }
}

function setDirection(newDir) {
  if (!running) return;
  if (newDir === "UP" && dir.y !== 1) nextDir = { x: 0, y: -1 };
  if (newDir === "DOWN" && dir.y !== -1) nextDir = { x: 0, y: 1 };
  if (newDir === "LEFT" && dir.x !== 1) nextDir = { x: -1, y: 0 };
  if (newDir === "RIGHT" && dir.x !== -1) nextDir = { x: 1, y: 0 };
}

function startGame() {
  snake = [
    { x: 6, y: 10 },
    { x: 5, y: 10 },
    { x: 4, y: 10 }
  ];
  dir = { x: 1, y: 0 };
  nextDir = { x: 1, y: 0 };
  score = 0;
  spawnFood();
  updateHud();
  document.getElementById("overlay").classList.add("hidden");
  running = true;

  clearInterval(loopTimer);
  const speedMs = turbo ? 82 : 125;
  loopTimer = setInterval(tick, speedMs);
  draw();
}

function endGame() {
  running = false;
  clearInterval(loopTimer);
  document.getElementById("ov-title").textContent = "💥 Game Over!";
  document.getElementById("ov-sub").textContent = `Final Score: ${score} • Personal Best: ${best}`;
  document.getElementById("start-btn").textContent = "Play Again 🔄";
  document.getElementById("overlay").classList.remove("hidden");
}

function tick() {
  if (!running) return;
  dir = nextDir;
  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  if (
    head.x < 0 || head.x >= GRID ||
    head.y < 0 || head.y >= GRID ||
    snake.some(s => s.x === head.x && s.y === head.y)
  ) {
    endGame();
    return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += food.bonus ? 30 : 10;
    if (score > best) {
      best = score;
      localStorage.setItem(BEST_KEY, String(best));
    }
    updateHud();
    spawnFood();
  } else {
    snake.pop();
  }

  draw();
}

function draw() {
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid lines
  ctx.strokeStyle = "rgba(51, 65, 85, 0.25)";
  ctx.lineWidth = 1;
  for (let i = 1; i < GRID; i++) {
    ctx.beginPath();
    ctx.moveTo(i * CELL, 0);
    ctx.lineTo(i * CELL, canvas.height);
    ctx.moveTo(0, i * CELL);
    ctx.lineTo(canvas.width, i * CELL);
    ctx.stroke();
  }

  // Food Orb
  ctx.fillStyle = food.bonus ? "#facc15" : "#f43f5e";
  ctx.beginPath();
  ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL * (food.bonus ? 0.42 : 0.35), 0, Math.PI * 2);
  ctx.fill();

  // Snake Body
  snake.forEach((seg, idx) => {
    ctx.fillStyle = idx === 0 ? "#38bdf8" : "#22c55e";
    ctx.beginPath();
    ctx.roundRect(seg.x * CELL + 1.5, seg.y * CELL + 1.5, CELL - 3, CELL - 3, 5);
    ctx.fill();
  });
}

document.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  if (e.code === "ArrowUp" || e.code === "KeyW") setDirection("UP");
  if (e.code === "ArrowDown" || e.code === "KeyS") setDirection("DOWN");
  if (e.code === "ArrowLeft" || e.code === "KeyA") setDirection("LEFT");
  if (e.code === "ArrowRight" || e.code === "KeyD") setDirection("RIGHT");
});

document.querySelectorAll(".d-btn").forEach(btn => {
  btn.addEventListener("touchstart", (e) => { e.preventDefault(); setDirection(btn.dataset.dir); });
  btn.addEventListener("click", () => setDirection(btn.dataset.dir));
});

// Swipe gestures on canvas
let touchStartX = 0;
let touchStartY = 0;
const swipeArea = document.getElementById("swipe-area");
swipeArea.addEventListener("touchstart", (e) => {
  if (e.touches[0]) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }
}, { passive: true });
swipeArea.addEventListener("touchend", (e) => {
  if (!e.changedTouches[0]) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
  if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? "RIGHT" : "LEFT");
  else setDirection(dy > 0 ? "DOWN" : "UP");
}, { passive: true });

document.getElementById("speed-norm").addEventListener("click", () => {
  turbo = false;
  document.getElementById("speed-norm").classList.add("active");
  document.getElementById("speed-fast").classList.remove("active");
  if (running) startGame();
});

document.getElementById("speed-fast").addEventListener("click", () => {
  turbo = true;
  document.getElementById("speed-fast").classList.add("active");
  document.getElementById("speed-norm").classList.remove("active");
  if (running) startGame();
});

document.getElementById("start-btn").addEventListener("click", startGame);
updateHud();
draw();

