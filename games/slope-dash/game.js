
const canvas = document.getElementById("slopeCanvas");
const ctx = canvas.getContext("2d");
const BEST_KEY = "wpg_slope_dash_best_v1";

let W = canvas.width;
let H = canvas.height;
let HORIZON_Y = Math.round(H * 0.31);
const CAM_Z = 180;
let TRACK_HALF_W = Math.round(W * 0.3);

let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let running = false;
let speed = 5.2;
let gridScroll = 0;
let spawnTimer = 0;

// Ball position in 3D track coordinates (-1 to +1 across width)
const ball = { x: 0, vx: 0, y: 0, vy: 0, r: 16 };
let obstacles = [];
let particles = [];
const keys = { left: false, right: false };

function project(x3d, y3d, z3d) {
  const scale = CAM_Z / (CAM_Z + z3d);
  return {
    sx: W / 2 + x3d * scale,
    sy: HORIZON_Y + (H - HORIZON_Y) * scale - y3d * scale,
    scale
  };
}
function resizeCanvas() {
  const isFull = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const rect = canvas.parentElement.getBoundingClientRect();
  if (isFull) {
    W = window.innerWidth;
    H = window.innerHeight;
  } else if (rect.width > 0 && rect.height > 0) {
    W = Math.round(rect.width);
    H = Math.round(rect.height);
  }
  canvas.width = W;
  canvas.height = H;
  HORIZON_Y = Math.round(H * 0.31);
  TRACK_HALF_W = Math.min(340, Math.round(W * 0.3));
}

window.addEventListener("resize", resizeCanvas);
document.addEventListener("fullscreenchange", resizeCanvas);
document.addEventListener("webkitfullscreenchange", resizeCanvas);
resizeCanvas();

function updateHud() {
  document.getElementById("score-val").textContent = Math.floor(score);
  document.getElementById("best-val").textContent = best;
  const mult = (speed / 5.2).toFixed(1);
  document.getElementById("speed-badge").textContent = `SPEED ${mult}x`;
}

function addParticles(sx, sy, color, count = 14) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: sx, y: sy,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 8,
      life: 24, color
    });
  }
}

function spawnRow() {
  const z = 1150;
  const pattern = Math.random();

  if (pattern < 0.22) {
    // Boost pad + 1 blocker
    const boostLane = (Math.random() - 0.5) * 1.4;
    const blockLane = boostLane > 0 ? -0.55 : 0.55;
    obstacles.push({ x: boostLane * TRACK_HALF_W, z, w: 54, h: 12, type: "BOOST" });
    obstacles.push({ x: blockLane * TRACK_HALF_W, z, w: 68, h: 48, type: "BLOCK" });
  } else if (pattern < 0.62 && score > 25) {
    // Two blocks leaving a narrow gap
    const gapCenter = (Math.random() - 0.5) * 1.1;
    obstacles.push({ x: (gapCenter - 0.68) * TRACK_HALF_W, z, w: 66, h: 48, type: "BLOCK" });
    obstacles.push({ x: (gapCenter + 0.68) * TRACK_HALF_W, z, w: 66, h: 48, type: "BLOCK" });
  } else {
    // Single wide block
    const laneX = (Math.random() - 0.5) * 1.45;
    obstacles.push({ x: laneX * TRACK_HALF_W, z, w: 78, h: 52, type: "BLOCK" });
  }
}

function startGame() {
  score = 0;
  speed = 5.2;
  spawnTimer = 0;
  ball.x = 0;
  ball.vx = 0;
  ball.y = 0;
  ball.vy = 0;
  obstacles = [];
  particles = [];
  updateHud();
  document.getElementById("overlay").classList.add("hidden");
  running = true;
}

function endGame(reason) {
  running = false;
  const p = project(ball.x, ball.y, 45);
  addParticles(p.sx, p.sy, "#f43f5e", 26);
  document.getElementById("ov-title").textContent = "💥 Wiped Out!";
  document.getElementById("ov-sub").textContent = `${reason} • Score: ${Math.floor(score)} • Best: ${best}`;
  document.getElementById("start-btn").textContent = "Run Again 🔄";
  document.getElementById("overlay").classList.remove("hidden");
}

function update() {
  particles.forEach(pt => { pt.x += pt.vx; pt.y += pt.vy; pt.life--; });
  particles = particles.filter(pt => pt.life > 0);

  if (!running) return;

  speed = Math.min(18, 5.2 + score * 0.0055);
  gridScroll = (gridScroll + speed) % 80;
  score += speed * 0.03;

  if (Math.floor(score) > best) {
    best = Math.floor(score);
    localStorage.setItem(BEST_KEY, String(best));
  }
  updateHud();

  // Responsive Chromebook keyboard steering
  const accel = 1.15;
  if (keys.left) ball.vx -= accel;
  if (keys.right) ball.vx += accel;
  ball.vx *= 0.86;
  ball.x += ball.vx;

  // Jump / ramp arc physics
  ball.y += ball.vy;
  if (ball.y > 0) ball.vy -= 0.75;
  else { ball.y = 0; ball.vy = 0; }

  // Fell off the edge of the 3D slope
  if (Math.abs(ball.x) > TRACK_HALF_W + 14) {
    endGame("Fell off the neon edge!");
    return;
  }

  spawnTimer -= speed;
  if (spawnTimer <= 0) {
    spawnRow();
    spawnTimer = Math.max(175, 290 - score * 0.25);
  }

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const ob = obstacles[i];
    ob.z -= speed;

    // Collision window near ball depth (z around 45)
    if (ob.z < 64 && ob.z > 24) {
      const hitX = Math.abs(ball.x - ob.x) < ob.w * 0.5 + 12;
      if (hitX) {
        if (ob.type === "BOOST") {
          ball.vy = 13.5;
          score += 15;
          const bp = project(ob.x, 0, ob.z);
          addParticles(bp.sx, bp.sy, "#38bdf8", 14);
          obstacles.splice(i, 1);
          continue;
        } else if (ball.y < ob.h * 0.72) {
          endGame("Smashed into a red barrier!");
          return;
        }
      }
    }

    if (ob.z < -40) obstacles.splice(i, 1);
  }
}

