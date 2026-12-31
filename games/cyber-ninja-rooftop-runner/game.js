const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlaySubtitle = document.getElementById('overlay-subtitle');
const startBtn = document.getElementById('start-btn');
const scoreDisplay = document.getElementById('score-display');
const bestDisplay = document.getElementById('best-display');
const muteBtn = document.getElementById('mute-btn');

const btnJump = document.getElementById('btn-jump');
const btnSlide = document.getElementById('btn-slide');
const btnAttack = document.getElementById('btn-attack');

let audioCtx = null;
let isMuted = false;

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
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  if (type === 'jump') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.15);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    osc.start(now);
    osc.stop(now + 0.15);
  } else if (type === 'slash') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (type === 'hit') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(40, now + 0.3);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === 'score') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.2);
  } else if (type === 'gameover') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.linearRampToValueAtTime(60, now + 0.5);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
    osc.start(now);
    osc.stop(now + 0.5);
  }
}

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

let gameStarted = false;
let gameOver = false;
let score = 0;
let bestScore = localStorage.getItem('cyber_ninja_best') || 0;
bestDisplay.textContent = `BEST: ${Math.floor(bestScore)}`;

let gameSpeed = 4.2;
let baseSpeed = 4.2;

const player = {
  x: 100,
  y: 270,
  w: 40,
  h: 50,
  vy: 0,
  jumpForce: -12,
  gravity: 0.48,
  isGrounded: true,
  isSliding: false,
  slideTimer: 0,
  isAttacking: false,
  attackTimer: 0
};

let buildings = [];
let obstacles = [];
let particles = [];
let buildingTimer = 0;
let obstacleTimer = 0;

function resetGame() {
  score = 0;
  gameSpeed = baseSpeed;
  player.y = 270;
  player.vy = 0;
  player.isGrounded = true;
  player.isSliding = false;
  player.slideTimer = 0;
  player.isAttacking = false;
  player.attackTimer = 0;
  buildings = [];
  obstacles = [];
  particles = [];
  buildingTimer = 0;
  obstacleTimer = 0;
  gameOver = false;

  // Initial buildings to fill screen
  let currentX = 0;
  while (currentX < canvas.width + 200) {
    let w = 250 + Math.random() * 150;
    let h = 180 + Math.random() * 120;
    buildings.push({ x: currentX, w: w, h: h, color: '#1e293b' });
    currentX += w;
  }
}

function spawnObstacle() {
  let lastBuilding = buildings[buildings.length - 1];
  if (!lastBuilding) return;
  
  let typeRand = Math.random();
  let obsY = 320;
  let obsH = 40;
  let obsW = 30;
  let type = 'drone';

  if (typeRand < 0.45) {
    type = 'barrier';
    obsW = 30;
    obsH = 45;
    obsY = 320 - obsH;
  } else if (typeRand < 0.8) {
    type = 'drone';
    obsW = 40;
    obsH = 30;
    obsY = 220 + Math.random() * 40;
  } else {
    type = 'laser';
    obsW = 20;
    obsH = 90;
    obsY = 320 - obsH;
  }

  obstacles.push({
    x: canvas.width + 100,
    y: obsY,
    w: obsW,
    h: obsH,
    type: type,
    active: true
  });
}

function handleInput(action) {
  initAudio();
  if (!gameStarted || gameOver) return;

  if (action === 'jump' && player.isGrounded && !player.isSliding) {
    player.vy = player.jumpForce;
    player.isGrounded = false;
    playSound('jump');
    createParticles(player.x + 20, player.y + player.h, '#38bdf8', 8);
  } else if (action === 'slide' && player.isGrounded && !player.isSliding) {
    player.isSliding = true;
    player.slideTimer = 35;
    playSound('slash');
  } else if (action === 'attack' && !player.isAttacking) {
    player.isAttacking = true;
    player.attackTimer = 15;
    playSound('slash');
    createParticles(player.x + player.w, player.y + 25, '#f43f5e', 10);
  }
}

window.addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    handleInput('jump');
  } else if (e.code === 'ArrowDown') {
    e.preventDefault();
    handleInput('slide');
  } else if (e.code === 'KeyX' || e.code === 'KeyZ') {
    e.preventDefault();
    handleInput('attack');
  }
});

btnJump.addEventListener('click', () => handleInput('jump'));
btnSlide.addEventListener('click', () => handleInput('slide'));
btnAttack.addEventListener('click', () => handleInput('attack'));

startBtn.addEventListener('click', () => {
  initAudio();
  if (!gameStarted || gameOver) {
    gameStarted = true;
    resetGame();
    overlay.style.display = 'none';
  }
});

function createParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 0.5) * 6,
      life: 20 + Math.random() * 15,
      color: color
    });
  }
}

