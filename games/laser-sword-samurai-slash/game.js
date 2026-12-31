const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreValEl = document.getElementById('score-val');
const bestValEl = document.getElementById('best-val');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');

const touchLeft = document.getElementById('touch-left');
const touchRight = document.getElementById('touch-right');
const touchSlash = document.getElementById('touch-slash');

let score = 0;
let highScore = localStorage.getItem('samurai_slash_best') || 0;
bestValEl.textContent = highScore;

let gameRunning = false;
let isMuted = false;
let audioCtx = null;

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

    if (type === 'slash') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.15);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'score') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'hit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.3);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'gameover') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.linearRampToValueAtTime(60, now + 0.6);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    }
  } catch (e) {
    console.error(e);
  }
}

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

const player = {
  x: 400,
  y: 350,
  width: 40,
  height: 60,
  vx: 0,
  speed: 6,
  facing: 1,
  isSlashing: false,
  slashTimer: 0
};

let enemies = [];
let particles = [];
let spawnTimer = 0;
let spawnInterval = 90;

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
  if (e.code === 'Space' || e.code === 'KeyJ') {
    triggerSlash();
  }
  initAudio();
});
window.addEventListener('keyup', e => {
  keys[e.code] = false;
});

function triggerSlash() {
  if (!gameRunning) return;
  if (!player.isSlashing) {
    player.isSlashing = true;
    player.slashTimer = 12;
    playSound('slash');

    // Check hits
    for (let i = enemies.length - 1; i >= 0; i--) {
      let en = enemies[i];
      let dist = Math.hypot((player.x + player.width/2) - (en.x + en.width/2), (player.y + player.height/2) - (en.y + en.height/2));
      if (dist < 90) {
        createExplosion(en.x + en.width/2, en.y + en.height/2, en.color);
        enemies.splice(i, 1);
        score += 10;
        scoreValEl.textContent = score;
        playSound('score');
      }
    }
  }
}

canvas.addEventListener('click', () => {
  initAudio();
  triggerSlash();
});

// Touch bindings
touchLeft.addEventListener('touchstart', e => { e.preventDefault(); keys['ArrowLeft'] = true; initAudio(); });
touchLeft.addEventListener('touchend', e => { e.preventDefault(); keys['ArrowLeft'] = false; });
touchRight.addEventListener('touchstart', e => { e.preventDefault(); keys['ArrowRight'] = true; initAudio(); });
touchRight.addEventListener('touchend', e => { e.preventDefault(); keys['ArrowRight'] = false; });
touchSlash.addEventListener('touchstart', e => { e.preventDefault(); triggerSlash(); initAudio(); });

function createExplosion(x, y, color) {
  for (let i = 0; i < 15; i++) {
    particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 8,
      radius: Math.random() * 4 + 2,
      color: color,
      alpha: 1,
      decay: Math.random() * 0.03 + 0.02
    });
  }
}

function spawnEnemy() {
  let side = Math.random() < 0.5 ? -40 : canvas.width + 40;
  let type = Math.random() < 0.25 ? 'fast' : 'normal';
  enemies.push({
    x: side,
    y: 350,
    width: 36,
    height: 44,
    vx: side < 0 ? (type === 'fast' ? 4.5 : 2.5) : (type === 'fast' ? -4.5 : -2.5),
    color: type === 'fast' ? '#f43f5e' : '#a855f7',
    type: type
  });
}

function startGame() {
  initAudio();
  score = 0;
  scoreValEl.textContent = score;
  enemies = [];
  particles = [];
  spawnTimer = 0;
  spawnInterval = 90;
  player.x = canvas.width / 2 - player.width / 2;
  player.isSlashing = false;
  player.slashTimer = 0;
  gameRunning = true;
  overlay.style.display = 'none';
}

function gameOver() {
  gameRunning = false;
  playSound('gameover');
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('samurai_slash_best', highScore);
    bestValEl.textContent = highScore;
  }
  overlayTitle.textContent = 'Game Over';
  overlayDesc.textContent = `You scored ${score} points. Practice your katana timing!`;
  startBtn.textContent = 'Play Again';
  overlay.style.display = 'flex';
}

startBtn.addEventListener('click', startGame);

function update() {
  if (!gameRunning) return;

  // Player movement
  if (keys['ArrowLeft'] || keys['KeyA']) {
    player.vx = -player.speed;
    player.facing = -1;
  } else if (keys['ArrowRight'] || keys['KeyD']) {
    player.vx = player.speed;
    player.facing = 1;
  } else {
    player.vx = 0;
  }

  player.x += player.vx;
  if (player.x < 10) player.x = 10;
  if (player.x > canvas.width - player.width - 10) player.x = canvas.width - player.width - 10;

  if (player.isSlashing) {
    player.slashTimer--;
    if (player.slashTimer <= 0) {
      player.isSlashing = false;
    }
  }

  // Spawning enemies
  spawnTimer++;
  if (spawnTimer >= spawnInterval) {
    spawnTimer = 0;
    spawnEnemy();
    if (spawnInterval > 35) spawnInterval -= 2;
  }

  // Update enemies
  for (let i = enemies.length - 1; i >= 0; i--) {
    let en = enemies[i];
    en.x += en.vx;

    // Check collision with player
    let pCenter = player.x + player.width / 2;
    let eCenter = en.x + en.width / 2;
    if (Math.abs(pCenter - eCenter) < 25) {
      playSound('hit');
      createExplosion(player.x + player.width/2, player.y + player.height/2, '#38bdf8');
      gameOver();
      break;
    }
  }

  // Update particles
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
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Background grid lines / cyberpunk floor
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 410);
  ctx.lineTo(canvas.width, 410);
  ctx.stroke();

  // Draw particles
  for (let p of particles) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw enemies
  for (let en of enemies) {
    ctx.fillStyle = en.color;
    ctx.fillRect(en.x, en.y, en.width, en.height);
    // Robot eye
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(en.x + (en.vx > 0 ? 22 : 6), en.y + 10, 8, 4);
  }

  // Draw player samurai
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(player.x, player.y, player.width, player.height);

  // Samurai head/helmet
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(player.x + 8, player.y - 12, 24, 16);

  // Draw laser sword & slash arc
  if (player.isSlashing) {
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    let arcX = player.x + player.width / 2 + player.facing * 40;
    let arcY = player.y + player.height / 2;
    ctx.arc(arcX, arcY, 45, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    let swordX = player.x + (player.facing > 0 ? player.width + 10 : -10);
    let swordY = player.y + 20;
    ctx.moveTo(swordX, swordY + 20);
    ctx.lineTo(swordX + player.facing * 25, swordY - 10);
    ctx.stroke();
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
