
const canvas = document.getElementById("fightCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
const GROUND = H - 44;
const GRAVITY = 0.65;

let vsCpu = true;
let running = false;
let timeLeft = 60;
let timerInterval = null;
let p1Wins = 0;
let p2Wins = 0;
let projectiles = [];
let particles = [];
let floatTexts = [];

const keys = {};

function createFighter(x, facing, color, accent) {
  return {
    x, y: GROUND, vx: 0, vy: 0, w: 38, h: 78,
    facing, color, accent,
    hp: 100, energy: 100,
    blocking: false,
    atkType: null, atkTimer: 0, hitDone: false,
    hurtTimer: 0, combo: 0
  };
}

let p1 = createFighter(140, 1, "#f8fafc", "#38bdf8");
let p2 = createFighter(460, -1, "#1e293b", "#f43f5e");

function updateHud() {
  document.getElementById("p1-hp").style.width = `${Math.max(0, p1.hp)}%`;
  document.getElementById("p2-hp").style.width = `${Math.max(0, p2.hp)}%`;
  document.getElementById("p1-en").style.width = `${Math.max(0, p1.energy)}%`;
  document.getElementById("p2-en").style.width = `${Math.max(0, p2.energy)}%`;
  document.getElementById("p1-wins").textContent = `W: ${p1Wins}`;
  document.getElementById("p2-wins").textContent = `W: ${p2Wins}`;
  document.getElementById("round-timer").textContent = timeLeft;
}

function addParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.5) * 7,
      life: 20, color
    });
  }
}

function addFloatText(x, y, text, color) {
  floatTexts.push({ x, y, text, color, life: 36 });
}

function triggerAttack(f, type) {
  if (f.atkTimer > 0 || f.hurtTimer > 0 || f.blocking) return;
  if (type === "blast") {
    if (f.energy < 35) return;
    f.energy -= 35;
    f.atkType = "blast";
    f.atkTimer = 16;
    projectiles.push({
      owner: f,
      x: f.x + f.w / 2 + f.facing * 26,
      y: f.y - f.h * 0.62,
      vx: f.facing * 8.5,
      r: 10,
      color: f.accent
    });
    return;
  }
  f.atkType = type;
  f.atkTimer = type === "punch" ? 14 : 20;
  f.hitDone = false;
}

function startRound() {
  p1 = createFighter(140, 1, "#f8fafc", "#38bdf8");
  p2 = createFighter(460, -1, "#334155", "#f43f5e");
  projectiles = [];
  particles = [];
  floatTexts = [];
  timeLeft = 60;
  updateHud();
  document.getElementById("overlay").classList.add("hidden");
  running = true;

  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (!running) return;
    timeLeft -= 1;
    updateHud();
    if (timeLeft <= 0) {
      endRound(p1.hp >= p2.hp ? "P1" : "P2", "⏰ Time Up!");
    }
  }, 1000);
}

function endRound(winner, reason) {
  running = false;
  clearInterval(timerInterval);
  if (winner === "P1") p1Wins++;
  else p2Wins++;
  updateHud();

  const title = winner === "P1" ? "🏆 White Panther Wins!" : vsCpu ? "💀 Shadow Bot Wins!" : "🏆 Player 2 Wins!";
  document.getElementById("ov-title").textContent = title;
  document.getElementById("ov-sub").textContent = `${reason} • Score: ${p1Wins} - ${p2Wins}`;
  document.getElementById("start-btn").textContent = "Next Round ⚔️";
  document.getElementById("overlay").classList.remove("hidden");
}

function updateCpu() {
  const dist = p1.x - p2.x;
  const absDist = Math.abs(dist);
  p2.blocking = false;

  if (p1.atkTimer > 0 && absDist < 85 && Math.random() < 0.35) {
    p2.blocking = true;
    p2.vx = 0;
    return;
  }

  if (absDist > 72) {
    p2.vx = Math.sign(dist) * 3.4;
    if (absDist > 210 && p2.energy >= 50 && Math.random() < 0.025) {
      triggerAttack(p2, "blast");
    }
  } else {
    p2.vx = 0;
    if (Math.random() < 0.065) {
      triggerAttack(p2, Math.random() < 0.6 ? "punch" : "kick");
    }
  }
  if (p2.y >= GROUND && Math.random() < 0.01) {
    p2.vy = -12.5;
  }
}

