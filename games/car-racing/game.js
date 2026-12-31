const canvas = document.getElementById("raceCanvas");
const ctx = canvas.getContext("2d");
const BEST_KEY = "wpg_car_racing_best_v1";

let W = 640;
let H = 600;
let ROAD_W = 288;
let ROAD_LEFT = (W - ROAD_W) / 2;
let LANE_W = ROAD_W / 3;
let LANE_CENTERS = [
  ROAD_LEFT + LANE_W * 0.5,
  ROAD_LEFT + LANE_W * 1.5,
  ROAD_LEFT + LANE_W * 2.5
];

let is3DView = true;
let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let running = false;
let frame = 0;
let roadOffset = 0;

const player = { lane: 1, x: LANE_CENTERS[1], y: H - 92, w: 42, h: 74, shield: false };
let traffic = [];
let pickups = [];
let particles = [];
let sideBuildings = [];

const CAR_COLORS = ["#f43f5e", "#f97316", "#eab308", "#a855f7", "#14b8a6"];
const NEON_TRIM = ["#38bdf8", "#a855f7", "#f43f5e", "#22c55e"];

function initScenery() {
  sideBuildings = [];
  for (let y = -160; y < H + 200; y += 140) {
    sideBuildings.push({
      y,
      h: 96,
      leftColor: NEON_TRIM[Math.floor(Math.random() * NEON_TRIM.length)],
      rightColor: NEON_TRIM[Math.floor(Math.random() * NEON_TRIM.length)],
      leftType: Math.random() < 0.35 ? "HELIPAD" : "TOWER",
      rightType: Math.random() < 0.35 ? "HELIPAD" : "TOWER"
    });
  }
}

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    W = Math.round(rect.width);
    H = Math.round(rect.height);
    canvas.width = W;
    canvas.height = H;
    ROAD_W = Math.min(340, Math.max(256, Math.round(W * 0.55)));
    ROAD_LEFT = (W - ROAD_W) / 2;
    LANE_W = ROAD_W / 3;
    LANE_CENTERS = [
      ROAD_LEFT + LANE_W * 0.5,
      ROAD_LEFT + LANE_W * 1.5,
      ROAD_LEFT + LANE_W * 2.5
    ];
    player.y = H - 88;
    player.x = LANE_CENTERS[player.lane];
    initScenery();
  }
}

window.addEventListener("resize", resizeCanvas);

let engineCtx = null;
let engineOsc = null;
let engineGain = null;

function startEngineSound() {
  if (localStorage.getItem("wpg_sfx_muted_v1") === "1") return;
  try {
    engineCtx = engineCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (engineCtx.state === "suspended") engineCtx.resume();
    if (engineOsc) return;
    engineOsc = engineCtx.createOscillator();
    engineGain = engineCtx.createGain();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.setValueAtTime(58, engineCtx.currentTime);
    engineGain.gain.setValueAtTime(0.025, engineCtx.currentTime);
    engineOsc.connect(engineGain);
    engineGain.connect(engineCtx.destination);
    engineOsc.start();
  } catch {}
}

function updateEnginePitch(gear) {
  if (!engineOsc || !engineCtx || !engineGain) return;
  const isMuted = localStorage.getItem("wpg_sfx_muted_v1") === "1";
  engineGain.gain.setTargetAtTime(isMuted ? 0 : 0.025, engineCtx.currentTime, 0.05);
  engineOsc.frequency.setTargetAtTime(50 + gear * 11, engineCtx.currentTime, 0.1);
}

function stopEngineSound() {
  try {
    if (engineOsc) { engineOsc.stop(); engineOsc.disconnect(); engineOsc = null; }
  } catch {}
}

function updateHud() {
  document.getElementById("score-val").textContent = Math.floor(score);
  document.getElementById("best-val").textContent = best;
  const gear = Math.min(10, 1 + Math.floor(score / 120));
  document.getElementById("gear-badge").textContent = `GEAR ${gear}`;
  document.getElementById("shield-val").textContent = player.shield ? "🛡️ ON" : "🛡️ OFF";
}

function addParticles(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.5) * 7,
      life: 22, color
    });
  }
}