function draw() {
  // Cosmic Sky
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
  sky.addColorStop(0, "#04070e");
  sky.addColorStop(1, "#0f172a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, HORIZON_Y);

  // Horizon Glow
  ctx.strokeStyle = "#22c55e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y);
  ctx.lineTo(W, HORIZON_Y);
  ctx.stroke();

  // 3D Slope Surface
  ctx.fillStyle = "#090e1a";
  ctx.fillRect(0, HORIZON_Y, W, H - HORIZON_Y);

  // Perspective Track Edges & Lane Lines
  const nearL = project(-TRACK_HALF_W, 0, 0);
  const nearR = project(TRACK_HALF_W, 0, 0);
  const farL = project(-TRACK_HALF_W, 0, 1200);
  const farR = project(TRACK_HALF_W, 0, 1200);

  ctx.fillStyle = "#0d1526";
  ctx.beginPath();
  ctx.moveTo(nearL.sx, nearL.sy);
  ctx.lineTo(nearR.sx, nearR.sy);
  ctx.lineTo(farR.sx, farR.sy);
  ctx.lineTo(farL.sx, farL.sy);
  ctx.closePath();
  ctx.fill();

  // Moving Horizontal Grid Lines
  ctx.strokeStyle = "rgba(34, 197, 94, 0.25)";
  ctx.lineWidth = 1.5;
  for (let z = 80 - gridScroll; z < 1200; z += 80) {
    if (z < 0) continue;
    const pL = project(-TRACK_HALF_W, 0, z);
    const pR = project(TRACK_HALF_W, 0, z);
    ctx.beginPath();
    ctx.moveTo(pL.sx, pL.sy);
    ctx.lineTo(pR.sx, pR.sy);
    ctx.stroke();
  }

  // Longitudinal Neon Grid Rails
  for (let ratio = -1; ratio <= 1; ratio += 0.5) {
    const pNear = project(ratio * TRACK_HALF_W, 0, 0);
    const pFar = project(ratio * TRACK_HALF_W, 0, 1200);
    ctx.strokeStyle = Math.abs(ratio) === 1 ? "#22c55e" : "rgba(34, 197, 94, 0.22)";
    ctx.lineWidth = Math.abs(ratio) === 1 ? 3 : 1;
    ctx.beginPath();
    ctx.moveTo(pNear.sx, pNear.sy);
    ctx.lineTo(pFar.sx, pFar.sy);
    ctx.stroke();
  }

  // Sort obstacles far-to-near for true 3D occlusion
  const sortedObs = [...obstacles].sort((a, b) => b.z - a.z);
  for (const ob of sortedObs) {
    if (ob.z < 0) continue;
    const base = project(ob.x, 0, ob.z);
    const sw = ob.w * base.scale;
    const sh = ob.h * base.scale;

    if (ob.type === "BOOST") {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.roundRect(base.sx - sw / 2, base.sy - sh, sw, sh, 4);
      ctx.fill();
    } else {
      // 3D Block Front + Top Face
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(base.sx - sw / 2, base.sy - sh, sw, sh);
      ctx.fillStyle = "#fca5a5";
      ctx.fillRect(base.sx - sw / 2, base.sy - sh, sw, Math.max(3, sh * 0.18));
      ctx.strokeStyle = "#7f1d1d";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(base.sx - sw / 2, base.sy - sh, sw, sh);
    }
  }

  // Ball Shadow & 3D Neon Orb
  const shadowP = project(ball.x, 0, 45);
  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.beginPath();
  ctx.ellipse(shadowP.sx, shadowP.sy, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const ballP = project(ball.x, ball.y + 14, 45);
  const grad = ctx.createRadialGradient(ballP.sx - 5, ballP.sy - 5, 2, ballP.sx, ballP.sy, ball.r);
  grad.addColorStop(0, "#bbf7d0");
  grad.addColorStop(0.5, "#22c55e");
  grad.addColorStop(1, "#14532d");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(ballP.sx, ballP.sy, ball.r, 0, Math.PI * 2);
  ctx.fill();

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
  if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
  if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
  if ((e.code === "Space" || e.code === "Enter") && !running) {
    e.preventDefault();
    startGame();
  }
});
document.addEventListener("keyup", (e) => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
  if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
});

const btnL = document.getElementById("btn-left");
const btnR = document.getElementById("btn-right");
btnL.addEventListener("touchstart", (e) => { e.preventDefault(); keys.left = true; });
btnL.addEventListener("touchend", () => { keys.left = false; });
btnL.addEventListener("mousedown", () => { keys.left = true; });
btnL.addEventListener("mouseup", () => { keys.left = false; });

btnR.addEventListener("touchstart", (e) => { e.preventDefault(); keys.right = true; });
btnR.addEventListener("touchend", () => { keys.right = false; });
btnR.addEventListener("mousedown", () => { keys.right = true; });
btnR.addEventListener("mouseup", () => { keys.right = false; });

document.getElementById("start-btn").addEventListener("click", startGame);
updateHud();
loop();