function updateFighter(f, opp, controls) {
  f.energy = Math.min(100, f.energy + 0.16);

  if (controls) {
    f.blocking = Boolean(keys[controls.block]) && f.y >= GROUND && f.atkTimer === 0;
    if (!f.blocking && f.hurtTimer === 0) {
      if (keys[controls.left]) f.vx = -4.3;
      else if (keys[controls.right]) f.vx = 4.3;
      else f.vx = 0;

      if (keys[controls.jump] && f.y >= GROUND) f.vy = -13;
      if (keys[controls.punch]) triggerAttack(f, "punch");
      if (keys[controls.kick]) triggerAttack(f, "kick");
      if (keys[controls.blast]) triggerAttack(f, "blast");
    } else {
      f.vx = 0;
    }
  }

  if (f.atkTimer === 0 && f.hurtTimer === 0) {
    f.facing = opp.x >= f.x ? 1 : -1;
  }

  f.x += f.vx;
  f.y += f.vy;
  if (f.y < GROUND) f.vy += GRAVITY;
  else { f.y = GROUND; f.vy = 0; }
  f.x = Math.max(24, Math.min(W - f.w - 24, f.x));

  if (f.hurtTimer > 0) f.hurtTimer--;
  if (f.atkTimer > 0) {
    f.atkTimer--;
    if (!f.hitDone && f.atkType !== "blast" && f.atkTimer === 8) {
      const reach = f.atkType === "punch" ? 48 : 64;
      const hitX = f.facing === 1 ? f.x + f.w : f.x - reach;
      if (hitX < opp.x + opp.w && hitX + reach > opp.x && Math.abs(f.y - opp.y) < 55) {
        f.hitDone = true;
        const rawDmg = f.atkType === "punch" ? 8 : 13;
        const dmg = opp.blocking ? Math.ceil(rawDmg * 0.25) : rawDmg;
        opp.hp -= dmg;
        opp.vx = f.facing * (opp.blocking ? 2 : 6);
        if (!opp.blocking) {
          opp.hurtTimer = 10;
          f.combo += 1;
          addParticles(opp.x + opp.w / 2, opp.y - opp.h / 2, f.accent, 12);
          addFloatText(opp.x, opp.y - opp.h - 8, f.combo > 1 ? `${f.combo}x HIT! -${dmg}` : `-${dmg}`, "#facc15");
        } else {
          addFloatText(opp.x, opp.y - opp.h - 8, `BLOCKED -${dmg}`, "#38bdf8");
        }
        updateHud();
      }
    }
    if (f.atkTimer === 0) f.atkType = null;
  }
}

function update() {
  if (!running) return;

  updateFighter(p1, p2, { left: "KeyA", right: "KeyD", jump: "KeyW", block: "KeyS", punch: "KeyJ", kick: "KeyK", blast: "KeyL" });

  if (vsCpu) {
    updateCpu();
    updateFighter(p2, p1, null);
  } else {
    updateFighter(p2, p1, { left: "ArrowLeft", right: "ArrowRight", jump: "ArrowUp", block: "ArrowDown", punch: "Digit1", kick: "Digit2", blast: "Digit3" });
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    const target = pr.owner === p1 ? p2 : p1;
    pr.x += pr.vx;
    if (
      pr.x + pr.r > target.x &&
      pr.x - pr.r < target.x + target.w &&
      pr.y > target.y - target.h &&
      pr.y < target.y
    ) {
      const dmg = target.blocking ? 5 : 16;
      target.hp -= dmg;
      if (!target.blocking) target.hurtTimer = 12;
      addParticles(pr.x, pr.y, pr.color, 16);
      addFloatText(target.x, target.y - target.h - 10, target.blocking ? `SHIELD -${dmg}` : `BLAST! -${dmg}`, pr.color);
      projectiles.splice(i, 1);
      updateHud();
    } else if (pr.x < 0 || pr.x > W) {
      projectiles.splice(i, 1);
    }
  }

  particles.forEach(pt => { pt.x += pt.vx; pt.y += pt.vy; pt.life--; });
  particles = particles.filter(pt => pt.life > 0);

  floatTexts.forEach(ft => { ft.y -= 0.8; ft.life--; });
  floatTexts = floatTexts.filter(ft => ft.life > 0);

  if (p1.hp <= 0) endRound("P2", "💥 K.O.!");
  else if (p2.hp <= 0) endRound("P1", "💥 K.O.!");
}

