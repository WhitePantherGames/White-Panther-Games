const canvas = document.getElementById("stackCanvas");
const ctx = canvas.getContext("2d");
const BEST_KEY = "wpg_neon_stack_best_v1";

const W = canvas.width;
const H = canvas.height;
const BLOCK_H = 26;

let stack = [];
let current = null;
let debris = [];
let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let combo = 0;
let running = false;
let cameraY = 0;

function getColor(idx) {
  const hue = (195 + idx * 14) % 360;
  return `hsl(${hue}, 88%, 58%)`;
}

function updateHud() {
  document.getElementById("score-val").textContent = score;
  document.getElementById("best-val").textContent = best;
  document.getElementById("combo-badge").textContent = `COMBO x${combo}`;
}

function spawnNextBlock() {
  const prev = stack[stack.length - 1];
  const dir = stack.length % 2 === 0 ? 1 : -1;
  const speed = Math.min(6.4, 2.7 + score * 0.08);
  current = {
    x: dir === 1 ? -prev.w : W,
    y: prev.y - BLOCK_H,
    w: prev.w,
    vx: dir * speed,
    color: getColor(stack.length)
  };
}

function startGame() {
  score = 0;
  combo = 0;
  cameraY = 0;
  debris = [];
  stack = [{ x: (W - 180) / 2, y: H - 60, w: 180, color: getColor(0) }];
  spawnNextBlock();
  updateHud();
  document.getElementById("overlay").classList.add("hidden");
  running = true;
}

function endGame() {
  running = false;
  window.WPG_SFX?.over();
  document.getElementById("ov-title").textContent = "💥 Tower Toppled!";
  document.getElementById("ov-sub").textContent = `Floors Stacked: ${score} • Personal Best: ${best}`;
  document.getElementById("start-btn").textContent = "Build Again 🔄";
  document.getElementById("overlay").classList.remove("hidden");
}

function dropBlock() {
  if (!running || !current) return;
  const prev = stack[stack.length - 1];
  const delta = current.x - prev.x;
  const absDelta = Math.abs(delta);

  if (absDelta >= prev.w) {
    debris.push({ x: current.x, y: current.y, w: current.w, vy: 2, color: current.color });
    current = null;
    endGame();
    return;
  }

  // Perfect alignment snap bonus
  if (absDelta <= 6) {
    combo += 1;
    const grow = combo >= 3 ? Math.min(180 - prev.w, 10) : 0;
    const newW = prev.w + grow;
    const newX = Math.max(10, Math.min(W - newW - 10, prev.x - grow / 2));
    stack.push({ x: newX, y: current.y, w: newW, color: current.color });
    window.WPG_SFX?.win();
  } else {
    combo = 0;
    const overlapW = prev.w - absDelta;
    const overlapX = delta > 0 ? current.x : prev.x;
    const cutX = delta > 0 ? overlapX + overlapW : current.x;
    debris.push({ x: cutX, y: current.y, w: absDelta, vy: 2, color: current.color });
    stack.push({ x: overlapX, y: current.y, w: overlapW, color: current.color });
    window.WPG_SFX?.click();
  }

  score += 1;
  if (score > best) {
    best = score;
    localStorage.setItem(BEST_KEY, String(best));
  }
  updateHud();
  spawnNextBlock();
}

function update() {
  const targetCam = Math.max(0, (stack.length - 7) * BLOCK_H);
  cameraY += (targetCam - cameraY) * 0.14;

  debris.forEach(d => { d.y += d.vy; d.vy += 0.45; });
  debris = debris.filter(d => d.y - cameraY < H + 80);

  if (!running || !current) return;
  current.x += current.vx;
  if (current.x + current.w > W) { current.x = W - current.w; current.vx *= -1; }
  if (current.x < 0) { current.x = 0; current.vx *= -1; }
}

function draw() {
  ctx.fillStyle = "#070b14";
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(0, cameraY);

  for (const b of stack) {
    if (b.y + cameraY > H + 40) continue;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, BLOCK_H - 2, 4);
    ctx.fill();
  }

  if (current) {
    ctx.fillStyle = current.color;
    ctx.beginPath();
    ctx.roundRect(current.x, current.y, current.w, BLOCK_H - 2, 4);
    ctx.fill();
  }

  for (const d of debris) {
    ctx.fillStyle = d.color;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(d.x, d.y, d.w, BLOCK_H - 2);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

const tapArea = document.getElementById("tap-area");
tapArea.addEventListener("mousedown", (e) => { if (e.target.id !== "start-btn") dropBlock(); });
tapArea.addEventListener("touchstart", (e) => {
  if (e.target.id !== "start-btn") { e.preventDefault(); dropBlock(); }
}, { passive: false });

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowDown" || e.code === "Enter") {
    e.preventDefault();
    if (!running) startGame();
    else dropBlock();
  }
});

document.getElementById("start-btn").addEventListener("click", startGame);
updateHud();
loop();