function steer(dir) {
  if (!running) return;
  const nextLane = Math.max(0, Math.min(2, player.lane + dir));
  if (nextLane !== player.lane) {
    player.lane = nextLane;
    window.WPG_SFX?.move();
  }
}

function spawnWave() {
  const occupied = new Set();
  const count = Math.random() < 0.45 && score > 100 ? 2 : 1;

  for (let i = 0; i < count; i++) {
    const lane = Math.floor(Math.random() * 3);
    if (occupied.has(lane)) continue;
    occupied.add(lane);
    traffic.push({
      lane,
      x: LANE_CENTERS[lane],
      y: -85,
      w: 42,
      h: 72,
      color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)],
      speedMult: 0.85 + Math.random() * 0.25
    });
  }

  const freeLanes = [0, 1, 2].filter(l => !occupied.has(l));
  if (freeLanes.length > 0 && Math.random() < 0.7) {
    const pLane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
    const type = !player.shield && Math.random() < 0.18 ? "SHIELD" : "COIN";
    pickups.push({ lane: pLane, x: LANE_CENTERS[pLane], y: -50, r: 12, type });
  }
}

function startGame() {
  resizeCanvas();
  score = 0;
  frame = 0;
  player.lane = 1;
  player.x = LANE_CENTERS[1];
  player.shield = false;
  traffic = [];
  pickups = [];
  particles = [];
  updateHud();
  document.getElementById("overlay").classList.add("hidden");
  running = true;
  startEngineSound();
}

function endGame() {
  running = false;
  stopEngineSound();
  window.WPG_SFX?.over();
  addParticles(W / 2, H * 0.75, "#f43f5e", 24);
  document.getElementById("ov-title").textContent = "💥 Wrecked!";
  document.getElementById("ov-sub").textContent = `Final Score: ${Math.floor(score)} • Personal Best: ${best}`;
  document.getElementById("start-btn").textContent = "Race Again 🔄";
  document.getElementById("overlay").classList.remove("hidden");
}

function update() {
  particles.forEach(pt => { pt.x += pt.vx; pt.y += pt.vy; pt.life--; });
  particles = particles.filter(pt => pt.life > 0);

  if (!running) return;

  frame++;
  const baseSpeed = 4.5 + Math.min(score * 0.0085, 7.8);
  roadOffset = (roadOffset + baseSpeed * 1.4) % 44;

  for (const b of sideBuildings) {
    b.y += baseSpeed * 0.9;
    if (b.y > H + 40) {
      b.y = -130;
      b.leftColor = NEON_TRIM[Math.floor(Math.random() * NEON_TRIM.length)];
      b.rightColor = NEON_TRIM[Math.floor(Math.random() * NEON_TRIM.length)];
      b.leftType = Math.random() < 0.35 ? "HELIPAD" : "TOWER";
      b.rightType = Math.random() < 0.35 ? "HELIPAD" : "TOWER";
    }
  }

  const targetX = LANE_CENTERS[player.lane];
  player.x += (targetX - player.x) * 0.24;

  score += 0.25;
  if (Math.floor(score) > best) {
    best = Math.floor(score);
    localStorage.setItem(BEST_KEY, String(best));
  }
  if (frame % 4 === 0) {
    updateHud();
    const currentGear = Math.min(10, 1 + Math.floor(score / 120));
    updateEnginePitch(currentGear);
  }

  const spawnRate = Math.max(32, Math.floor(68 - score * 0.03));
  if (frame % spawnRate === 0) spawnWave();

  for (let i = traffic.length - 1; i >= 0; i--) {
    const c = traffic[i];
    c.x = LANE_CENTERS[c.lane];
    c.y += baseSpeed * c.speedMult;

    const hitX = Math.abs(player.x - c.x) < (player.w + c.w) * 0.42;
    const hitY = Math.abs(player.y - c.y) < (player.h + c.h) * 0.44;
    if (hitX && hitY) {
      if (player.shield) {
        player.shield = false;
        window.WPG_SFX?.hit();
        addParticles(W / 2, H * 0.72, "#38bdf8", 18);
        traffic.splice(i, 1);
        updateHud();
        continue;
      } else {
        endGame();
        return;
      }
    }

    if (c.y > H + 90) traffic.splice(i, 1);
  }

  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.x = LANE_CENTERS[p.lane];
    p.y += baseSpeed;
    if (Math.hypot(player.x - p.x, player.y - p.y) < 34) {
      window.WPG_SFX?.win();
      if (p.type === "SHIELD") {
        player.shield = true;
        addParticles(W / 2, H * 0.72, "#38bdf8", 14);
      } else {
        score += 25;
        addParticles(W / 2, H * 0.72, "#facc15", 12);
      }
      updateHud();
      pickups.splice(i, 1);
    } else if (p.y > H + 30) {
      pickups.splice(i, 1);
    }
  }
}

