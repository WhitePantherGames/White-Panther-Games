const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreValEl = document.getElementById('score-val');
const bestValEl = document.getElementById('best-val');
const waveValEl = document.getElementById('wave-val');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');

const touchControls = document.getElementById('touch-controls');
const virtualJoystick = document.getElementById('virtual-joystick');
const joystickKnob = document.getElementById('joystick-knob');
const fireBtn = document.getElementById('fire-btn');

let audioCtx = null;
let isMuted = false;
let gameRunning = false;

let score = 0;
let bestScore = localStorage.getItem('cyber_zombie_best') || 0;
bestValEl.textContent = bestScore;

let wave = 1;
let zombiesToSpawn = 5;
let spawnTimer = 0;

const player = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  radius: 16,
  speed: 3.5,
  angle: 0,
  hp: 100,
  maxHp: 100,
  fireCooldown: 0
};

let bullets = [];
let zombies = [];
let particles = [];

const keys = {};
let mouse = { x: canvas.width / 2, y: canvas.height / 2, down: false };

let touchData = {
  active: false, 
  id: null,
  startX: 0,
  startY: 0,
  currentX: 0,
  currentY: 0,
  angle: 0,
  force: 0
};
let touchFiring = false;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playSound(type) {
  if (isMuted || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'shoot') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'hit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'zombieDie') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.2);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'wave') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.3);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'gameOver') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(40, now + 0.8);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.8);
      osc.start(now);
      osc.stop(now + 0.8);
    }
  } catch (e) {}
}

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  initAudio();
});
window.addEventListener('keyup', e => {
  keys[e.code] = false;
});

canvas.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  mouse.x = (e.clientX - rect.left) * scaleX;
  mouse.y = (e.clientY - rect.top) * scaleY;
});
canvas.addEventListener('mousedown', e => {
  if (e.button === 0) {
    mouse.down = true;
    initAudio();
  }
});
canvas.addEventListener('mouseup', () => {
  mouse.down = false;
});

virtualJoystick.addEventListener('touchstart', e => {
  initAudio();
  const touch = e.changedTouches[0];
  touchData.active = true;
  touchData.id = touch.identifier;
  const rect = virtualJoystick.getBoundingClientRect();
  touchData.startX = rect.left + rect.width / 2;
  touchData.startY = rect.top + rect.height / 2;
  updateJoystick(touch.clientX, touch.clientY);
  e.preventDefault();
});

window.addEventListener('touchmove', e => {
  if (!touchData.active) return;
  for (let i = 0; i < e.changedTouches.length; i++) {
    const touch = e.changedTouches[i];
    if (touch.identifier === touchData.id) {
      updateJoystick(touch.clientX, touch.clientY);
    }
  }
  e.preventDefault();
}, { passive: false });

window.addEventListener('touchend', e => {
  if (!touchData.active) return;
  for (let i = 0; i < e.changedTouches.length; i++) {
    const touch = e.changedTouches[i];
    if (touch.identifier === touchData.id) {
      touchData.active = false;
      touchData.force = 0;
      joystickKnob.style.transform = `translate(0px, 0px)`;
    }
  }
});

fireBtn.addEventListener('touchstart', e => {
  touchFiring = true;
  initAudio();
  e.preventDefault();
});
fireBtn.addEventListener('touchend', e => {
  touchFiring = false;
  e.preventDefault();
});

function updateJoystick(clientX, clientY) {
  const maxDist = 30;
  let dx = clientX - touchData.startX;
  let dy = clientY - touchData.startY;
  let dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > maxDist) {
    dx = (dx / dist) * maxDist;
    dy = (dy / dist) * maxDist;
    dist = maxDist;
  }
  joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  touchData.angle = Math.atan2(dy, dx);
  touchData.force = dist / maxDist;
}

function startGame() {
  initAudio();
  score = 0;
  wave = 1;
  zombiesToSpawn = 5;
  spawnTimer = 0;
  player.hp = player.maxHp;
  player.x = canvas.width / 2;
  player.y = canvas.height / 2;
  bullets = [];
  zombies = [];
  particles = [];
  scoreValEl.textContent = score;
  waveValEl.textContent = wave;
  overlay.style.display = 'none';
  gameRunning = true;
}

function gameOver() {
  gameRunning = false;
  playSound('gameOver');
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem('cyber_zombie_best', bestScore);
    bestValEl.textContent = bestScore;
  }
  overlayTitle.textContent = 'GAME OVER';
  overlayDesc.textContent = `You survived ${wave - 1} waves with a score of ${score}`;
  startBtn.textContent = 'PLAY AGAIN';
  overlay.style.display = 'flex';
}

startBtn.addEventListener('click', startGame);

