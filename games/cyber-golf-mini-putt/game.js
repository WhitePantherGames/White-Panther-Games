const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const BEST_KEY = "wpg_cyber_golf_best_v1";

canvas.width = 400;
canvas.height = 460;
canvas.style.touchAction = "none";

const W = canvas.width;
const H = canvas.height;

const HOLES = [
  { ball: { x: 200, y: 390 }, cup: { x: 200, y: 95, r: 15 }, par: 2, walls: [] },
  { ball: { x: 100, y: 390 }, cup: { x: 300, y: 95, r: 15 }, par: 3, walls: [{ x: 160, y: 215, w: 180, h: 20 }] },
  { ball: { x: 200, y: 395 }, cup: { x: 200, y: 90, r: 15 }, par: 3, walls: [{ x: 60, y: 225, w: 115, h: 20 }, { x: 225, y: 225, w: 115, h: 20 }] },
  { ball: { x: 90, y: 395 }, cup: { x: 90, y: 90, r: 15 }, par: 3, walls: [{ x: 36, y: 235, w: 230, h: 22 }] },
  { ball: { x: 310, y: 395 }, cup: { x: 90, y: 90, r: 15 }, par: 4, walls: [{ x: 140, y: 280, w: 220, h: 18 }, { x: 36, y: 160, w: 220, h: 18 }] },
  { ball: { x: 200, y: 400 }, cup: { x: 200, y: 85, r: 14 }, par: 3, walls: [{ x: 140, y: 235, w: 120, h: 22 }] },
  { ball: { x: 95, y: 395 }, cup: { x: 305, y: 395, r: 15 }, par: 4, walls: [{ x: 188, y: 150, w: 24, h: 280 }] },
  { ball: { x: 200, y: 400 }, cup: { x: 200, y: 85, r: 14 }, par: 4, walls: [{ x: 36, y: 285, w: 130, h: 18 }, { x: 234, y: 285, w: 130, h: 18 }, { x: 120, y: 165, w: 160, h: 18 }] },
  { ball: { x: 200, y: 405 }, cup: { x: 200, y: 80, r: 14 }, par: 4, walls: [{ x: 90, y: 300, w: 220, h: 16 }, { x: 36, y: 190, w: 110, h: 16 }, { x: 254, y: 190, w: 110, h: 16 }] }
];

let holeIdx = 0;
let strokes = 0;
let totalStrokes = 0;
let bestTotal = Number(localStorage.getItem(BEST_KEY) || 0);
let ball = { x: 200, y: 390, vx: 0, vy: 0, r: 10 };
let cup = { x: 200, y: 95, r: 15 };
let walls = [];
let dragging = false;
let dragStart = { x: 0, y: 0 };
let dragCurr = { x: 0, y: 0 };
let courseDone = false;
let muted = false;

function beep(freq, endFreq, dur) {
  if (muted) return;
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, ac.currentTime + dur);
    g.gain.setValueAtTime(0.07, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {}
}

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
  const holeEl = document.getElementById("hole-val");
  const strokesEl = document.getElementById("strokes-val");
  const parEl = document.getElementById("par-val");
  if (holeEl) holeEl.textContent = `${holeIdx + 1}/9`;
  if (strokesEl) strokesEl.textContent = `${strokes} (${totalStrokes})`;
  if (parEl) parEl.textContent = String(HOLES[holeIdx].par);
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
  if (pull < 8) return;

  const power = Math.min(pull * 0.11, 14.5);
  const angle = Math.atan2(dy, dx);
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  strokes += 1;
  totalStrokes += 1;
  syncHud();
  beep(420, 640, 0.08);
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
  ball.vx *= 0.974;
  ball.vy *= 0.974;

  if (isBallStopped()) {
    ball.vx = 0;
    ball.vy = 0;
  }

  const pad = 24;
  if (ball.x - ball.r < pad) { ball.x = pad + ball.r; ball.vx *= -0.82; }
  if (ball.x + ball.r > W - pad) { ball.x = W - pad - ball.r; ball.vx *= -0.82; }
  if (ball.y - ball.r < pad) { ball.y = pad + ball.r; ball.vy *= -0.82; }
  if (ball.y + ball.r > H - pad) { ball.y = H - pad - ball.r; ball.vy *= -0.82; }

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
      beep(220, 110, 0.08);
    }
  }

  const cupDist = Math.hypot(ball.x - cup.x, ball.y - cup.y);
  if (cupDist < cup.r && Math.hypot(ball.vx, ball.vy) < 9.5) {
    beep(520, 880, 0.18);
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

  ctx.fillStyle = "#0d1b2a";
  ctx.strokeStyle = "#22c55e";
  ctx.lineWidth = 3;
  ctx.fillRect(24, 24, W - 48, H - 48);
  ctx.strokeRect(24, 24, W - 48, H - 48);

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

  // Aim Line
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

  // Ball
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();

  if (courseDone) {
    ctx.fillStyle = "rgba(7, 11, 20, 0.88)";
    ctx.fillRect(24, 24, W - 48, H - 48);
    ctx.fillStyle = "#22c55e";
    ctx.font = "900 22px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("🏆 9-Hole Course Complete!", W / 2, H / 2 - 20);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 15px system-ui";
    ctx.fillText(`Total Strokes: ${totalStrokes}  •  Best: ${bestTotal}`, W / 2, H / 2 + 14);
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

const muteBtn = document.getElementById("mute-btn");
if (muteBtn) {
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "🔇" : "🔊";
  });
}

const startBtn = document.getElementById("start-btn");
const overlay = document.getElementById("overlay");
if (startBtn) {
  startBtn.addEventListener("click", () => {
    if (overlay) overlay.style.display = "none";
    totalStrokes = 0;
    loadHole(0);
  });
}

loadHole(0);
loop();