// --- 3D FRONT / DRIVER PERSPECTIVE RENDERER ---
function draw3DDriverView() {
  const horizonY = Math.round(H * 0.34);
  const vanishX = W / 2 - (player.x - W / 2) * 0.25;

  // Synthwave Sky + Glowing Retro Sun
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, "#050711");
  sky.addColorStop(0.65, "#1e1b4b");
  sky.addColorStop(1, "#4c1d95");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizonY);

  const sunR = Math.min(W, H) * 0.13;
  const sunGrad = ctx.createLinearGradient(0, horizonY - sunR * 1.6, 0, horizonY);
  sunGrad.addColorStop(0, "#facc15");
  sunGrad.addColorStop(1, "#f43f5e");
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(vanishX, horizonY - sunR * 0.25, sunR, Math.PI, 0);
  ctx.fill();

  // Skyline Silhouette on Horizon
  ctx.fillStyle = "#090d16";
  for (let sx = 0; sx < W; sx += 38) {
    const bh = 14 + ((sx * 19) % 34);
    ctx.fillRect(sx, horizonY - bh, 32, bh);
  }

  // Ground Plane
  ctx.fillStyle = "#070b14";
  ctx.fillRect(0, horizonY, W, H - horizonY);

  // Perspective Highway Trapezoid
  const nearHalfW = Math.min(W * 0.44, 290);
  const farHalfW = nearHalfW * 0.14;
  const nearCenter = W / 2 - (player.x - W / 2) * 0.65;

  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.moveTo(nearCenter - nearHalfW, H);
  ctx.lineTo(nearCenter + nearHalfW, H);
  ctx.lineTo(vanishX + farHalfW, horizonY);
  ctx.lineTo(vanishX - farHalfW, horizonY);
  ctx.closePath();
  ctx.fill();

  // Neon Guardrails
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(nearCenter - nearHalfW, H);
  ctx.lineTo(vanishX - farHalfW, horizonY);
  ctx.moveTo(nearCenter + nearHalfW, H);
  ctx.lineTo(vanishX + farHalfW, horizonY);
  ctx.stroke();

  // Perspective Lane Dividers & Scrolling Road Stripes
  for (const frac of [-1 / 3, 1 / 3]) {
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nearCenter + nearHalfW * frac, H);
    ctx.lineTo(vanishX + farHalfW * frac, horizonY);
    ctx.stroke();
  }

  // 3D Roadside Cyber Towers & Light Pylons (Far to Near)
