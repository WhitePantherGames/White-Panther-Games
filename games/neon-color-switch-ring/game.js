const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreVal = document.getElementById('score-val');
const bestVal = document.getElementById('best-val');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');
const leftBtn = document.getElementById('left-btn');
const rightBtn = document.getElementById('right-btn');

let audioCtx = null;
let isMuted = false;
let score = 0;
let bestScore = localStorage.getItem('neon_ring_best') || 0;
bestVal.textContent = bestScore;

let gameState = 'START'; // START, PLAYING, GAMEOVER
let ringAngle = 0;
let ringSpeed = 0.04;
let rotatingDir = 0; // -1 left, 1 right, 0 stop

const COLORS = ['#ef4444', '#38bdf8', '#22c55e', '#eab308'];
const SEGMENTS = 4;
let orbs = [];
let particles = [];
let spawnTimer = 0;
let spawnInterval = 90;
let gameSpeed = 1.5;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playTone(freq, type, duration, vol = 0.1) {
  if (isMuted || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

function soundScore() {
  playTone(587.33, 'sine', 0.15, 0.15);
  setTimeout(() => playTone(880, 'sine', 0.2, 0.15), 80);
}

function soundHit() {
  playTone(150, 'sawtooth', 0.3, 0.2);
}

function soundGameOver() {
  playTone(120, 'sawtooth', 0.4, 0.2);
  setTimeout(() => playTone(80, 'sawtooth', 0.6, 0.3), 200);
}

class Orb {
  constructor() {
    this.colorIdx = Math.floor(Math.random() * COLORS.length);
    this.color = COLORS[this.colorIdx];
    this.radius = 240;
    this.targetRadius = 60;
    this.size = 12;
    this.angle = Math.random() * Math.PI * 2;
    this.speed = gameSpeed;
  }
  update() {
    this.radius -= this.speed;
  }
  draw() {
    ctx.save();
    ctx.shadowBlur = 15;
    ctx.shadowColor = this.color;
    ctx.fillStyle = this.color;
    const x = canvas.width / 2 + Math.cos(this.angle) * this.radius;
    const y = canvas.height / 2 + Math.sin(this.angle) * this.radius;
    ctx.beginPath();
    ctx.arc(x, y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4 + 1;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.alpha = 1;
    this.decay = Math.random() * 0.03 + 0.02;
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= this.decay;
  }
  draw() {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function startGame() {
  initAudio();
  score = 0;
  scoreVal.textContent = score;
  orbs = [];
  particles = [];
  spawnTimer = 0;
  spawnInterval = 90;
  gameSpeed = 1.5;
  ringAngle = 0;
  gameState = 'PLAYING';
  overlay.style.display = 'none';
}

function gameOver() {
  gameState = 'GAMEOVER';
  soundGameOver();
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem('neon_ring_best', bestScore);
    bestVal.textContent = bestScore;
  }
  overlayTitle.textContent = 'Game Over';
  overlayDesc.textContent = `You scored ${score} points!`;
  startBtn.textContent = 'Play Again';
  overlay.style.display = 'flex';
}

function update() {
  if (gameState !== 'PLAYING') return;

  if (rotatingDir !== 0) {
    ringAngle += rotatingDir * ringSpeed;
  }

  spawnTimer++;
  if (spawnTimer >= spawnInterval) {
    spawnTimer = 0;
    orbs.push(new Orb());
    if (spawnInterval > 35) spawnInterval -= 1;
    if (gameSpeed < 3.5) gameSpeed += 0.02;
  }

  for (let i = orbs.length - 1; i >= 0; i--) {
    let orb = orbs[i];
    orb.speed = gameSpeed;
    orb.update();

    if (orb.radius <= orb.targetRadius) {
      let normalizedOrbAngle = (orb.angle % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      let normalizedRingAngle = (ringAngle % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      let relativeAngle = (normalizedOrbAngle - normalizedRingAngle + Math.PI * 2) % (Math.PI * 2);
      
      let segmentAngle = (Math.PI * 2) / SEGMENTS;
      let hitSegment = Math.floor(relativeAngle / segmentAngle) % SEGMENTS;

      if (hitSegment === orb.colorIdx) {
        soundScore();
        score++;
        scoreVal.textContent = score;
        const cx = canvas.width / 2 + Math.cos(orb.angle) * orb.targetRadius;
        const cy = canvas.height / 2 + Math.sin(orb.angle) * orb.targetRadius;
        for (let p = 0; p < 12; p++) {
          particles.push(new Particle(cx, cy, orb.color));
        }
        orbs.splice(i, 1);
      } else {
        soundHit();
        gameOver();
        break;
      }
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    if (particles[i].alpha <= 0) {
      particles.splice(i, 1);
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const ringRadius = 60;

  // Draw Ring Segments
  const segAngle = (Math.PI * 2) / SEGMENTS;
  for (let i = 0; i < SEGMENTS; i++) {
    ctx.save();
    ctx.beginPath();
    ctx.lineWidth = 12;
    ctx.strokeStyle = COLORS[i];
    ctx.shadowBlur = 12;
    ctx.shadowColor = COLORS[i];
    ctx.arc(cx, cy, ringRadius, ringAngle + i * segAngle, ringAngle + (i + 1) * segAngle);
    ctx.stroke();
    ctx.restore();
  }

  // Center glow indicator
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#334155';
  ctx.fill();
  ctx.restore();

  // Draw Orbs
  for (let orb of orbs) {
    orb.draw();
  }

  // Draw Particles
  for (let p of particles) {
    p.draw();
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

// Input Handlers
window.addEventListener('keydown', (e) => {
  initAudio();
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    rotatingDir = -1;
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    rotatingDir = 1;
  }
});

window.addEventListener('keyup', (e) => {
  if (
    (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') && rotatingDir === -1
  ) {
    rotatingDir = 0;
  } else if (
    (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') && rotatingDir === 1
  ) {
    rotatingDir = 0;
  }
});

const setTouchDir = (dir) => {
  initAudio();
  rotatingDir = dir;
};

leftBtn.addEventListener('mousedown', () => setTouchDir(-1));
leftBtn.addEventListener('mouseup', () => setTouchDir(0));
leftBtn.addEventListener('touchstart', (e) => { e.preventDefault(); setTouchDir(-1); });
leftBtn.addEventListener('touchend', (e) => { e.preventDefault(); setTouchDir(0); });

rightBtn.addEventListener('mousedown', () => setTouchDir(1));
rightBtn.addEventListener('mouseup', () => setTouchDir(0));
rightBtn.addEventListener('touchstart', (e) => { e.preventDefault(); setTouchDir(1); });
rightBtn.addEventListener('touchend', (e) => { e.preventDefault(); setTouchDir(0); });

startBtn.addEventListener('click', startGame);

muteBtn.addEventListener('click', () => {
  initAudio();
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

requestAnimationFrame(loop);