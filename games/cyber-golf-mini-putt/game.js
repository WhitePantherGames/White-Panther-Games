const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const BEST_KEY = "wpg_cyber_golf_best_v1";

canvas.width = 400;
canvas.height = 540;
canvas.style.touchAction = "none";

const W = canvas.width;
const H = canvas.height;

const HOLES = [
  { ball: { x: 200, y: 450 }, cup: { x: 200, y: 110, r: 15 }, par: 2, walls: [] },
  { ball: { x: 100, y: 450 }, cup: { x: 300, y: 110, r: 15 }, par: 3, walls: [{ x: 160, y: 240, w: 180, h: 22 }] },
  { ball: { x: 200, y: 460 }, cup: { x: 200, y: 100, r: 15 }, par: 3, walls: [{ x: 60, y: 260, w: 120, h: 22 }, { x: 220, y: 260, w: 120, h: 22 }] },
  { ball: { x: 90, y: 460 }, cup: { x: 90, y: 100, r: 15 }, par: 3, walls: [{ x: 40, y: 270, w: 230, h: 24 }] },
  { ball: { x: 310, y: 460 }, cup: { x: 90, y: 100, r: 15 }, par: 4, walls: [{ x: 140, y: 320, w: 220, h: 20 }, { x: 40, y: 180, w: 220, h: 20 }] },
  { ball: { x: 200, y: 470 }, cup: { x: 200, y: 95, r: 14 }, par: 3, walls: [{ x: 140, y: 270, w: 120, h: 24 }] },
  { ball: { x: 95, y: 460 }, cup: { x: 305, y: 460, r: 15 }, par: 4, walls: [{ x: 188, y: 170, w: 24, h: 330 }] },
  { ball: { x: 200, y: 470 }, cup: { x: 200, y: 90, r: 14 }, par: 4, walls: [{ x: 40, y: 330, w: 130, h: 20 }, { x: 230, y: 330, w: 130, h: 20 }, { x: 120, y: 190, w: 160, h: 20 }] },
  { ball: { x: 200, y: 475 }, cup: { x: 200, y: 85, r: 14 }, par: 4, walls: [{ x: 90, y: 350, w: 220, h: 18 }, { x: 40, y: 220, w: 110, h: 18 }, { x: 250, y: 220, w: 110, h: 18 }] }
];

let holeIdx = 0;
let strokes = 0;
let totalStrokes = 0;
let bestTotal = Number(localStorage.getItem(BEST_KEY) || 0);
let ball = { x: 200, y: 450, vx: 0, vy: 0, r: 10 };
let cup = { x: 200, y: 110, r: 15 };
let walls = [];
let dragging = false;
let dragStart = { x: 0, y: 0 };
let dragCurr = { x: 0, y: 0 };
let courseDone = false;

function loadHole(idx) {
  holeIdx = idx;
  const h = HOLES[holeIdx];
  ball = { x: h.ball.x, y: h.ball.y, vx: 0, vy: 0, r: 10 };
  cup = { ...h.cup };
  walls = h.walls.map(w => ({ ...w }));
  strokes = 0;
  dragging = false;
  courseDone = false;
  syncHud();
}

function syncHud() {
  const scoreEl = document.getElementById("score-val") || document.getElementById("score");
  const bestEl = document.getElementById("best-val") || document.getElementById("best");
  if (scoreEl) scoreEl.textContent = `Hole ${holeIdx + 1}/9 • Strokes: ${totalStrokes}`;
  if (bestEl) bestEl.textContent = bestTotal ? `${bestTotal} strokes` : "--";
}

function isBallStopped() {
  return Math.hypot(ball.vx, ball.vy) < 0.08;
}

function getCanvasPoint(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) * (W / rect.width),
    y: (clientY - rect.top) * (H / rect.height)
  };
}

function onPointerDown(clientX, clientY) {
  if (courseDone) {
    totalStrokes = 0;
    loadHole(0);
    return;
  }
  if (!isBallStopped()) return;
  dragging = true;
  dragStart = getCanvasPoint(clientX, clientY);
  dragCurr = { ...dragStart };
}

function onPointerMove(clientX, clientY) {
  if (!dragging) return;
  dragCurr = getCanvasPoint(clientX, clientY);
}

function onPointerUp() {
  if (!dragging) return;
  dragging = false;
  if (!isBallStopped()) return;

  const dx = dragStart.x - dragCurr.x;
  const dy = dragStart.y - dragCurr.y;
  const pull = Math.hypot(dx, dy);
  if (pull < 10) return;

  const power = Math.min(pull * 0.11, 14.5);
  const angle = Math.atan2(dy, dx);
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  strokes += 1;
  totalStrokes += 1;
  syncHud();
  window.WPG_SFX?.click();
}

canvas.addEventListener("mousedown", (e) => onPointerDown(e.clientX, e.clientY));
window.addEventListener("mousemove", (e) => onPointerMove(e.clientX, e.clientY));
window.addEventListener("mouseup", onPointerUp);

