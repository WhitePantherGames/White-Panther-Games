const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const p1ScoreEl = document.getElementById('p1-score');
const p2ScoreEl = document.getElementById('p2-score');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');

let audioCtx = null;
let isMuted = false;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playSound(type) {
  if (isMuted || !audioCtx) return;
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  const now = audioCtx.currentTime;

  if (type === 'hit') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.08);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
    osc.start(now);
    osc.stop(now + 0.08);
  } else if (type === 'wall') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.05);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.05);
    osc.start(now);
    osc.stop(now + 0.05);
  } else if (type === 'score') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.setValueAtTime(440, now + 0.1);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === 'gameOver') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.linearRampToValueAtTime(100, now + 0.5);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.5);
    osc.start(now);
    osc.stop(now + 0.5);
  }
}

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

const W = canvas.width;
const H = canvas.height;

const state = {
  running: false,
  p1Score: 0,
  p2Score: 0,
  winningScore: 7
};

const puck = {
  x: W / 2,
  y: H / 2,
  vx: 0,
  vy: 0,
  radius: 16,
  speed: 0,
  maxSpeed: 14,
  friction: 0.99
};

const p1 = {
  x: 150,
  y: H / 2,
  vx: 0,
  vy: 0,
  radius: 30,
  targetX: 150,
  targetY: H / 2,
  color: '#38bdf8'
};

const p2 = {
  x: W - 150,
  y: H / 2,
  vx: 0,
  vy: 0,
  radius: 30,
  targetX: W - 150,
  targetY: H / 2,
  color: '#f43f5e'
};

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) {
    e.preventDefault();
  }
});
window.addEventListener('keyup', e => {
  keys[e.code] = false;
});

const activeTouches = {};

canvas.addEventListener('touchstart', handleTouch, {passive: false});
canvas.addEventListener('touchmove', handleTouch, {passive: false});
canvas.addEventListener('touchend', handleTouchEnd, {passive: false});

function handleTouch(e) {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  for (let i = 0; i < e.targetTouches.length; i++) {
    const t = e.targetTouches[i];
    const tx = (t.clientX - rect.left) * scaleX;
    const ty = (t.clientY - rect.top) * scaleY;
    activeTouches[t.identifier] = {x: tx, y: ty};
  }
}

function handleTouchEnd(e) {
  e.preventDefault();
  const currentIds = {};
  for (let i = 0; i < e.targetTouches.length; i++) {
    currentIds[e.targetTouches[i].identifier] = true;
  }
  for (const id in activeTouches) {
    if (!currentIds[id]) {
      delete activeTouches[id];
    }
  }
}

function resetPuck(scoringPlayer) {
  puck.x = W / 2;
  puck.y = H / 2;
  puck.vx = scoringPlayer === 1 ? -4 : 4;
  puck.vy = (Math.random() - 0.5) * 4;
}

function startGame() {
  initAudio();
  state.p1Score = 0;
  state.p2Score = 0;
  p1ScoreEl.textContent = '0';
  p2ScoreEl.textContent = '0';
  state.running = true;
  overlay.style.display = 'none';
  resetPuck(Math.random() < 0.5 ? 1 : 2);
}

startBtn.addEventListener('click', startGame);