function drawFighter(f) {
  ctx.save();
  if (f.hurtTimer > 0 && f.hurtTimer % 2 === 0) ctx.globalAlpha = 0.55;

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(f.x + f.w / 2, GROUND + 4, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = f.color;
  ctx.beginPath();
  ctx.roundRect(f.x, f.y - f.h + 22, f.w, f.h - 22, 8);
  ctx.fill();

  // Head + Panther Ears
  ctx.beginPath();
  ctx.arc(f.x + f.w / 2, f.y - f.h + 14, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(f.x + 7, f.y - f.h + 6);
  ctx.lineTo(f.x + 11, f.y - f.h - 6);
  ctx.lineTo(f.x + 17, f.y - f.h + 3);
  ctx.moveTo(f.x + f.w - 7, f.y - f.h + 6);
  ctx.lineTo(f.x + f.w - 11, f.y - f.h - 6);
  ctx.lineTo(f.x + f.w - 17, f.y - f.h + 3);
  ctx.fill();

  // Glowing Eyes
  ctx.fillStyle = f.accent;
  const eyeX = f.facing === 1 ? f.x + f.w - 13 : f.x + 6;
  ctx.fillRect(eyeX, f.y - f.h + 10, 7, 4);

  // Attack Limb
  if (f.atkType === "punch" || f.atkType === "kick") {
    ctx.fillStyle = f.accent;
    const reach = f.atkType === "punch" ? 28 : 42;
    const limbY = f.atkType === "punch" ? f.y - 52 : f.y - 28;
    const limbX = f.facing === 1 ? f.x + f.w : f.x - reach;
    ctx.beginPath();
    ctx.roundRect(limbX, limbY, reach, 11, 5);
    ctx.fill();
  }

  // Block Shield
  if (f.blocking) {
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.x + f.w / 2 + f.facing * 16, f.y - f.h / 2, 34, -1.1, 1.1);
    ctx.stroke();
  }
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  // Arena Sky & Neon Grid Floor
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND);
  grad.addColorStop(0, "#090d16");
  grad.addColorStop(1, "#1e1b4b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, GROUND);

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND);
  ctx.lineTo(W, GROUND);
  ctx.stroke();

  drawFighter(p1);
  drawFighter(p2);

  for (const pr of projectiles) {
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const pt of particles) {
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, 4, 4);
  }

  for (const ft of floatTexts) {
    ctx.fillStyle = ft.color;
    ctx.font = "900 13px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(ft.text, ft.x, ft.y);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

document.addEventListener("keydown", (e) => { keys[e.code] = true; });
document.addEventListener("keyup", (e) => { keys[e.code] = false; });

// Mobile Touch Controls
const actMap = { left: "KeyA", right: "KeyD", jump: "KeyW", block: "KeyS", punch: "KeyJ", kick: "KeyK", blast: "KeyL" };
document.querySelectorAll(".t-btn").forEach(btn => {
const code = actMap[btn.dataset.act];
btn.addEventListener("touchstart", (e) => { e.preventDefault(); keys[code] = true; });
btn.addEventListener("touchend", (e) => { e.preventDefault(); keys[code] = false; });
btn.addEventListener("mousedown", () => { keys[code] = true; });
btn.addEventListener("mouseup", () => { keys[code] = false; });
});
document.getElementById("mode-cpu").addEventListener("click", () => {
vsCpu = true;
document.getElementById("mode-cpu").classList.add("active");
document.getElementById("mode-pvp").classList.remove("active");
document.getElementById("p2-name").textContent = "SHADOW BOT 🤖";
startRound();
});
document.getElementById("mode-pvp").addEventListener("click", () => {
vsCpu = false;
document.getElementById("mode-pvp").classList.add("active");
document.getElementById("mode-cpu").classList.remove("active");
document.getElementById("p2-name").textContent = "PLAYER 2 👤";
startRound();
});
document.getElementById("start-btn").addEventListener("click", startRound);
updateHud();
loop();