for (const b of [...sideBuildings].sort((a, b) => a.y - b.y)) {
const t = Math.max(0, Math.min(1.15, (b.y + 130) / (H + 130)));
const persp = Math.pow(t, 1.75);
const sy = horizonY + (H - horizonY) * persp;
const roadHalfAtY = farHalfW + (nearHalfW - farHalfW) * persp;
const centerAtY = vanishX + (nearCenter - vanishX) * persp;
const scale = 0.15 + persp * 0.95;
const tw = 56 * scale;
const th = 115 * scale;
const lx = centerAtY - roadHalfAtY - 18 * scale - tw;
const rx = centerAtY + roadHalfAtY + 18 * scale;
for (const [bx, col] of [[lx, b.leftColor], [rx, b.rightColor]]) {
ctx.fillStyle = "#0f172a";
ctx.strokeStyle = col;
ctx.lineWidth = Math.max(1, 2 * scale);
ctx.fillRect(bx, sy - th, tw, th);
ctx.strokeRect(bx, sy - th, tw, th);
// Lit Cyber Windows
ctx.fillStyle = col;
ctx.globalAlpha = 0.65;
const winSize = Math.max(2, 6 * scale);
for (let wy = sy - th + 10 * scale; wy < sy - 10 * scale; wy += 14 * scale) {
ctx.fillRect(bx + 8 * scale, wy, winSize, winSize);
ctx.fillRect(bx + tw - 14 * scale, wy, winSize, winSize);
}
ctx.globalAlpha = 1;
}
}
// Project Pickups & Traffic Cars in 3D (Far to Near)
const renderItems = [
...pickups.map(p => ({ kind: "PICKUP", item: p, y: p.y })),
...traffic.map(c => ({ kind: "CAR", item: c, y: c.y }))
].sort((a, b) => a.y - b.y);
for (const entry of renderItems) {
const rawT = Math.max(0, Math.min(1.15, (entry.y + 85) / (player.y + 85)));
const persp = Math.pow(rawT, 1.75);
const sy = horizonY + (H * 0.84 - horizonY) * persp;
const roadHalfAtY = farHalfW + (nearHalfW - farHalfW) * persp;
const centerAtY = vanishX + (nearCenter - vanishX) * persp;
const laneOffset = (entry.item.lane - 1) * (2 / 3);
const sx = centerAtY + laneOffset * roadHalfAtY;
const scale = 0.16 + persp * 0.92;
if (entry.kind === "PICKUP") {
const r = 18 * scale;
ctx.fillStyle = entry.item.type === "SHIELD" ? "#38bdf8" : "#facc15";
ctx.beginPath();
ctx.arc(sx, sy - r, r, 0, Math.PI * 2);
ctx.fill();
} else {
const cw = 68 * scale;
const ch = 46 * scale;
// Rear of Traffic Car in 3D
ctx.fillStyle = entry.item.color;
ctx.beginPath();
ctx.roundRect(sx - cw / 2, sy - ch, cw, ch, 6 * scale);
ctx.fill();
// Rear Window
ctx.fillStyle = "#090d16";
ctx.fillRect(sx - cw * 0.36, sy - ch * 0.85, cw * 0.72, ch * 0.32);
// Glowing Red Tail Lights
ctx.fillStyle = "#fecaca";
ctx.fillRect(sx - cw * 0.42, sy - ch * 0.35, cw * 0.22, ch * 0.14);
ctx.fillRect(sx + cw * 0.2, sy - ch * 0.35, cw * 0.22, ch * 0.14);
}
}
// Driver / Hood Perspective Foreground
const hoodW = Math.min(W * 0.46, 280);
const hoodH = 54;
const hoodX = W / 2 - hoodW / 2;
const hoodY = H - hoodH;
// Player Car Hood + Cyan Neon Stripes
ctx.fillStyle = "#f8fafc";
ctx.beginPath();
ctx.moveTo(hoodX + 26, hoodY);
ctx.lineTo(hoodX + hoodW - 26, hoodY);
ctx.lineTo(hoodX + hoodW, H);
ctx.lineTo(hoodX, H);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#06b6d4";
ctx.fillRect(W / 2 - 16, hoodY + 6, 10, hoodH - 6);
ctx.fillRect(W / 2 + 6, hoodY + 6, 10, hoodH - 6);
if (player.shield) {
ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
ctx.lineWidth = 4;
ctx.beginPath();
ctx.arc(W / 2, H + 20, hoodW * 0.75, Math.PI * 1.15, Math.PI * 1.85);
ctx.stroke();
}
}
// --- TOP-DOWN VIEW RENDERER ---
function drawTopDownView() {
const bg = ctx.createLinearGradient(0, 0, 0, H);
bg.addColorStop(0, "#050811");
bg.addColorStop(1, "#0f172a");
ctx.fillStyle = bg;
ctx.fillRect(0, 0, W, H);
const sideSpace = ROAD_LEFT - 18;
if (sideSpace > 24) {
const bWidth = Math.min(138, sideSpace - 10);
for (const b of sideBuildings) {
const drawBuilding = (bx, by, bw, bh, neonColor, bType) => {
ctx.fillStyle = "#0f172a";
ctx.fillRect(bx, by, bw, bh);
ctx.fillStyle = "#1e293b";
ctx.fillRect(bx + 8, by + 8, bw - 16, bh - 16);
ctx.strokeStyle = neonColor;
ctx.lineWidth = 2;
ctx.strokeRect(bx, by, bw, bh);
if (bType === "HELIPAD" && bw >= 70) {
ctx.strokeStyle = "#facc15";
ctx.beginPath();
ctx.arc(bx + bw / 2, by + bh / 2, 22, 0, Math.PI * 2);
ctx.stroke();
ctx.fillStyle = "#facc15";
ctx.font = "900 18px system-ui";
ctx.textAlign = "center";
ctx.fillText("H", bx + bw / 2, by + bh / 2 + 6);
} else {
ctx.fillStyle = neonColor;
ctx.globalAlpha = 0.65;
for (let wx = bx + 16; wx < bx + bw - 20; wx += 18) {
for (let wy = by + 16; wy < by + bh - 20; wy += 18) {
ctx.fillRect(wx, wy, 10, 10);
}
}
ctx.globalAlpha = 1;
}
};
drawBuilding(ROAD_LEFT - 18 - bWidth, b.y, bWidth, b.h, b.leftColor, b.leftType);
drawBuilding(ROAD_LEFT + ROAD_W + 18, b.y, bWidth, b.h, b.rightColor, b.rightType);
}
}
ctx.fillStyle = "#111827";
ctx.fillRect(ROAD_LEFT, 0, ROAD_W, H);
ctx.fillStyle = "#38bdf8";
ctx.fillRect(ROAD_LEFT - 4, 0, 4, H);
ctx.fillRect(ROAD_LEFT + ROAD_W, 0, 4, H);
ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
ctx.lineWidth = 3;
ctx.setLineDash([22, 22]);
ctx.lineDashOffset = -roadOffset;
for (let i = 1; i <= 2; i++) {
const lx = ROAD_LEFT + LANE_W * i;
ctx.beginPath();
ctx.moveTo(lx, 0);
ctx.lineTo(lx, H);
ctx.stroke();
}
ctx.setLineDash([]);
for (const p of pickups) {
ctx.fillStyle = p.type === "SHIELD" ? "#38bdf8" : "#facc15";
ctx.beginPath();
ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
ctx.fill();
}
for (const c of traffic) {
ctx.fillStyle = c.color;
ctx.beginPath();
ctx.roundRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, 8);
ctx.fill();
}
ctx.fillStyle = "#f8fafc";
ctx.beginPath();
ctx.roundRect(player.x - player.w / 2, player.y - player.h / 2, player.w, player.h, 8);
ctx.fill();
}
function draw() {
if (is3DView) draw3DDriverView();
else drawTopDownView();
for (const pt of particles) {
ctx.fillStyle = pt.color;
ctx.fillRect(pt.x, pt.y, 4, 4);
}
}
function loop() {
update();
draw();
requestAnimationFrame(loop);
}
const viewBtn = document.getElementById("view-btn");
if (viewBtn) {
viewBtn.addEventListener("click", () => {
is3DView = !is3DView;
viewBtn.textContent = is3DView ? "📷 3D Driver" : "📷 Top View";
});
}
document.addEventListener("keydown", (e) => {
if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") steer(-1);
if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") steer(1);
if (e.code === "Space" && !running) startGame();
});
document.getElementById("btn-left").addEventListener("click", () => steer(-1));
document.getElementById("btn-right").addEventListener("click", () => steer(1));
let touchStartX = 0;
const touchArea = document.getElementById("touch-area");
touchArea.addEventListener("touchstart", (e) => {
if (e.target.id === "start-btn") return;
if (e.touches[0]) touchStartX = e.touches[0].clientX;
}, { passive: true });
touchArea.addEventListener("touchend", (e) => {
if (e.target.id === "start-btn" || !e.changedTouches[0]) return;
const endX = e.changedTouches[0].clientX;
const dx = endX - touchStartX;
if (Math.abs(dx) > 22) {
steer(dx > 0 ? 1 : -1);
} else {
const rect = canvas.getBoundingClientRect();
steer(endX - rect.left < rect.width / 2 ? -1 : 1);
}
}, { passive: true });
document.getElementById("start-btn").addEventListener("click", startGame);
resizeCanvas();
updateHud();
loop();
