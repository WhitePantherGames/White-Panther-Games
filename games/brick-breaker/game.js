const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const BEST_KEY = "wpg_brick_best_v1";

const W = canvas.width;
const H = canvas.height;

let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let lives = 3;
let level = 1;
let running = false;
let animId = null;

const paddle = { w: 86, h: 14, x: (W - 86) / 2, y: H - 30, speed: 7, wideTimer: 0 };
const ball = { x: W / 2, y: H - 48, r: 8, dx: 3.4, dy: -3.4 };
let bricks = [];
let powerUps = [];
let keys = { left: false, right: false };

const ROW_COLORS = ["#f43f5e", "#f97316", "#eab308", "#22c55e", "#38bdf8", "#a855f7"];

function updateHud() {
  document.getElementById("score-val").textContent = score;
  document.getElementById("best-val").textContent = best;
  document.getElementById("lives-val").textContent = "❤️".repeat(Math.max(0, lives));
  document.getElementById("level-badge").textContent = `LEVEL ${level}`;
}

function buildLevel(lvl) {
  bricks = [];
  powerUps = [];
  const rows = Math.min(4 + lvl, 7);
  const cols = 7;
  const pad = 6;
  const sideMargin = 16;
  const bw = (W - sideMargin * 2 - pad * (cols - 1)) / cols;
  const bh = 20;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hp = lvl >= 2 && r === 0 ? 2 : 1;
      bricks.push({
        x: sideMargin + c * (bw + pad),
        y: 46 + r * (bh + pad),
        w: bw,
        h: bh,
        hp,
        color: ROW_COLORS[r % ROW_COLORS.length]
      });
    }
  }
}

function resetBallAndPaddle() {
  paddle.w = 86;
  paddle.wideTimer = 0;
  paddle.x = (W - paddle.w) / 2;
  const baseSpeed = Math.min(3.3 + level * 0.35, 5.8);
  const dir = Math.random() < 0.5 ? -1 : 1;
  ball.x = W / 2;
  ball.y = H - 48;
  ball.dx = dir * baseSpeed;
  ball.dy = -baseSpeed;
}

function startGame(resetAll = true) {
  if (resetAll) {
    score = 0;
    lives = 3;
    level = 1;
  }
  buildLevel(level);
  resetBallAndPaddle();
  updateHud();
  document.getElementById("overlay").classList.add("hidden");
  running = true;
  if (animId) cancelAnimationFrame(animId);
  loop();
}

function showOverlay(title, sub, btnText, resetAll = true) {
  running = false;
  const ov = document.getElementById("overlay");
  document.getElementById("overlay-title").textContent = title;
  document.getElementById("overlay-sub").textContent = sub;
  const btn = document.getElementById("start-btn");
  btn.textContent = btnText;
  btn.onclick = () => startGame(resetAll);
  ov.classList.remove("hidden");
}

function spawnPowerUp(x, y) {
  if (Math.random() > 0.22) return;
  const type = Math.random() < 0.7 ? "WIDE" : "LIFE";
  powerUps.push({ x, y, vy: 2.3, type });
}

function update() {
  if (keys.left) paddle.x -= paddle.speed;
  if (keys.right) paddle.x += paddle.speed;
  paddle.x = Math.max(6, Math.min(W - paddle.w - 6, paddle.x));

  if (paddle.wideTimer > 0) {
    paddle.wideTimer--;
    if (paddle.wideTimer === 0) paddle.w = 86;
  }

  ball.x += ball.dx;
  ball.y += ball.dy;

  if (ball.x - ball.r < 0) { ball.x = ball.r; ball.dx *= -1; }
  if (ball.x + ball.r > W) { ball.x = W - ball.r; ball.dx *= -1; }
  if (ball.y - ball.r < 0) { ball.y = ball.r; ball.dy *= -1; }

  // Paddle bounce
  if (
    ball.dy > 0 &&
    ball.y + ball.r >= paddle.y &&
    ball.y - ball.r <= paddle.y + paddle.h &&
    ball.x >= paddle.x &&
    ball.x <= paddle.x + paddle.w
  ) {
    const hitOffset = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
    const speed = Math.hypot(ball.dx, ball.dy);
    const angle = hitOffset * (Math.PI / 3);
    ball.dx = speed * Math.sin(angle);
    ball.dy = -Math.abs(speed * Math.cos(angle));
    ball.y = paddle.y - ball.r;
  }

  // Brick collision
  for (let i = bricks.length - 1; i >= 0; i--) {
    const b = bricks[i];
    if (
      ball.x + ball.r > b.x &&
      ball.x - ball.r < b.x + b.w &&
      ball.y + ball.r > b.y &&
      ball.y - ball.r < b.y + b.h
    ) {
      ball.dy *= -1;
      b.hp -= 1;
      if (b.hp <= 0) {
        score += 10;
        if (score > best) {
          best = score;
          localStorage.setItem(BEST_KEY, String(best));
        }
        spawnPowerUp(b.x + b.w / 2, b.y + b.h / 2);
        bricks.splice(i, 1);
      } else {
        score += 5;
      }
      updateHud();
      break;
    }
  }

  // Power-ups
  for (let i = powerUps.length - 1; i >= 0; i--) {
    const p = powerUps[i];
    p.y += p.vy;
    if (p.y >= paddle.y && p.y <= paddle.y + paddle.h && p.x >= paddle.x && p.x <= paddle.x + paddle.w) {
      if (p.type === "WIDE") {
        paddle.w = 130;
        paddle.wideTimer = 500;
      } else if (lives < 5) {
        lives += 1;
        updateHud();
      }
      powerUps.splice(i, 1);
    } else if (p.y > H) {
      powerUps.splice(i, 1);
    }
  }

  // Level cleared
  if (bricks.length === 0) {
    level += 1;
    updateHud();
    showOverlay(`🎉 Level ${level - 1} Cleared!`, `Score: ${score} • Ready for Level ${level}?`, `Play Level ${level} ▶`, false);
    return;
  }

  // Ball missed
  if (ball.y - ball.r > H) {
    lives -= 1;
    updateHud();
    if (lives <= 0) {
      showOverlay("💥 Game Over!", `Final Score: ${score} • Personal Best: ${best}`, "Play Again 🔄", true);
    } else {
      resetBallAndPaddle();
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  // Bricks
  for (const b of bricks) {
    ctx.fillStyle = b.hp > 1 ? "#f8fafc" : b.color;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 5);
    ctx.fill();
  }

  // Power-ups
  for (const p of powerUps) {
    ctx.fillStyle = p.type === "WIDE" ? "#38bdf8" : "#22c55e";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#090d16";
    ctx.font = "bold 11px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(p.type === "WIDE" ? "W" : "+1", p.x, p.y + 4);
  }

  // Paddle
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 7);
  ctx.fill();

  // Ball
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
}

function loop() {
  if (!running) return;
  update();
  draw();
  if (running) animId = requestAnimationFrame(loop);
}

function movePaddleToClientX(clientX) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const relX = (clientX - rect.left) * scaleX;
  paddle.x = Math.max(6, Math.min(W - paddle.w - 6, relX - paddle.w / 2));
}

canvas.addEventListener("mousemove", (e) => movePaddleToClientX(e.clientX));
canvas.addEventListener("touchmove", (e) => {
  e.preventDefault();
  if (e.touches[0]) movePaddleToClientX(e.touches[0].clientX);
}, { passive: false });

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
});
document.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
});

document.getElementById("start-btn").onclick = () => startGame(true);
updateHud();
buildLevel(1);
draw();

