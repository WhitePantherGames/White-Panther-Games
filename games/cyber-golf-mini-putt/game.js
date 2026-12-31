const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const holeValElem = document.getElementById('hole-val');
const strokesValElem = document.getElementById('strokes-val');
const parValElem = document.getElementById('par-val');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');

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
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'hit') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'bounce') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'score') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.1);
      osc.frequency.setValueAtTime(659.25, now + 0.2);
      osc.frequency.setValueAtTime(880, now + 0.3);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === 'teleport') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.linearRampToValueAtTime(800, now + 0.2);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'gameover') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.linearRampToValueAtTime(100, now + 0.6);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    }
  } catch (e) {
    // Ignore audio errors
  }
}

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
  initAudio();
});

const levels = [
  {
    par: 2,
    start: { x: 100, y: 250 },
    hole: { x: 700, y: 250, r: 18 },
    walls: [
      { x: 250, y: 150, w: 300, h: 20 },
      { x: 250, y: 330, w: 300, h: 20 }
    ],
    bumpers: [],
    portals: []
  },
  {
    par: 3,
    start: { x: 100, y: 400 },
    hole: { x: 700, y: 100, r: 18 },
    walls: [
      { x: 200, y: 230, w: 400, h: 20 }
    ],
    bumpers: [
      { x: 400, y: 330, r: 25 }
    ],
    portals: []
  },
  {
    par: 3,
    start: { x: 100, y: 250 },
    hole: { x: 700, y: 400, r: 18 },
    walls: [
      { x: 350, y: 100, w: 20, h: 200 },
      { x: 350, y: 380, w: 20, h: 100 }
    ],
    bumpers: [
      { x: 550, y: 250, r: 20 }
    ],
    portals: [
      { x: 220, y: 250, r: 18, targetX: 600, targetY: 250 }
    ]
  },
  {
    par: 3,
    start: { x: 100, y: 100 },
    hole: { x: 700, y: 400, r: 18 },
    walls: [
      { x: 200, y: 180, w: 20, h: 220 },
      { x: 580, y: 100, w: 20, h: 220 }
    ],
    bumpers: [
      { x: 400, y: 250, r: 30 }
    ],
    portals: []
  },
  {
    par: 4,
    start: { x: 100, y: 420 },
    hole: { x: 700, y: 80, r: 18 },
    walls: [
      { x: 250, y: 320, w: 300, h: 20 },
      { x: 250, y: 160, w: 300, h: 20 }
    ],
    bumpers: [
      { x: 400, y: 240, r: 20 },
      { x: 200, y: 240, r: 15 },
      { x: 600, y: 240, r: 15 }
    ],
    portals: [
      { x: 150, y: 240, r: 15, targetX: 650, targetY: 240 }
    ]
  }
];

let currentLevelIndex = 0;
let totalStrokes = 0;
let levelStrokes = 0;
let gameState = 'START'; // START, AIMING, MOVING, GAMEOVER, WIN

const ball = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  r: 10,
  friction: 0.985,
  minSpeed: 0.05
};

let aimStart = { x: 0, y: 0 };
let aimCurrent = { x: 0, y: 0 };
let isDragging = false;

function loadLevel(index) {
  if (index >= levels.length) {
    gameState = 'WIN';
    overlayTitle.textContent = 'VICTORY!';
    overlayDesc.innerHTML = `You completed all cyber courses!<br>Total Strokes: <strong>${totalStrokes}</strong>`;
    startBtn.textContent = 'PLAY AGAIN';
    overlay.classList.remove('hidden');
    playSound('score');
    return;
  }

  const lvl = levels[index];
  ball.x = lvl.start.x;
  ball.y = lvl.start.y;
  ball.vx = 0;
  ball.vy = 0;
  levelStrokes = 0;

  holeValElem.textContent = `${index + 1}/${levels.length}`;
  strokesValElem.textContent = totalStrokes;
  parValElem.textContent = lvl.par;

  gameState = 'AIMING';
}

startBtn.addEventListener('click', () => {
  initAudio();
  if (gameState === 'WIN' || gameState === 'GAMEOVER') {
    currentLevelIndex = 0;
    totalStrokes = 0;
  }
  overlay.classList.add('hidden');
  loadLevel(currentLevelIndex);
});

// Mouse & Touch Controls
function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    x: (clientX - rect.left) * (canvas.width / rect.width),
    y: (clientY - rect.top) * (canvas.height / rect.height)
  };
}

canvas.addEventListener('mousedown', handlePointerDown);
canvas.addEventListener('mousemove', handlePointerMove);
canvas.addEventListener('mouseup', handlePointerUp);

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  handlePointerDown(e);
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  handlePointerMove(e);
}, { passive: false });
canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  handlePointerUp(e);
}, { passive: false });

function handlePointerDown(e) {
  if (gameState !== 'AIMING') return;
  initAudio();
  const coords = getCanvasCoords(e);
  const dist = Math.hypot(coords.x - ball.x, coords.y - ball.y);
  if (dist < 40) {
    isDragging = true;
    aimStart = { x: ball.x, y: ball.y };
    aimCurrent = coords;
  }
}

function handlePointerMove(e) {
  if (!isDragging || gameState !== 'AIMING') return;
  const coords = getCanvasCoords(e);
  aimCurrent = coords;
}

