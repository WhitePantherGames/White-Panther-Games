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

let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let running = false;
let frame = 0;
let roadOffset = 0;
let sceneryOffset = 0;

const player = { lane: 1, x: LANE_CENTERS[1], y: H - 92, w: 42, h: 74, shield: false };
let traffic = [];
let pickups = [];
let particles = [];
let sideBuildings = [];

const CAR_COLORS = ["#f43f5e", "#f97316", "#eab308", "#a855f7", "#14b8a6"];
const NEON_TRIM = ["#38bdf8", "#a855f7", "#f43f5e", "#22c55e"];

function initScenery() {
  sideBuildings = [];
  for (let y = -120; y < H + 160; y += 110) {
    sideBuildings.push({
      y,
      h: 76,
      leftColor: NEON_TRIM[Math.floor(Math.random() * NEON_TRIM.length)],
      rightColor: NEON_TRIM[Math.floor(Math.random() * NEON_TRIM.length)]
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
  addParticles(player.x, player.y, "#f43f5e", 24);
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
  sceneryOffset = (sceneryOffset + baseSpeed * 0.9) % 110;

  for (const b of sideBuildings) {
    b.y += baseSpeed * 0.9;
    if (b.y > H + 40) {
      b.y = -110;
      b.leftColor = NEON_TRIM[Math.floor(Math.random() * NEON_TRIM.length)];
      b.rightColor = NEON_TRIM[Math.floor(Math.random() * NEON_TRIM.length)];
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
        addParticles(c.x, c.y, "#38bdf8", 18);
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
        addParticles(p.x, p.y, "#38bdf8", 14);
      } else {
        score += 25;
        addParticles(p.x, p.y, "#facc15", 12);
      }
      updateHud();
      pickups.splice(i, 1);
    } else if (p.y > H + 30) {
      pickups.splice(i, 1);
    }
  }
}

function drawCar(x, y, w, h, bodyColor, isPlayer = false) {
  ctx.save();
  ctx.translate(x, y);

  // Underglow
  ctx.fillStyle = isPlayer ? "rgba(56, 189, 248, 0.25)" : "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 4, w * 0.62, h * 0.54, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tires
  ctx.fillStyle = "#020617";
  ctx.fillRect(-w / 2 - 3, -h / 2 + 10, 4, 15);
  ctx.fillRect(w / 2 - 1, -h / 2 + 10, 4, 15);
  ctx.fillRect(-w / 2 - 3, h / 2 - 25, 4, 15);
  ctx.fillRect(w / 2 - 1, h / 2 - 25, 4, 15);

  // Chassis
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 9);
  ctx.fill();

  // Windshield
  ctx.fillStyle = isPlayer ? "#06b6d4" : "#0f172a";
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, isPlayer ? -h / 2 + 16 : h / 2 - 28, w - 12, 14, 4);
  ctx.fill();

  // Headlights
  ctx.fillStyle = isPlayer ? "#fef08a" : "#fca5a5";
  const lightY = isPlayer ? -h / 2 + 2 : h / 2 - 5;
  ctx.fillRect(-w / 2 + 6, lightY, 8, 4);
  ctx.fillRect(w / 2 - 14, lightY, 8, 4);

  if (isPlayer && player.shield) {
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function draw() {
  // Deep Synthwave Background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#050811");
  bg.addColorStop(1, "#0f172a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Cyber-City Side Buildings & Neon Pylons (when screen is wide)
  const sideSpace = ROAD_LEFT - 14;
  if (sideSpace > 24) {
    const bWidth = Math.min(120, sideSpace - 8);
    for (const b of sideBuildings) {
      // Left rooftop block
      ctx.fillStyle = "#0b1120";
      ctx.strokeStyle = b.leftColor;
      ctx.lineWidth = 1.5;
      ctx.fillRect(ROAD_LEFT - 14 - bWidth, b.y, bWidth, b.h);
      ctx.strokeRect(ROAD_LEFT - 14 - bWidth, b.y, bWidth, b.h);

      // Right rooftop block
      ctx.strokeStyle = b.rightColor;
      ctx.fillRect(ROAD_LEFT + ROAD_W + 14, b.y, bWidth, b.h);
      ctx.strokeRect(ROAD_LEFT + ROAD_W + 14, b.y, bWidth, b.h);
    }
  }

  // Roadside Neon Light Posts
  for (let ly = -44 + roadOffset; ly < H + 44; ly += 88) {
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(ROAD_LEFT - 10, ly, 4, 14);
    ctx.fillRect(ROAD_LEFT + ROAD_W + 6, ly, 4, 14);
  }

  // Asphalt Highway
ctx.fillStyle = "#111827";
ctx.fillRect(ROAD_LEFT, 0, ROAD_W, H);
// Neon Guardrails
ctx.fillStyle = "#38bdf8";
ctx.fillRect(ROAD_LEFT - 4, 0, 4, H);
ctx.fillRect(ROAD_LEFT + ROAD_W, 0, 4, H);
// Dashed Lane Dividers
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
// High-Speed Wind Streaks (Gears 4+)
const gear = Math.min(10, 1 + Math.floor(score / 120));
if (running && gear >= 4) {
ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
ctx.lineWidth = 2;
for (let s = 0; s < gear; s++) {
const sx = ROAD_LEFT + ((s * 67 + frame * 3) % ROAD_W);
const sy = (s * 113 + frame * 18) % H;
ctx.beginPath();
ctx.moveTo(sx, sy);
ctx.lineTo(sx, sy + 28);
ctx.stroke();
}
}
// Pickups
for (const p of pickups) {
ctx.fillStyle = p.type === "SHIELD" ? "#38bdf8" : "#facc15";
ctx.beginPath();
ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#090d16";
ctx.font = "900 11px system-ui";
ctx.textAlign = "center";
ctx.fillText(p.type === "SHIELD" ? "S" : "$", p.x, p.y + 4);
}
// Traffic & Player
for (const c of traffic) drawCar(c.x, c.y, c.w, c.h, c.color, false);
drawCar(player.x, player.y, player.w, player.h, "#f8fafc", true);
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