function update() {
  if (!state.running) return;

  // Keyboard controls for P1 (WASD)
  const moveSpeed = 7;
  if (keys['KeyW']) p1.y -= moveSpeed;
  if (keys['KeyS']) p1.y += moveSpeed;
  if (keys['KeyA']) p1.x -= moveSpeed;
  if (keys['KeyD']) p1.x += moveSpeed;

  // Keyboard controls for P2 (Arrows)
  if (keys['ArrowUp']) p2.y -= moveSpeed;
  if (keys['ArrowDown']) p2.y += moveSpeed;
  if (keys['ArrowLeft']) p2.x -= moveSpeed;
  if (keys['ArrowRight']) p2.x += moveSpeed;

  // Touch controls mapping
  for (const id in activeTouches) {
    const t = activeTouches[id];
    if (t.x < W / 2) {
      p1.x += (t.x - p1.x) * 0.2;
      p1.y += (t.y - p1.y) * 0.2;
    } else {
      p2.x += (t.x - p2.x) * 0.2;
      p2.y += (t.y - p2.y) * 0.2;
    }
  }

  // Bounds for P1 (Left half)
  const p1MinX = p1.radius;
  const p1MaxX = W / 2 - p1.radius;
  p1.x = Math.max(p1MinX, Math.min(p1MaxX, p1.x));
  p1.y = Math.max(p1.radius, Math.min(H - p1.radius, p1.y));

  // Bounds for P2 (Right half)
  const p2MinX = W / 2 + p2.radius;
  const p2MaxX = W - p2.radius;
  p2.x = Math.max(p2MinX, Math.min(p2MaxX, p2.x));
  p2.y = Math.max(p2.radius, Math.min(H - p2.radius, p2.y));

  // Puck physics
  puck.vx *= puck.friction;
  puck.vy *= puck.friction;
  puck.x += puck.vx;
  puck.y += puck.vy;

  // Wall collisions
  const goalTop = H / 2 - 70;
  const goalBottom = H / 2 + 70;

  // Top & Bottom walls
  if (puck.y - puck.radius <= 0) {
    puck.y = puck.radius;
    puck.vy *= -1;
    playSound('wall');
  }
  if (puck.y + puck.radius >= H) {
    puck.y = H - puck.radius;
    puck.vy *= -1;
    playSound('wall');
  }

  // Left & Right walls / Goals
  if (puck.x - puck.radius <= 0) {
    if (puck.y >= goalTop && puck.y <= goalBottom) {
      // P2 scores
      state.p2Score++;
      p2ScoreEl.textContent = state.p2Score;
      playSound('score');
      checkGameOver();
      if (state.running) resetPuck(1);
    } else {
      puck.x = puck.radius;
      puck.vx *= -1;
      playSound('wall');
    }
  }

  if (puck.x + puck.radius >= W) {
    if (puck.y >= goalTop && puck.y <= goalBottom) {
      // P1 scores
      state.p1Score++;
      p1ScoreEl.textContent = state.p1Score;
      playSound('score');
      checkGameOver();
      if (state.running) resetPuck(2);
    } else {
      puck.x = W - puck.radius;
      puck.vx *= -1;
      playSound('wall');
    }
  }

  // Paddle to puck collisions
  handlePaddleCollision(p1);
  handlePaddleCollision(p2);
}

function handlePaddleCollision(player) {
  const dx = puck.x - player.x;
  const dy = puck.y - player.y;
  const dist = Math.hypot(dx, dy);
  const minDist = puck.radius + player.radius;

  if (dist < minDist) {
    const angle = Math.atan2(dy, dx);
    const overlap = minDist - dist;
    
    // Separate
    puck.x += Math.cos(angle) * overlap;
    puck.y += Math.sin(angle) * overlap;

    // Transfer momentum
    const normalX = Math.cos(angle);
    const normalY = Math.sin(angle);
    
    const pSpeed = Math.hypot(player.vx, player.vy);
    const impulse = Math.max(6, pSpeed * 0.8 + 5);

    puck.vx = normalX * impulse;
    puck.vy = normalY * impulse;

    playSound('hit');
  }
}

function checkGameOver() {
  if (state.p1Score >= state.winningScore || state.p2Score >= state.winningScore) {
    state.running = false;
    playSound('gameOver');
    overlayTitle.textContent = state.p1Score > state.p2Score ? "PLAYER 1 WINS!" : "PLAYER 2 WINS!";
    overlayDesc.textContent = `Final Score: ${state.p1Score} - ${state.p2Score}`;
    startBtn.textContent = "PLAY AGAIN";
    overlay.style.display = 'flex';
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  // Rink Background
  ctx.fillStyle = '#0b0f19';
  ctx.fillRect(0, 0, W, H);

  // Center Line & Circle
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(W / 2, 0);
  ctx.lineTo(W / 2, H);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 70, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 8, 0, Math.PI * 2);
  ctx.fill();

  // Goals
  const goalTop = H / 2 - 70;
  const goalHeight = 140;
  
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, goalTop);
  ctx.lineTo(0, goalTop + goalHeight);
  ctx.stroke();

  ctx.strokeStyle = '#f43f5e';
  ctx.beginPath();
  ctx.moveTo(W, goalTop);
  ctx.lineTo(W, goalTop + goalHeight);
  ctx.stroke();

  // Puck
  ctx.shadowBlur = 15;
  ctx.shadowColor = '#22c55e';
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(puck.x, puck.y, puck.radius, 0, Math.PI * 2);
  ctx.fill();

  // P1 Mallet
  ctx.shadowBlur = 15;
  ctx.shadowColor = p1.color;
  ctx.fillStyle = p1.color;
  ctx.beginPath();
  ctx.arc(p1.x, p1.y, p1.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(p1.x, p1.y, p1.radius * 0.5, 0, Math.PI * 2);
  ctx.fill();

  // P2 Mallet
  ctx.shadowBlur = 15;
  ctx.shadowColor = p2.color;
  ctx.fillStyle = p2.color;
  ctx.beginPath();
  ctx.arc(p2.x, p2.y, p2.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(p2.x, p2.y, p2.radius * 0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

loop();