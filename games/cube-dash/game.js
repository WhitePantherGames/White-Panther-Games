const canvas = document.getElementById("dashCanvas");
const ctx = canvas.getContext("2d");
const BEST_KEY = "wpg_cube_dash_best_v1";

const W = canvas.width;
const H = canvas.height;
const GROUND_Y = H - 48;
const GRAVITY = 0.72;
const JUMP_FORCE = -11.8;

const STAGE_THEMES = [
  { accent: "#38bdf8", bgTop: "#070b14", bgBot: "#0f172a" },
  { accent: "#22c55e", bgTop: "#05140c", bgBot: "#0f291e" },
  { accent: "#a855f7", bgTop: "#11071c", bgBot: "#23103a" },
  { accent: "#f97316", bgTop: "#190b05", bgBot: "#311509" },
  { accent: "#f43f5e", bgTop: "#1a060b", bgBot: "#330d17" }
];

let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let running = false;
let holdingJump = false;
let spawnCooldown = 0;
let bgScroll = 0;

const cube = { x: 96, y: GROUND_Y - 32, size: 32, vy: 0, angle: 0, grounded: true };
let hazards = [];
let particles = [];

function getStage() {
  return Math.min(5, 1 + Math.floor(score / 150));
}

function updateHud() {
  document.getElementById("score-val").textContent = `${Math.floor(score)}m`;
  document.getElementById("best-val").textContent = `${best}m`;
  document.getElementById("stage-badge").textContent = `STAGE ${getStage()}`;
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

function tryJump() {
  if (!running) return;
  if (cube.grounded) {
    cube.vy = JUMP_FORCE;
    cube.grounded = false;
    addParticles(cube.x + cube.size / 2, cube.y + cube.size, "#38bdf8", 6);
  }
}

function spawnObstacle() {
  const x = W + 30;
  const r = Math.random();

  if (r < 0.32) {
    // Single sharp spike
    hazards.push({ type: "SPIKE", x, y: GROUND_Y, w: 28, h: 30 });
    spawnCooldown = 190;
  } else if (r < 0.62) {
    // Double spike cluster
    hazards.push({ type: "SPIKE", x, y: GROUND_Y, w: 26, h: 28 });
    hazards.push({ type: "SPIKE", x: x + 26, y: GROUND_Y, w: 26, h: 28 });
    spawnCooldown = 230;
  } else if (r < 0.84) {
    // Safe platform block + spike after
    hazards.push({ type: "BLOCK", x, y: GROUND_Y - 34, w: 72, h: 34 });
    hazards.push({ type: "SPIKE", x: x + 76, y: GROUND_Y, w: 26, h: 28 });
    spawnCooldown = 260;
  } else {
    // Tall pillar to jump onto
    hazards.push({ type: "BLOCK", x, y: GROUND_Y - 36, w: 46, h: 36 });
    hazards.push({ type: "BLOCK", x: x + 95, y: GROUND_Y - 68, w: 46, h: 68 });
    spawnCooldown = 290;
  }
}

function startGame() {
  score = 0;
  spawnCooldown = 60;
  cube.y = GROUND_Y - cube.size;
  cube.vy = 0;
  cube.angle = 0;
  cube.grounded = true;
  hazards = [];
  particles = [];
  updateHud();
  document.getElementById("overlay").classList.add("hidden");
  running = true;
}

function endGame() {
  running = false;
  addParticles(cube.x + cube.size / 2, cube.y + cube.size / 2, "#f43f5e", 24);
  document.getElementById("ov-title").textContent = "💥 Shattered!";
  document.getElementById("ov-sub").textContent = `Distance: ${Math.floor(score)}m • Personal Best: ${best}m`;
  document.getElementById("start-btn").textContent = "Dash Again 🔄";
  document.getElementById("overlay").classList.remove("hidden");
}

function update() {
  particles.forEach(pt => { pt.x += pt.vx; pt.y += pt.vy; pt.life--; });
  particles = particles.filter(pt => pt.life > 0);

  if (!running) return;

  const speed = 5.4 + Math.min(score * 0.004, 3.2);
  bgScroll = (bgScroll + speed * 0.5) % 40;
  score += speed * 0.04;

  if (Math.floor(score) > best) {
    best = Math.floor(score);
    localStorage.setItem(BEST_KEY, String(best));
  }
  updateHud();

  if (holdingJump && cube.grounded) tryJump();

  const prevBottom = cube.y + cube.size;
  cube.vy += GRAVITY;
  cube.y += cube.vy;
  cube.grounded = false;

  if (cube.y + cube.size >= GROUND_Y) {
    cube.y = GROUND_Y - cube.size;
    cube.vy = 0;
    cube.grounded = true;
  }

  // Rotate smoothly in air, snap flat on landing
  if (!cube.grounded) {
    cube.angle += 0.13;
  } else {
    const quarter = Math.PI / 2;
    cube.angle = Math.round(cube.angle / quarter) * quarter;
  }

  spawnCooldown -= speed;
  if (spawnCooldown <= 0) spawnObstacle();

  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i];
    h.x -= speed;

    if (h.type === "BLOCK") {
      const overlapX = cube.x + cube.size - 4 > h.x && cube.x + 4 < h.x + h.w;
      const overlapY = cube.y + cube.size > h.y && cube.y < h.y + h.h;
      if (overlapX && overlapY) {
        // Safe top landing vs fatal side crash
        if (prevBottom <= h.y + 10 && cube.vy >= 0) {
          cube.y = h.y - cube.size;
          cube.vy = 0;
          cube.grounded = true;
        } else {
          endGame();
          return;
        }
      }
    } else if (h.type === "SPIKE") {
      // Forgiving triangular hitbox
      const hitX = cube.x + cube.size - 7 > h.x + 5 && cube.x + 7 < h.x + h.w - 5;
      const hitY = cube.y + cube.size - 4 > h.y - h.h + 6;
      if (hitX && hitY) {
        endGame();
        return;
      }
    }

    if (h.x + h.w < -40) hazards.splice(i, 1);
  }
}

