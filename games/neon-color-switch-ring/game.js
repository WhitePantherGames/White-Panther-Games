const canvas = document.getElementById("ringCanvas");
const ctx = canvas.getContext("2d");
const BEST_KEY = "wpg_color_switch_best_v1";

const W = canvas.width;
const H = canvas.height;
const COLORS = ["#38bdf8", "#f43f5e", "#facc15", "#22c55e"]; // Cyan, Pink, Yellow, Green

let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let running = false;
let cameraY = 0;

const ball = { x: W / 2, y: H - 110, r: 11, vy: 0, colorIdx: 0 };
let rings = [];
let switchers = [];
let stars = [];
let particles = [];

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
  const rotSpeed = dir * Math.min(0.048, 0.022 + idx * 0.002);
  rings.push({ x: W / 2, y: yPos, radius: 74, thick: 14, angle: Math.random() * Math.PI * 2, speed: rotSpeed });
  stars.push({ x: W / 2, y: yPos, r: 10, collected: false });
  if (idx > 0) {
    switchers.push({ x: W / 2, y: yPos + 135, r: 12, used: false });
  }
}

function startGame() {
  score = 0;
  cameraY = 0;
  ball.y = H - 110;
  ball.vy = -5.5;
  ball.colorIdx = Math.floor(Math.random() * 4);
  rings = [];
  switchers = [];
  stars = [];
  particles = [];

  for (let i = 0; i < 6; i++) {
    spawnStage(H - 270 - i * 270, i);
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
  ball.vy = -7.6;
  window.WPG_SFX?.jump();
}

function update() {
  particles.forEach(pt => { pt.x += pt.vx; pt.y += pt.vy; pt.life--; });
  particles = particles.filter(pt => pt.life > 0);

  if (!running) return;

  ball.vy += 0.36;
  ball.y += ball.vy;

  // Camera follows upward progress
  if (ball.y < cameraY + H * 0.45) {
    cameraY = ball.y - H * 0.45;
  }

  // Spawn endless rings above
  const topRing = rings[rings.length - 1];
  if (topRing && topRing.y > cameraY - 300) {
    spawnStage(topRing.y - 270, rings.length);
  }

  // Fell below screen
  if (ball.y - ball.r > cameraY + H) {
    endGame();
    return;
  }

  // Color switchers
  for (const sw of switchers) {
    if (!sw.used && Math.abs(ball.y - sw.y) < ball.r + sw.r) {
      sw.used = true;
      ball.colorIdx = (ball.colorIdx + 1 + Math.floor(Math.random() * 3)) % 4;
      window.WPG_SFX?.click();
    }
  }

  // Stars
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

  // Ring collisions
  for (const r of rings) {
    r.angle = (r.angle + r.speed) % (Math.PI * 2);
    const dy = ball.y - r.y;
    const dist = Math.abs(dy);

    // Check top or bottom arc of the ring
    if (dist + ball.r > r.radius - r.thick / 2 && dist - ball.r < r.radius + r.thick / 2) {
      // Top of ring = -PI/2 (3*PI/2), Bottom of ring = PI/2
      const contactWorldAngle = dy < 0 ? Math.PI * 1.5 : Math.PI * 0.5;
      let relAngle = (contactWorldAngle - r.angle) % (Math.PI * 2);
      if (relAngle < 0) relAngle += Math.PI * 2;
      const segIdx = Math.floor(relAngle / (Math.PI / 2)) % 4;

      if (segIdx !== ball.colorIdx) {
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

  // Rings
  for (const r of rings) {
    if (r.y - cameraY > H + 120 || r.y - cameraY < -120) continue;
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = COLORS[i];
      ctx.lineWidth = r.thick;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, r.angle + i * (Math.PI / 2), r.angle + (i + 1) * (Math.PI / 2));
      ctx.stroke();
    }
  }

  // Stars
  for (const st of stars) {
    if (st.collected) continue;
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Color Switchers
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

  // Ball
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
updateHud();
loop();
