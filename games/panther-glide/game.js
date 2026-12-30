const canvas = document.getElementById("glideCanvas");
const ctx = canvas.getContext("2d");
const BEST_KEY = "wpg_panther_glide_best_v1";

const W = canvas.width;
const H = canvas.height;

let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let running = false;
let gameOver = false;
let frame = 0;

const player = { x: 96, y: H / 2, r: 16, vy: 0 };
let gates = [];
let orbs = [];
let particles = [];
let stars = Array.from({ length: 28 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  s: Math.random() * 2 + 1
}));

function updateHud() {
  document.getElementById("score-val").textContent = score;
  document.getElementById("best-val").textContent = best;
  const mult = (1 + Math.min(Math.floor(score / 10) * 0.2, 1.4)).toFixed(1);
  document.getElementById("speed-badge").textContent = `SPEED ${mult}x`;
}

function addParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 0.5) * 6,
      life: 22, color
    });
  }
}

function flap() {
  if (!running) return;
  player.vy = -7.4;
  addParticles(player.x - 12, player.y + 4, "#38bdf8", 5);
}

function spawnGate() {
  const gap = Math.max(126, 158 - Math.floor(score / 5) * 3);
  const margin = 64;
  const topH = Math.floor(Math.random() * (H - gap - margin * 2)) + margin;
  gates.push({ x: W + 20, w: 52, topH, gap, passed: false });

  if (Math.random() < 0.65) {
    orbs.push({ x: W + 46, y: topH + gap / 2, r: 10 });
  }
}

function startGame() {
  score = 0;
  frame = 0;
  gameOver = false;
  player.y = H / 2;
  player.vy = -4;
  gates = [];
  orbs = [];
  particles = [];
  updateHud();
  document.getElementById("overlay").classList.add("hidden");
  running = true;
}

function endGame() {
  running = false;
  gameOver = true;
  addParticles(player.x, player.y, "#f43f5e", 22);
  document.getElementById("ov-title").textContent = "💥 Crash!";
  document.getElementById("ov-sub").textContent = `Final Score: ${score} • Personal Best: ${best}`;
  document.getElementById("start-btn").textContent = "Fly Again 🔄";
  document.getElementById("overlay").classList.remove("hidden");
}

function update() {
  stars.forEach(st => {
    st.x -= st.s * 0.6;
    if (st.x < 0) { st.x = W; st.y = Math.random() * H; }
  });

  particles.forEach(pt => { pt.x += pt.vx; pt.y += pt.vy; pt.life--; });
  particles = particles.filter(pt => pt.life > 0);

  if (!running) return;

  frame++;
  const speed = 2.9 + Math.min(score * 0.04, 2.2);

  player.vy += 0.36;
  player.y += player.vy;

  if (frame % 92 === 0) spawnGate();

  for (let i = gates.length - 1; i >= 0; i--) {
    const g = gates[i];
    g.x -= speed;

    if (!g.passed && g.x + g.w < player.x) {
      g.passed = true;
      score += 1;
      if (score > best) {
        best = score;
        localStorage.setItem(BEST_KEY, String(best));
      }
      updateHud();
    }

    const hitX = player.x + player.r - 3 > g.x && player.x - player.r + 3 < g.x + g.w;
    const hitY = player.y - player.r + 3 < g.topH || player.y + player.r - 3 > g.topH + g.gap;
    if (hitX && hitY) {
      endGame();
      return;
    }

    if (g.x + g.w < -10) gates.splice(i, 1);
  }

  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i];
    o.x -= speed;
    if (Math.hypot(player.x - o.x, player.y - o.y) < player.r + o.r) {
      score += 3;
      if (score > best) {
        best = score;
        localStorage.setItem(BEST_KEY, String(best));
      }
      addParticles(o.x, o.y, "#facc15", 12);
      orbs.splice(i, 1);
      updateHud();
    } else if (o.x < -20) {
      orbs.splice(i, 1);
    }
  }

  if (player.y - player.r < 0 || player.y + player.r > H) {
    endGame();
  }
}

function draw() {
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
  for (const st of stars) ctx.fillRect(st.x, st.y, st.s, st.s);

  for (const g of gates) {
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;

    ctx.fillRect(g.x, 0, g.w, g.topH);
    ctx.strokeRect(g.x, -2, g.w, g.topH + 2);

    const botY = g.topH + g.gap;
    ctx.fillRect(g.x, botY, g.w, H - botY);
    ctx.strokeRect(g.x, botY, g.w, H - botY + 2);
  }

  for (const o of orbs) {
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // White Panther Flyer
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(Math.max(-0.45, Math.min(0.65, player.vy * 0.06)));

  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(0, 0, player.r, 0, Math.PI * 2);
  ctx.fill();

  // Panther Ears
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(-6, -22);
  ctx.lineTo(1, -13);
  ctx.moveTo(4, -13);
  ctx.lineTo(10, -21);
  ctx.lineTo(13, -9);
  ctx.fill();

  // Cyan Visor Eye
  ctx.fillStyle = "#06b6d4";
  ctx.fillRect(4, -5, 8, 4);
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
  if (e.target.id !== "start-btn") flap();
});
tapArea.addEventListener("touchstart", (e) => {
  if (e.target.id !== "start-btn") {
    e.preventDefault();
    flap();
  }
}, { passive: false });

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    e.preventDefault();
    if (!running) startGame();
    else flap();
  }
});

document.getElementById("start-btn").addEventListener("click", startGame);
updateHud();
loop();