function draw() {
  const theme = STAGE_THEMES[getStage() - 1];
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, theme.bgTop);
  grad.addColorStop(1, theme.bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, GROUND_Y);

  // Scrolling Background Grid
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;
  for (let gx = -bgScroll; gx < W; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, GROUND_Y);
    ctx.stroke();
  }

  // Neon Floor
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(W, GROUND_Y);
  ctx.stroke();

  // Hazards
  for (const h of hazards) {
    if (h.type === "BLOCK") {
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2;
      ctx.fillRect(h.x, h.y, h.w, h.h);
      ctx.strokeRect(h.x, h.y, h.w, h.h);
    } else {
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.moveTo(h.x, h.y);
      ctx.lineTo(h.x + h.w / 2, h.y - h.h);
      ctx.lineTo(h.x + h.w, h.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Rotating Cyber Cube
  ctx.save();
  ctx.translate(cube.x + cube.size / 2, cube.y + cube.size / 2);
  ctx.rotate(cube.angle);
  ctx.fillStyle = "#facc15";
  ctx.strokeStyle = "#fef08a";
  ctx.lineWidth = 2;
  ctx.fillRect(-cube.size / 2, -cube.size / 2, cube.size, cube.size);
  ctx.strokeRect(-cube.size / 2, -cube.size / 2, cube.size, cube.size);

  // Cube Visor Face
  ctx.fillStyle = "#090d16";
  ctx.fillRect(-6, -7, 5, 5);
  ctx.fillRect(4, -7, 5, 5);
  ctx.fillRect(-6, 3, 15, 4);
  ctx.restore();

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

const tapArea = document.getElementById("tap-area");
tapArea.addEventListener("mousedown", (e) => {
  if (e.target.id === "start-btn") return;
  holdingJump = true;
  tryJump();
});
document.addEventListener("mouseup", () => { holdingJump = false; });

tapArea.addEventListener("touchstart", (e) => {
  if (e.target.id === "start-btn") return;
  e.preventDefault();
  holdingJump = true;
  tryJump();
}, { passive: false });
document.addEventListener("touchend", () => { holdingJump = false; });

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    e.preventDefault();
    if (!running) {
      startGame();
      return;
    }
    holdingJump = true;
    tryJump();
  }
});
document.addEventListener("keyup", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    holdingJump = false;
  }
});

document.getElementById("start-btn").addEventListener("click", startGame);
updateHud();
loop();