canvas.addEventListener("touchstart", (e) => {
  e.preventDefault();
  if (e.touches[0]) onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: false });

canvas.addEventListener("touchmove", (e) => {
  e.preventDefault();
  if (e.touches[0]) onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: false });

canvas.addEventListener("touchend", (e) => {
  e.preventDefault();
  onPointerUp();
}, { passive: false });

canvas.addEventListener("touchcancel", () => { dragging = false; });

function update() {
  if (courseDone) return;

  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= 0.975;
  ball.vy *= 0.975;

  if (isBallStopped()) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Arena borders
  const pad = 28;
  if (ball.x - ball.r < pad) { ball.x = pad + ball.r; ball.vx *= -0.82; }
  if (ball.x + ball.r > W - pad) { ball.x = W - pad - ball.r; ball.vx *= -0.82; }
  if (ball.y - ball.r < pad) { ball.y = pad + ball.r; ball.vy *= -0.82; }
  if (ball.y + ball.r > H - pad) { ball.y = H - pad - ball.r; ball.vy *= -0.82; }

  // Neon wall collisions
  for (const w of walls) {
    const closestX = Math.max(w.x, Math.min(ball.x, w.x + w.w));
    const closestY = Math.max(w.y, Math.min(ball.y, w.y + w.h));
    const dx = ball.x - closestX;
    const dy = ball.y - closestY;
    const dist = Math.hypot(dx, dy);
    if (dist < ball.r) {
      if (Math.abs(dx) > Math.abs(dy)) {
        ball.x += dx > 0 ? ball.r - dist : -(ball.r - dist);
        ball.vx *= -0.82;
      } else {
        ball.y += dy > 0 ? ball.r - dist : -(ball.r - dist);
        ball.vy *= -0.82;
      }
      window.WPG_SFX?.hit();
    }
  }

  // Cup check
  const cupDist = Math.hypot(ball.x - cup.x, ball.y - cup.y);
  if (cupDist < cup.r && Math.hypot(ball.vx, ball.vy) < 9.5) {
    window.WPG_SFX?.win();
    if (holeIdx + 1 < HOLES.length) {
      loadHole(holeIdx + 1);
    } else {
      courseDone = true;
      if (!bestTotal || totalStrokes < bestTotal) {
        bestTotal = totalStrokes;
        localStorage.setItem(BEST_KEY, String(bestTotal));
      }
      syncHud();
    }
  }
}

function draw() {
  ctx.fillStyle = "#070b14";
  ctx.fillRect(0, 0, W, H);

  // Cyber Turf
  ctx.fillStyle = "#0d1b2a";
  ctx.strokeStyle = "#22c55e";
  ctx.lineWidth = 3;
  ctx.fillRect(28, 28, W - 56, H - 56);
  ctx.strokeRect(28, 28, W - 56, H - 56);

  // Header Info on Canvas
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 13px system-ui";
  ctx.textAlign = "left";
  ctx.fillText(`HOLE ${holeIdx + 1} / 9  (PAR ${HOLES[holeIdx].par})`, 40, 52);
  ctx.textAlign = "right";
  ctx.fillText(`TOTAL: ${totalStrokes}`, W - 40, 52);

  // Cup
  ctx.fillStyle = "#020617";
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cup.x, cup.y, cup.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Walls
  ctx.fillStyle = "#1e293b";
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  for (const w of walls) {
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeRect(w.x, w.y, w.w, w.h);
  }

  // Aim Line (Touch or Mouse Drag Anywhere)
  if (dragging && isBallStopped()) {
    const dx = dragStart.x - dragCurr.x;
    const dy = dragStart.y - dragCurr.y;
    const pull = Math.min(Math.hypot(dx, dy), 140);
    const angle = Math.atan2(dy, dx);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(ball.x + Math.cos(angle) * pull, ball.y + Math.sin(angle) * pull);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Golf Ball
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();

  if (courseDone) {
    ctx.fillStyle = "rgba(7, 11, 20, 0.88)";
    ctx.fillRect(28, 28, W - 56, H - 56);
    ctx.fillStyle = "#22c55e";
    ctx.font = "900 24px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("🏆 9-Hole Course Complete!", W / 2, H / 2 - 24);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 16px system-ui";
    ctx.fillText(`Total Strokes: ${totalStrokes}  •  Best: ${bestTotal}`, W / 2, H / 2 + 12);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 14px system-ui";
    ctx.fillText("Tap anywhere to play again", W / 2, H / 2 + 48);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

const startBtn = document.getElementById("start-btn");
if (startBtn) startBtn.addEventListener("click", () => { totalStrokes = 0; loadHole(0); });
const overlay = document.getElementById("overlay");
if (overlay) overlay.classList.add("hidden");

loadHole(0);
loop();