function spawnZombie() {
  const side = Math.floor(Math.random() * 4);
  let x, y;
  if (side === 0) { x = Math.random() * canvas.width; y = -30; }
  else if (side === 1) { x = canvas.width + 30; y = Math.random() * canvas.height; }
  else if (side === 2) { x = Math.random() * canvas.width; y = canvas.height + 30; }
  else { x = -30; y = Math.random() * canvas.height; }

  const isFast = Math.random() < 0.2 + (wave * 0.02);
  zombies.push({
    x: x,
    y: y,
    radius: 14,
    speed: isFast ? 2.4 + Math.min(wave * 0.1, 1.5) : 1.4 + Math.min(wave * 0.05, 1.0),
    hp: isFast ? 1 : 2 + Math.floor(wave / 2),
    maxHp: isFast ? 1 : 2 + Math.floor(wave / 2),
    color: isFast ? '#f43f5e' : '#22c55e',
    isFast: isFast
  });
}

function createParticles(x, y, color, count = 6) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 3 + 1;
    particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: Math.random() * 3 + 1,
      color: color,
      alpha: 1,
      decay: Math.random() * 0.03 + 0.02
    });
  }
}

function update() {
  if (!gameRunning) return;

  let dx = 0;
  let dy = 0;
  if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

  if (dx !== 0 && dy !== 0) {
    dx *= 0.7071;
    dy *= 0.7071;
  }

  if (touchData.active) {
    dx = Math.cos(touchData.angle) * touchData.force;
    dy = Math.sin(touchData.angle) * touchData.force;
  }

  player.x += dx * player.speed;
  player.y += dy * player.speed;

  player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));

  if (touchData.active) {
    let nearestZ = null;
    let minDist = Infinity;
    for (let z of zombies) {
      let dist = Math.hypot(z.x - player.x, z.y - player.y);
      if (dist < minDist) {
        minDist = dist;
        nearestZ = z;
      }
    }
    if (nearestZ) {
      player.angle = Math.atan2(nearestZ.y - player.y, nearestZ.x - player.x);
    }
  } else {
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  }

  if (player.fireCooldown > 0) player.fireCooldown--;

  if ((mouse.down || touchFiring || keys['Space']) && player.fireCooldown <= 0) {
    const bSpeed = 9;
    bullets.push({
      x: player.x + Math.cos(player.angle) * 20,
      y: player.y + Math.sin(player.angle) * 20,
      vx: Math.cos(player.angle) * bSpeed,
      vy: Math.sin(player.angle) * bSpeed,
      radius: 4
    });
    playSound('shoot');
    player.fireCooldown = 12;
  }

  for (let i = bullets.length - 1; i >= 0; i--) {
    let b = bullets[i];
    b.x += b.vx;
    b.y += b.vy;

    if (b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height) {
      bullets.splice(i, 1);
      continue;
    }

    for (let j = zombies.length - 1; j >= 0; j--) {
      let z = zombies[j];
      let dist = Math.hypot(b.x - z.x, b.y - z.y);
      if (dist < b.radius + z.radius) {
        z.hp--;
        createParticles(b.x, b.y, '#38bdf8', 4);
        playSound('hit');
        bullets.splice(i, 1);

        if (z.hp <= 0) {
          createParticles(z.x, z.y, z.color, 10);
          playSound('zombieDie');
          zombies.splice(j, 1);
          score += z.isFast ? 15 : 10;
          scoreValEl.textContent = score;
        }
        break;
      }
    }
  }

  for (let i = zombies.length - 1; i >= 0; i--) {
    let z = zombies[i];
    let angleToPlayer = Math.atan2(player.y - z.y, player.x - z.x);
    z.x += Math.cos(angleToPlayer) * z.speed;
    z.y += Math.sin(angleToPlayer) * z.speed;

    let dist = Math.hypot(player.x - z.x, player.y - z.y);
    if (dist < player.radius + z.radius) {
      player.hp -= 0.8;
      createParticles(player.x, player.y, '#ef4444', 1);
      if (player.hp <= 0) {
        gameOver();
      }
    }
  }

  spawnTimer++;
  if (zombies.length === 0 && zombiesToSpawn <= 0) {
    wave++;
    waveValEl.textContent = wave;
    zombiesToSpawn = 5 + wave * 3;
    playSound('wave');
  }

  if (zombiesToSpawn > 0 && spawnTimer > Math.max(20, 60 - wave * 3)) {
    spawnZombie();
    zombiesToSpawn--;
    spawnTimer = 0;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= p.decay;
    if (p.alpha <= 0) {
      particles.splice(i, 1);
    }
  }
}

function draw() {
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 1;
  const gridSize = 40;
  for (let x = 0; x < canvas.width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  for (let p of particles) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let z of zombies) {
    ctx.save();
    ctx.fillStyle = z.color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = z.color;
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(z.x - 4, z.y - 3, 3, 0, Math.PI * 2);
    ctx.arc(z.x + 4, z.y - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let b of bullets) {
    ctx.save();
    ctx.fillStyle = '#38bdf8';
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#38bdf8';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  ctx.fillStyle = '#38bdf8';
  ctx.shadowBlur = 12;
  ctx.shadowColor = '#38bdf8';
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(4, -4, 12, 8);
  ctx.restore();

  const barWidth = 40;
  const barHeight = 6;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(player.x - barWidth / 2, player.y - player.radius - 12, barWidth, barHeight);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(player.x - barWidth / 2, player.y - player.radius - 12, barWidth * (player.hp / player.maxHp), barHeight);
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);