class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, type, duration, vol = 0.1) {
    if (this.muted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch(e) {}
  }

  shoot() {
    if (this.muted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(600, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.2);
    } catch(e){}
  }

  hit() {
    this.playTone(200, 'square', 0.15, 0.2);
    setTimeout(() => this.playTone(100, 'square', 0.2, 0.2), 50);
  }

  score() {
    this.playTone(440, 'sine', 0.1, 0.1);
    setTimeout(() => this.playTone(880, 'sine', 0.2, 0.1), 100);
  }

  gameOver() {
    if (this.muted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(40, this.ctx.currentTime + 0.6);
      gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.6);
    } catch(e){}
  }
}

const sounds = new SoundManager();

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score-val');
const bestEl = document.getElementById('best-val');
const ammoEl = document.getElementById('ammo-val');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const btnFire = document.getElementById('btn-fire');

let score = 0;
let bestScore = localStorage.getItem('cyber_battleship_best') || 0;
bestEl.textContent = bestScore;

let ammo = 10;
let gameState = 'IDLE'; // IDLE, PLAYING, GAMEOVER
let radarAngle = 0;

const centerX = canvas.width / 2;
const centerY = canvas.height / 2;
const radarRadius = 240;

let targets = [];
let projectiles = [];
let particles = [];
let explosions = [];

let reticleX = centerX;
let reticleY = centerY - 100;

function spawnTarget() {
  const angle = Math.random() * Math.PI * 2;
  const dist = 80 + Math.random() * (radarRadius - 60);
  const types = ['cruiser', 'destroyer', 'carrier', 'submarine'];
  const type = types[Math.floor(Math.random() * types.length)];
  
  let radius = 15;
  let speed = 0.002;
  let health = 1;

  if (type === 'destroyer') { radius = 12; speed = 0.004; health = 1; }
  else if (type === 'cruiser') { radius = 18; speed = 0.0015; health = 2; }
  else if (type === 'carrier') { radius = 24; speed = 0.001; health = 3; }
  else if (type === 'submarine') { radius = 10; speed = 0.003; health = 1; }

  targets.push({
    angle: angle,
    dist: dist,
    type: type,
    radius: radius,
    speed: speed,
    health: health,
    maxHealth: health,
    lastPing: 0
  });
}

function startGame() {
  sounds.init();
  score = 0;
  ammo = 10;
  scoreEl.textContent = score;
  ammoEl.textContent = ammo;
  targets = [];
  projectiles = [];
  particles = [];
  explosions = [];
  gameState = 'PLAYING';
  overlay.style.display = 'none';

  // Spawn initial targets
  for (let i = 0; i < 4; i++) {
    spawnTarget();
  }
}

function gameOver() {
  gameState = 'GAMEOVER';
  sounds.gameOver();
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem('cyber_battleship_best', bestScore);
    bestEl.textContent = bestScore;
  }
  overlayTitle.textContent = "RADAR COMPROMISED";
  overlayDesc.innerHTML = `Final Score: ${score}<br>Too many enemy cyber ships breached perimeter!`;
  startBtn.textContent = "RE-ENGAGE RADAR";
  overlay.style.display = 'flex';
}

function fireTorpedo() {
  if (gameState !== 'PLAYING') return;
  if (ammo <= 0) {
    sounds.playTone(150, 'sawtooth', 0.1);
    return;
  }

  ammo--;
  ammoEl.textContent = ammo;
  sounds.shoot();

  projectiles.push({
    x: centerX,
    y: centerY,
    targetX: reticleX,
    targetY: reticleY,
    progress: 0,
    speed: 0.03
  });

  // Check ammo refill mechanic via score
}

// Input Handling
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  reticleX = (e.clientX - rect.left) * scaleX;
  reticleY = (e.clientY - rect.top) * scaleY;
});

canvas.addEventListener('click', () => {
  fireTorpedo();
});

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  if (e.touches.length > 0) {
    reticleX = (e.touches[0].clientX - rect.left) * scaleX;
    reticleY = (e.touches[0].clientY - rect.top) * scaleY;
  }
}, {passive: false});

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  if (e.touches.length > 0) {
    reticleX = (e.touches[0].clientX - rect.left) * scaleX;
    reticleY = (e.touches[0].clientY - rect.top) * scaleY;
  }
  fireTorpedo();
}, {passive: false});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    fireTorpedo();
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    reticleX = Math.max(0, reticleX - 15);
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    reticleX = Math.min(canvas.width, reticleX + 15);
  } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
    reticleY = Math.max(0, reticleY - 15);
  } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    reticleY = Math.min(canvas.height, reticleY + 15);
  }
});

startBtn.addEventListener('click', startGame);
btnFire.addEventListener('click', fireTorpedo);

muteBtn.addEventListener('click', () => {
  sounds.muted = !sounds.muted;
  muteBtn.textContent = sounds.muted ? '🔇' : '🔊';
});