function handlePointerUp(e) {
  if (!isDragging || gameState !== 'AIMING') return;
  isDragging = false;

  const dx = aimCurrent.x - ball.x;
  const dy = aimCurrent.y - ball.y;
  const pullDist = Math.hypot(dx, dy);

  if (pullDist > 5) {
    const power = Math.min(pullDist * 0.18, 15);
    const angle = Math.atan2(dy, dx);
    ball.vx = -Math.cos(angle) * power;
    ball.vy = -Math.sin(angle) * power;
    
    levelStrokes++;
    totalStrokes++;
    strokesValElem.textContent = totalStrokes;
    gameState = 'MOVING';
    playSound('hit');
  }
}

function update() {
  if (gameState === 'MOVING') {
    ball.x += ball.vx;
    ball.y += ball.vy;
    ball.vx *= ball.friction;
    ball.vy *= ball.friction;

    if (Math.hypot(ball.vx, ball.vy) < ball.minSpeed) {
      ball.vx = 0;
      ball.vy = 0;
      gameState = 'AIMING';
    }

    const lvl = levels[currentLevelIndex];

    // Screen boundaries
    if (ball.x - ball.r < 0) { ball.x = ball.r; ball.vx *= -1; playSound('bounce'); }
    if (ball.x + ball.r > canvas.width) { ball.x = canvas.width - ball.r; ball.vx *= -1; playSound('bounce'); }
    if (ball.y - ball.r < 0) { ball.y = ball.r; ball.vy *= -1; playSound('bounce'); }
    if (ball.y + ball.r > canvas.height) { ball.y = canvas.height - ball.r; ball.vy *= -1; playSound('bounce'); }

    // Walls collision
    lvl.walls.forEach(w => {
      if (
        ball.x + ball.r > w.x &&
        ball.x - ball.r < w.x + w.w &&
        ball.y + ball.r > w.y &&
        ball.y - ball.r < w.y + w.h
      ) {
        // Determine collision side
        const overlapLeft = (ball.x + ball.r) - w.x;
        const overlapRight = (w.x + w.w) - (ball.x - ball.r);
        const overlapTop = (ball.y + ball.r) - w.y;
        const overlapBottom = (w.y + w.h) - (ball.y - ball.r);

        const minOverlapX = Math.min(overlapLeft, overlapRight);
        const minOverlapY = Math.min(overlapTop, overlapBottom);

        if (minOverlapX < minOverlapY) {
          ball.vx *= -1;
          ball.x = overlapLeft < overlapRight ? w.x - ball.r : w.x + w.w + ball.r;
        } else {
          ball.vy *= -1;
          ball.y = overlapTop < overlapBottom ? w.y - ball.r : w.y + w.h + ball.r;
        }
        playSound('bounce');
      }
    });

    // Bumpers collision
    lvl.bumpers.forEach(b => {
      const dist = Math.hypot(ball.x - b.x, ball.y - b.y);
      if (dist < ball.r + b.r) {
        const angle = Math.atan2(ball.y - b.y, ball.x - b.x);
        const push = 8;
        ball.vx = Math.cos(angle) * push;
        ball.vy = Math.sin(angle) * push;
        playSound('bounce');
      }
    });

    // Portals collision
    lvl.portals.forEach(p => {
      const dist = Math.hypot(ball.x - p.x, ball.y - p.y);
      if (dist < ball.r + p.r) {
        ball.x = p.targetX;
        ball.y = p.targetY;
        playSound('teleport');
      }
    });

    // Hole check
    const distToHole = Math.hypot(ball.x - lvl.hole.x, ball.y - lvl.hole.y);
    const speed = Math.hypot(ball.vx, ball.vy);
    if (distToHole < lvl.hole.r * 0.8 && speed < 6) {
      playSound('score');
      currentLevelIndex++;
      setTimeout(() => {
        loadLevel(currentLevelIndex);
      }, 500);
      gameState = 'SCORED';
    }
  }
}

function drawGrid() {
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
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
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  const lvl = levels[currentLevelIndex];
  if (!lvl) return;

  // Draw Hole
  ctx.beginPath();
  ctx.arc(lvl.hole.x, lvl.hole.y, lvl.hole.r, 0, Math.PI * 2);
  ctx.fillStyle = '#020617';
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Draw Portals
  lvl.portals.forEach(p => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(236, 72, 153, 0.2)';
    ctx.fill();
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#ec4899';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
  });

  // Draw Bumpers
  lvl.bumpers.forEach(b => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = '#eab308';
    ctx.fill();
    ctx.shadowColor = '#eab308';
    ctx.shadowBlur = 15;
    ctx.stroke();
    ctx.shadowBlur = 0;
  });

  // Draw Walls
  lvl.walls.forEach(w => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 8;
    ctx.strokeRect(w.x, w.y, w.w, w.h);
    ctx.shadowBlur = 0;
  });

  // Draw Ball
  if (gameState !== 'SCORED') {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fillStyle = '#22c55e';
    ctx.shadowColor = '#22c55e';
    ctx.shadowBlur = 15;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Draw Aim Line
  if (isDragging && gameState === 'AIMING') {
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(aimCurrent.x, aimCurrent.y);
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 4]);
    ctx.shadowColor = '#ec4899';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