function update() {
  if (!gameStarted || gameOver) return;

  score += 0.1;
  scoreDisplay.textContent = `SCORE: ${Math.floor(score)}`;
 gameSpeed = Math.min(9.5, baseSpeed + score * 0.0035);

  // Player physics
  if (!player.isGrounded) {
    player.vy += player.gravity;
    player.y += player.vy;

    // Check landing on buildings
    let landed = false;
    for (let b of buildings) {
      if (
        player.x + player.w > b.x &&
        player.x < b.x + b.w &&
        player.y + player.h >= 320 &&
        player.y + player.h - player.vy <= 320 &&
        player.vy >= 0
      ) {
        player.y = 320 - player.h;
        player.vy = 0;
        player.isGrounded = true;
        landed = true;
        break;
      }
    }

    if (!landed && player.y > canvas.height) {
      triggerGameOver();
    }
  } else {
    // Check if walked off building
    let onAnyBuilding = false;
    for (let b of buildings) {
      if (player.x + player.w > b.x && player.x < b.x + b.w) {
        onAnyBuilding = true;
        break;
      }
    }
    if (!onAnyBuilding) {
      player.isGrounded = false;
    }
  }

  // Slide timer
  if (player.isSliding) {
    player.h = 25;
    player.y = 320 - player.h;
    player.slideTimer--;
    if (player.slideTimer <= 0) {
      player.isSliding = false;
      player.h = 50;
      player.y = 320 - player.h;
    }
  }

  // Attack timer
  if (player.isAttacking) {
    player.attackTimer--;
    if (player.attackTimer <= 0) {
      player.isAttacking = false;
    }
  }

  // Buildings update
  for (let i = buildings.length - 1; i >= 0; i--) {
    buildings[i].x -= gameSpeed;
    if (buildings[i].x + buildings[i].w < 0) {
      buildings.splice(i, 1);
    }
  }

 let lastB = buildings[buildings.length - 1];
  if (lastB.x + lastB.w < canvas.width + 150) {
    const difficulty = Math.min(1, score / 400);
    let gap = (25 + difficulty * 25) + Math.random() * (30 + difficulty * 30);
    let w = (320 - difficulty * 60) + Math.random() * 150;
    buildings.push({
      x: lastB.x + lastB.w + gap,
      w: w,
      h: 180 + Math.random() * 120,
      color: '#1e293b'
    });
  }

  // Obstacles update
   obstacleTimer++;
  if (obstacleTimer > 135 - Math.min(65, Math.floor(score / 12))) {
    spawnObstacle();
    obstacleTimer = 0;
  }

  for (let i = obstacles.length - 1; i >= 0; i--) {
    let obs = obstacles[i];
    obs.x -= gameSpeed;

    // Check attack collision (katana slice destroys drones/barriers)
    if (
      player.isAttacking &&
      obs.active &&
      player.x + player.w + 30 > obs.x &&
      player.x < obs.x + obs.w &&
      player.y < obs.y + obs.h &&
      player.y + player.h > obs.y
    ) {
      obs.active = false;
      playSound('score');
      createParticles(obs.x + obs.w / 2, obs.y + obs.h / 2, '#22c55e', 12);
      score += 25;
    }

    // Check player collision
    if (
      obs.active &&
      player.x + player.w - 8 > obs.x &&
      player.x + 8 < obs.x + obs.w &&
      player.y + player.h - 5 > obs.y &&
      player.y + 5 < obs.y + obs.h
    ) {
      triggerGameOver();
    }

    if (obs.x + obs.w < 0) {
      obstacles.splice(i, 1);
    }
  }

  // Particles update
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function triggerGameOver() {
  gameOver = true;
  playSound('gameover');
  createParticles(player.x + 20, player.y + 25, '#f43f5e', 20);

  if (score > bestScore) {
    bestScore = Math.floor(score);
    localStorage.setItem('cyber_ninja_best', bestScore);
    bestDisplay.textContent = `BEST: ${bestScore}`;
  }

  overlayTitle.textContent = 'MISSION FAILED';
  overlaySubtitle.textContent = `Final Score: ${Math.floor(score)}`;
  startBtn.textContent = 'PLAY AGAIN';
  overlay.style.display = 'flex';
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Background cyberpunk gradient & grid
  let bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bgGrad.addColorStop(0, '#090d16');
  bgGrad.addColorStop(1, '#172033');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Distant neon grid lines
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  // Draw Buildings
  for (let b of buildings) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(b.x, 320, b.w, canvas.height - 320);
    
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(b.x + 4, 324, b.w - 8, canvas.height - 328);

    // Neon roof edge
    ctx.fillStyle = '#38bdf8';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 8;
    ctx.fillRect(b.x, 320, b.w, 4);
    ctx.shadowBlur = 0;

    // Building windows
    ctx.fillStyle = '#334155';
    for (let wx = b.x + 15; wx < b.x + b.w - 20; wx += 25) {
      for (let wy = 340; wy < canvas.height - 30; wy += 35) {
        if ((wx + wy) % 3 === 0) {
          ctx.fillStyle = '#38bdf844';
          ctx.fillRect(wx, wy, 12, 20);
        }
      }
    }
  }

  // Draw Obstacles
  for (let obs of obstacles) {
    if (!obs.active) continue;
    if (obs.type === 'barrier') {
      ctx.fillStyle = '#f43f5e';
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 10;
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.shadowBlur = 0;
    } else if (obs.type === 'drone') {
      ctx.fillStyle = '#a855f7';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.ellipse(obs.x + obs.w / 2, obs.y + obs.h / 2, obs.w / 2, obs.h / 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (obs.type === 'laser') {
      ctx.fillStyle = '#22c55e';
      ctx.shadowColor = '#22c55e';
      ctx.shadowBlur = 12;
      ctx.fillRect(obs.x + 6, obs.y, 8, obs.h);
      ctx.shadowBlur = 0;
    }
  }

  // Draw Player
  ctx.fillStyle = '#22c55e';
  ctx.shadowColor = '#22c55e';
  ctx.shadowBlur = player.isAttacking ? 15 : 8;
  ctx.fillRect(player.x, player.y, player.w, player.h);
  ctx.shadowBlur = 0;

  // Visor glow
  ctx.fillStyle = '#38bdf8';
  if (!player.isSliding) {
    ctx.fillRect(player.x + 22, player.y + 10, 12, 6);
  } else {
    ctx.fillRect(player.x + 20, player.y + 6, 12, 5);
  }

  // Katana Slash effect
  if (player.isAttacking) {
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(player.x + player.w / 2, player.y + player.h / 2, 35, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Particles
  for (let p of particles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 4, 4);
  }
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

resetGame();
requestAnimationFrame(gameLoop);
