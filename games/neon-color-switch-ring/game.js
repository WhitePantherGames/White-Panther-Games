const canvas = document.getElementById("ringCanvas");
const ctx = canvas.getContext("2d");
const BEST_KEY = "wpg_color_switch_best_v1";

let W = 600;
let H = 720;

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    W = Math.round(rect.width);
    H = Math.round(rect.height);
    canvas.width = W;
    canvas.height = H;
    ball.x = W / 2;
    rings.forEach(r => (r.x = W / 2));
    switchers.forEach(sw => (sw.x = W / 2));
    stars.forEach(st => (st.x = W / 2));
  }
}

const COLORS = ["#38bdf8", "#f43f5e", "#facc15", "#22c55e"];

let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let running = false;
let cameraY = 0;
let graceFrames = 0;

const ball = { x: W / 2, y: H - 95, r: 13, vy: 0, colorIdx: 0 };
let rings = [];
let switchers = [];
let stars = [];
let particles = [];

window.addEventListener("resize", resizeCanvas);

function updateHud() {
  document.getElementById("score-val").textContent = score;
  document.getElementById("best-val").textContent = best;
}

function addParticles(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.5) * 7,
      life: 24, color
    });
  }
}

function spawnStage(yPos, idx) {
  const dir = idx % 2 === 0 ? 1 : -1;
  const rotSpeed = dir * Math.min(0.034, 0.011 + idx * 0.0013);
  rings.push({ x: W / 2, y: yPos, radius: 125, thick: 13, angle: Math.random() * Math.PI * 2, speed: rotSpeed });
  stars.push({ x: W / 2, y: yPos, r: 13, collected: false });
  if (idx > 0) {
    switchers.push({ x: W / 2, y: yPos + 310, r: 14, used: false });
  }
}

function startGame() {
  resizeCanvas();
  score = 0;
  cameraY = 0;
  graceFrames = 25;
  ball.x = W / 2;
  ball.y = H - 95;
  ball.vy = -6.2;
  ball.colorIdx = Math.floor(Math.random() * 4);
  rings = [];
  switchers = [];
  stars = [];
  particles = [];

  for (let i = 0; i < 6; i++) {
    spawnStage(H - 480 - i * 620, i);
  }

  updateHud();
  document.getElementById("overlay").classList.add("hidden");
  running = true;
}

function endGame() {
  running = false;
  window.WPG_SFX?.over();
  addParticles(ball.x, ball.y, COLORS[ball.colorIdx], 24);
  document.getElementById("ov-title").textContent = "💥 Wrong Color!";
  document.getElementById("ov-sub").textContent = `Final Score: ${score} • Personal Best: ${best}`;
  document.getElementById("start-btn").textContent = "Play Again 🔄";
  document.getElementById("overlay").classList.remove("hidden");
}

function jump() {
  if (!running) return;
  ball.vy = -8.0;
  window.WPG_SFX?.jump();
}

function update() {
  particles.forEach(pt => { pt.x += pt.vx; pt.y += pt.vy; pt.life--; });
  particles = particles.filter(pt => pt.life > 0);

  if (!running) return;
  if (graceFrames > 0) graceFrames--;

  ball.vy += 0.36;
  ball.y += ball.vy;

  if (ball.y < cameraY + H * 0.5) {
    cameraY = ball.y - H * 0.5;
  }

  const topRing = rings[rings.length - 1];
  if (topRing && topRing.y > cameraY - 650) {
    spawnStage(topRing.y - 620, rings.length);
  }

  if (ball.y - ball.r > cameraY + H) {
    endGame();
    return;
  }

  for (const sw of switchers) {
    if (!sw.used && Math.abs(ball.y - sw.y) < ball.r + sw.r) {
      sw.used = true;
      ball.colorIdx = (ball.colorIdx + 1 + Math.floor(Math.random() * 3)) % 4;
      window.WPG_SFX?.click();
    }
  }

  for (const st of stars) {
    if (!st.collected && Math.abs(ball.y - st.y) < ball.r + st.r) {
      st.collected = true;
      score += 1;
      if (score > best) {
        best = score;
        localStorage.setItem(BEST_KEY, String(best));
      }
      window.WPG_SFX?.win();
      addParticles(st.x, st.y, "#facc15", 12);
      updateHud();
    }
  }

  for (const r of rings) {
    r.angle = (r.angle + r.speed) % (Math.PI * 2);
    const dy = ball.y - r.y;
    const dist = Math.abs(dy);

    if (dist + ball.r > r.radius - r.thick / 2 && dist - ball.r < r.radius + r.thick / 2) {
      const contactWorldAngle = dy < 0 ? Math.PI * 1.5 : Math.PI * 0.5;
      let relAngle = (contactWorldAngle - r.angle) % (Math.PI * 2);
      if (relAngle < 0) relAngle += Math.PI * 2;
      const segIdx = Math.floor(relAngle / (Math.PI / 2)) % 4;

      if (graceFrames === 0 && segIdx !== ball.colorIdx) {
        endGame();
        return;
      }
    }
  }
}

function draw() {
  ctx.fillStyle = "#070b14";
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(0, -cameraY);

  for (const r of rings) {
    if (r.y - cameraY > H + 180 || r.y - cameraY < -180) continue;
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = COLORS[i];
      ctx.lineWidth = r.thick;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, r.angle + i * (Math.PI / 2), r.angle + (i + 1) * (Math.PI / 2));
      ctx.stroke();
    }
  }

  for (const st of stars) {
    if (st.collected) continue;
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const sw of switchers) {
    if (sw.used) continue;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = COLORS[i];
      ctx.beginPath();
      ctx.moveTo(sw.x, sw.y);
      ctx.arc(sw.x, sw.y, sw.r, i * (Math.PI / 2), (i + 1) * (Math.PI / 2));
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.fillStyle = COLORS[ball.colorIdx];
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();

  for (const pt of particles) {
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, 4, 4);
  }

  ctx.restore();
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

const tapArea = document.getElementById("tap-area");
tapArea.addEventListener("mousedown", (e) => { if (e.target.id !== "start-btn") jump(); });
tapArea.addEventListener("touchstart", (e) => {
  if (e.target.id !== "start-btn") { e.preventDefault(); jump(); }
}, { passive: false });

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    e.preventDefault();
    if (!running) startGame();
    else jump();
  }
});

document.getElementById("start-btn").addEventListener("click", startGame);
resizeCanvas();
updateHud();
loop();