// Update & Render Loop
function update() {
  if (gameState !== 'PLAYING') return;

  // Radar Sweep
  radarAngle += 0.03;
  if (radarAngle > Math.PI * 2) radarAngle = 0;

  // Update Targets
  for (let i = targets.length - 1; i >= 0; i--) {
    let t = targets[i];
    t.angle += t.speed;
    t.dist -= 0.15; // Slowly moving toward center

    // Check if sweep hits target for visual ping
    let angleDiff = Math.abs((radarAngle - t.angle) % (Math.PI * 2));
    if (angleDiff < 0.1) {
      t.lastPing = 1.0;
    }
    if (t.lastPing > 0) {
      t.lastPing -= 0.02;
    }

    // Check breach center
    if (t.dist < 20) {
      gameOver();
      return;
    }
  }

  // Update Projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    let p = projectiles[i];
    p.progress += p.speed;
    if (p.progress >= 1) {
      // Check hit against targets
      let hitAny = false;
      for (let j = targets.length - 1; j >= 0; j--) {
        let t = targets[j];
        let tx = centerX + Math.cos(t.angle) * t.dist;
        let ty = centerY + Math.sin(t.angle) * t.dist;
        let distToTarget = Math.hypot(p.targetX - tx, p.targetY - ty);
        
        if (distToTarget < t.radius + 10) {
          hitAny = true;
          t.health--;
          sounds.hit();
          
          // Add explosion particles
          for (let k = 0; k < 8; k++) {
            particles.push({
              x: tx,
              y: ty,
              vx: (Math.random() - 0.5) * 4,
              vy: (Math.random() - 0.5) * 4,
              life: 1.0,
              color: '#38bdf8'
            });
          }

          if (t.health <= 0) {
            sounds.score();
            score += t.maxHealth * 100;
            ammo = Math.min(15, ammo + 2); // reward ammo
            scoreEl.textContent = score;
            ammoEl.textContent = ammo;
            targets.splice(j, 1);
            spawnTarget();
            if (Math.random() > 0.5) spawnTarget(); // occasionally spawn extra
          }
          break;
        }
      }

      if (!hitAny) {
        sounds.playTone(100, 'sine', 0.05, 0.05);
      }

      projectiles.splice(i, 1);
    }
  }

  // Update Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    let pt = particles[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.life -= 0.03;
    if (pt.life <= 0) particles.splice(i, 1);
  }
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw Cyber Grid Background
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }

  // Draw Radar Scope
  ctx.save();
  ctx.translate(centerX, centerY);

  // Concentric circles
  ctx.strokeStyle = 'rgba(0, 255, 102, 0.2)';
  ctx.lineWidth = 1.5;
  [60, 120, 180, 240].forEach(r => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Crosshairs
  ctx.beginPath();
  ctx.moveTo(-radarRadius, 0); ctx.lineTo(radarRadius, 0);
  ctx.moveTo(0, -radarRadius); ctx.lineTo(0, radarRadius);
  ctx.stroke();

  // Radar Sweep Line & Gradient Cone
  ctx.strokeStyle = '#00ff66';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(radarAngle) * radarRadius, Math.sin(radarAngle) * radarRadius);
  ctx.stroke();

  ctx.restore();

  // Draw Targets
  targets.forEach(t => {
    let tx = centerX + Math.cos(t.angle) * t.dist;
    let ty = centerY + Math.sin(t.angle) * t.dist;

    ctx.save();
    ctx.translate(tx, ty);
    
    // Glow based on ping
    let alpha = 0.3 + (t.lastPing > 0 ? t.lastPing * 0.7 : 0.1);
    ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
    ctx.fillStyle = `rgba(239, 68, 68, ${alpha * 0.4})`;
    ctx.lineWidth = 2;

    if (t.type === 'cruiser') {
      ctx.fillRect(-t.radius, -t.radius/2, t.radius*2, t.radius);
      ctx.strokeRect(-t.radius, -t.radius/2, t.radius*2, t.radius);
    } else if (t.type === 'destroyer') {
      ctx.beginPath();
      ctx.moveTo(t.radius, 0);
      ctx.lineTo(-t.radius, -t.radius/1.5);
      ctx.lineTo(-t.radius, t.radius/1.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (t.type === 'carrier') {
      ctx.beginPath();
      ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      // Submarine
      ctx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, t.radius, t.radius/2, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  });

  // Draw Projectiles (Torpedoes in flight)
  projectiles.forEach(p => {
    let currX = centerX + (p.targetX - centerX) * p.progress;
    let currY = centerY + (p.targetY - centerY) * p.progress;

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(currX, currY);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(currX, currY, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  // Draw Particles
  particles.forEach(pt => {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = pt.life;
    ctx.fillRect(pt.x, pt.y, 3, 3);
    ctx.globalAlpha = 1.0;
  });

  // Draw Reticle Aiming Cursor
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(reticleX, reticleY, 14, 0, Math.PI * 2);
  ctx.moveTo(reticleX - 20, reticleY); ctx.lineTo(reticleX - 6, reticleY);
  ctx.moveTo(reticleX + 6, reticleY); ctx.lineTo(reticleX + 20, reticleY);
  ctx.moveTo(reticleX, reticleY - 20); ctx.lineTo(reticleX, reticleY - 6);
  ctx.moveTo(reticleX, reticleY + 6); ctx.lineTo(reticleX, reticleY + 20);
  ctx.stroke();
}

function loop() {
  update();
  render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
